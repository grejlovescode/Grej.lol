"""The GREJ.LOL Discord bot.

Discord only tells bots what someone is doing, and only in servers the bot shares with
them. This one sits in your server and answers one question over HTTP: what is this
person doing right now? The answers have the same shape as Lanyard's, so the site can
use either.

Nobody is shown until they press Connect Discord on the site or type /share in the
server. That gives them a role, and the role is the only thing that is remembered. Activity itself is never written down.
"""

from __future__ import annotations

import logging
import os
import ssl
import sys
from datetime import datetime
from itertools import count
from pathlib import Path
from typing import Any

import discord
from aiohttp import ClientError, ClientSession, ClientTimeout, web
from discord import app_commands
from discord.ext import tasks

log = logging.getLogger("grej.bot")
ROLE = "On my page"
# Discord allows five changes in 20 seconds. Do not go near that.
CHANGE_EVERY = 20
DOTS = (discord.Status.online, discord.Status.idle, discord.Status.dnd)
WHOSE = "https://discord.com/api/v10/oauth2/@me"


def _ms(moment: datetime | None) -> int | None:
    return int(moment.timestamp() * 1000) if moment else None


def _activity(a: Any) -> dict[str, Any]:
    """One activity. The different classes in discord.py do not all have every field."""
    assets = getattr(a, "assets", None) or {}
    app = getattr(a, "application_id", None)
    return {
        "type": int(a.type),
        "name": a.name or "",
        "details": getattr(a, "details", None),
        "state": getattr(a, "state", None),
        "application_id": str(app) if app else None,
        "timestamps": {"start": _ms(getattr(a, "start", None)), "end": _ms(getattr(a, "end", None))},
        "assets": {k: assets.get(k) for k in ("large_image", "large_text", "small_image", "small_text")},
    }


def _spotify(a: discord.Spotify) -> dict[str, Any]:
    return {
        "song": a.title,
        "artist": a.artist,
        "album": a.album,
        "album_art_url": a.album_cover_url or None,
        "track_id": a.track_id,
        "timestamps": {"start": _ms(a.start), "end": _ms(a.end)},
    }


def presence(member: discord.Member) -> dict[str, Any]:
    """What the site may know about someone. Nothing else leaves the bot."""
    spotify = next((a for a in member.activities if isinstance(a, discord.Spotify)), None)
    return {
        "discord_status": str(member.status) if str(member.status) in ("online", "idle", "dnd") else "offline",
        "discord_user": {
            "id": str(member.id),
            "username": member.name,
            "global_name": member.global_name,
            "avatar": member.avatar.key if member.avatar else None,
        },
        "activities": [_activity(a) for a in member.activities if not isinstance(a, discord.Spotify)],
        "spotify": _spotify(spotify) if spotify else None,
    }


def shares(member: discord.Member) -> bool:
    return any(role.name == ROLE for role in member.roles)


def lines(members: list[discord.Member], site: str) -> list[discord.BaseActivity]:
    """What the bot says about itself, in turn. Edit the words here.

    The numbers are real and count only people who share their activity. A line about
    nobody is left out, and no line ever names a person or what they are doing.
    """
    def doing(kind: discord.ActivityType, name: str) -> discord.Activity:
        return discord.Activity(type=kind, name=name)

    def many(n: int, one: str, more: str) -> str:
        return f"{n} {one if n == 1 else more}"

    sharing = [m for m in members if shares(m)]
    awake = sum(presence(m)["discord_status"] != "offline" for m in sharing)
    songs = sum(any(isinstance(a, discord.Spotify) for a in m.activities) for m in sharing)
    games = sum(any(a.type is discord.ActivityType.playing for a in m.activities) for m in sharing)
    return [
        discord.CustomActivity(name=f"/ your space, your internet: {site}"),
        *([doing(discord.ActivityType.watching, many(awake, "live page", "live pages"))] if awake else []),
        discord.CustomActivity(name="Type /share to go live on your page"),
        *([doing(discord.ActivityType.listening, many(songs, "song on repeat", "songs at once"))] if songs else []),
        doing(discord.ActivityType.watching, f"{site}/you"),
        *([doing(discord.ActivityType.playing, f"along with {many(games, 'player', 'players')}")] if games else []),
        doing(discord.ActivityType.competing, "the best page on the internet"),
    ]


class Bot(discord.Client):
    def __init__(self, guild_id: int | None, origin: str, port: int) -> None:
        # Members and presences are privileged: turn both on in the developer portal.
        intents = discord.Intents.none()
        intents.guilds = intents.members = intents.presences = True
        super().__init__(intents=intents)
        self.guild_id, self.origin, self.port = guild_id, origin, port
        self.tree = app_commands.CommandTree(self)
        self.runner: web.AppRunner | None = None
        self.turn = count()

    # Discord

    async def setup_hook(self) -> None:
        self.runner = web.AppRunner(self.pages(), access_log=None)  # no log of who looked at whom
        await self.runner.setup()
        await web.TCPSite(self.runner, "0.0.0.0", self.port, ssl_context=certificate(Path(__file__).parent)).start()
        log.info("Answering on port %s", self.port)
        self.change_status.start()

    @tasks.loop(seconds=CHANGE_EVERY)
    async def change_status(self) -> None:
        """The next line, and the next dot: online, idle, do not disturb."""
        guild = self.home()
        if not guild or not self.is_ready():
            return
        turn = next(self.turn)
        say = lines(guild.members, self.origin.split("://")[-1])
        await self.change_presence(status=DOTS[turn % len(DOTS)], activity=say[turn % len(say)])

    @change_status.before_loop
    async def _connected(self) -> None:
        await self.wait_until_ready()

    async def close(self) -> None:
        self.change_status.cancel()
        if self.runner:
            await self.runner.cleanup()
        await super().close()

    def home(self) -> discord.Guild | None:
        """Your server: the one in GUILD_ID, or the only one the bot is in."""
        if self.guild_id is None and len(self.guilds) == 1:
            self.guild_id = self.guilds[0].id
        return self.get_guild(self.guild_id) if self.guild_id else None

    async def on_ready(self) -> None:
        guild = self.home()
        if guild:
            await self.move_in(guild)
        elif self.guild_id is None and self.guilds:
            log.error("The bot is in several servers. Put the ID of yours in GUILD_ID, then restart.")
        else:
            # Manage Roles and Create Invite, the only two it needs.
            link = discord.utils.oauth_url(self.application_id or 0, permissions=discord.Permissions(manage_roles=True, create_instant_invite=True), scopes=("bot", "applications.commands"))
            log.warning("The bot is not in your server yet. Add it here: %s", link)

    async def on_guild_join(self, guild: discord.Guild) -> None:
        if self.home() == guild:
            await self.move_in(guild)

    async def move_in(self, guild: discord.Guild) -> None:
        if not discord.utils.get(guild.roles, name=ROLE):
            try:
                await guild.create_role(name=ROLE, reason="Marks who shows their activity on GREJ.LOL")
            except discord.Forbidden:
                log.error("Give the bot the Manage Roles permission, then restart.")
        self._add_commands(guild)
        try:
            await self.tree.sync(guild=guild)
        except discord.HTTPException:
            log.exception("The /share command could not be registered")
        log.info("Connected as %s, %s members", self.user, guild.member_count)

    def _add_commands(self, guild: discord.Guild) -> None:
        self.tree.clear_commands(guild=guild)  # this runs again after a reconnect

        @self.tree.command(name="share", description="Show or hide your activity on your GREJ.LOL page", guild=guild)
        @app_commands.describe(show="Leave this on to show it, or turn it off to hide it again")
        async def share(interaction: discord.Interaction, show: bool = True) -> None:
            await interaction.response.send_message(await self.set_sharing(interaction.user, show), ephemeral=True)

    async def set_sharing(self, member: discord.Member | discord.User, show: bool) -> str:
        role = discord.utils.get(member.guild.roles, name=ROLE) if isinstance(member, discord.Member) else None
        if not role:
            return "That does not work yet. Ask whoever runs this server to check the bot's permissions."
        try:
            await (member.add_roles(role) if show else member.remove_roles(role))
        except discord.Forbidden:
            return "I am not allowed to change your roles. Ask whoever runs this server to move my role above the others."
        if not show:
            return "Done. Your activity is hidden."
        return f"Done. Anyone with your Discord ID can now see your activity. Put this ID in the editor, under Discord: `{member.id}`"

    async def owner(self, token: str) -> int | None:
        """Whose token this is, if they gave it to this very application and allowed joining."""
        async with ClientSession(timeout=ClientTimeout(total=8)) as session:
            async with session.get(WHOSE, headers={"Authorization": f"Bearer {token}"}) as answer:
                if answer.status != 200:
                    return None
                said = await answer.json()
        if said["application"]["id"] != str(self.application_id) or "guilds.join" not in said["scopes"] or "user" not in said:
            return None
        return int(said["user"]["id"])

    async def connect_member(self, user_id: int, token: str) -> None:
        """Adds someone to the server with the role, or only the role if they are in it already."""
        guild = self.home()
        role = discord.utils.get(guild.roles, name=ROLE) if guild else None
        if not guild or not role:
            raise LookupError("no server or role")
        member = guild.get_member(user_id)
        if member:
            await member.add_roles(role)
            return
        route = discord.http.Route("PUT", "/guilds/{guild_id}/members/{user_id}", guild_id=guild.id, user_id=user_id)
        await self.http.request(route, json={"access_token": token, "roles": [str(role.id)]})

    # HTTP

    def find(self, user_id: int) -> discord.Member | None:
        guild = self.home()
        member = guild.get_member(user_id) if guild else None
        return member if member and shares(member) else None

    def pages(self) -> web.Application:
        app = web.Application(middlewares=[self._headers])
        app.router.add_get("/health", self._health)
        app.router.add_get(r"/v1/users/{id:\d{15,20}}", self._user)
        app.router.add_post("/v1/connect", self._connect)
        return app

    @web.middleware
    async def _headers(self, request: web.Request, handler: Any) -> web.StreamResponse:
        try:
            response = await handler(request)
        except web.HTTPException as error:
            response = _refuse(error.status, error.reason.lower().replace(" ", "_"))
        response.headers["Access-Control-Allow-Origin"] = self.origin
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        return response

    async def _health(self, _: web.Request) -> web.Response:
        ready = self.is_ready() and self.home() is not None
        return web.json_response({"ok": ready}, status=200 if ready else 503)

    async def _connect(self, request: web.Request) -> web.Response:
        """Called by the site's server after someone said yes to Discord. The token is used once and forgotten."""
        if not self.is_ready():
            return _refuse(503, "not_ready")
        kind, _, token = request.headers.get("Authorization", "").partition(" ")
        if kind != "Bearer" or not token:
            return _refuse(401, "no_token")
        try:
            user_id = await self.owner(token)
            if user_id is None:
                return _refuse(401, "bad_token")
            await self.connect_member(user_id, token)
        except (discord.HTTPException, ClientError, TimeoutError, LookupError) as error:
            log.warning("Someone could not be connected: %s", type(error).__name__)
            return _refuse(502, "discord_refused")
        return web.json_response({"success": True})

    async def _user(self, request: web.Request) -> web.Response:
        if not self.is_ready():
            return _refuse(503, "not_ready")
        member = self.find(int(request.match_info["id"]))
        # The same answer for a stranger and for a member who does not share.
        return web.json_response({"success": True, "data": presence(member)}) if member else _refuse(404, "user_not_monitored")


def _refuse(status: int, code: str) -> web.Response:
    return web.json_response({"success": False, "error": {"code": code}}, status=status)


def certificate(folder: Path) -> ssl.SSLContext | None:
    """HTTPS without a proxy, if cert.pem and key.pem are in this folder."""
    cert, key = folder / "cert.pem", folder / "key.pem"
    if not cert.is_file() or not key.is_file():
        return None
    context = ssl.create_default_context(ssl.Purpose.CLIENT_AUTH)
    context.load_cert_chain(cert, key)
    return context


def read_settings(file: Path) -> None:
    """Settings from a .env file. Anything the host has set itself wins."""
    if file.is_file():
        for line in file.read_text(encoding="utf-8-sig").splitlines():
            name, found, value = line.strip().partition("=")
            if found and not name.startswith("#"):
                os.environ.setdefault(name.strip(), value.strip().strip("\"'"))


def main() -> None:
    read_settings(Path(__file__).with_name(".env"))
    token, guild = os.environ.get("DISCORD_TOKEN", ""), os.environ.get("GUILD_ID", "")
    origin = os.environ.get("SITE_ORIGIN", "").rstrip("/")
    if not token or (guild and not guild.isdecimal()) or not origin.startswith("http"):
        sys.exit("Set DISCORD_TOKEN and SITE_ORIGIN. See .env.example.")
    discord.utils.setup_logging()
    try:
        Bot(int(guild) if guild else None, origin, int(os.environ.get("PORT") or os.environ.get("SERVER_PORT") or 8080)).run(token, log_handler=None)
    except discord.LoginFailure:
        sys.exit("Discord did not accept the token.")
    except discord.PrivilegedIntentsRequired:
        sys.exit("Turn on Presence Intent and Server Members Intent in the developer portal, under Bot.")


if __name__ == "__main__":
    main()
