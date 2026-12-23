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
import sys
from datetime import datetime
from typing import Any

import discord
from aiohttp import ClientError, ClientSession, ClientTimeout, web
from discord import app_commands

log = logging.getLogger("grej.bot")
ROLE = "On my page"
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


class Bot(discord.Client):
    def __init__(self, guild_id: int, origin: str, port: int) -> None:
        # Members and presences are privileged: turn both on in the developer portal.
        intents = discord.Intents.none()
        intents.guilds = intents.members = intents.presences = True
        super().__init__(intents=intents)
        self.guild_id, self.origin, self.port = guild_id, origin, port
        self.tree = app_commands.CommandTree(self)
        self.runner: web.AppRunner | None = None
        self._add_commands()

    # Discord

    async def setup_hook(self) -> None:
        self.runner = web.AppRunner(self.pages(), access_log=None)  # no log of who looked at whom
        await self.runner.setup()
        await web.TCPSite(self.runner, "0.0.0.0", self.port).start()
        log.info("Answering on port %s", self.port)

    async def close(self) -> None:
        if self.runner:
            await self.runner.cleanup()
        await super().close()

    async def on_ready(self) -> None:
        guild = self.get_guild(self.guild_id)
        if not guild:
            log.error("The bot is not in server %s. Invite it first, then restart.", self.guild_id)
            return
        if not discord.utils.get(guild.roles, name=ROLE):
            try:
                await guild.create_role(name=ROLE, reason="Marks who shows their activity on GREJ.LOL")
            except discord.Forbidden:
                log.error("Give the bot the Manage Roles permission, then restart.")
        try:
            await self.tree.sync(guild=guild)
        except discord.HTTPException:
            log.exception("The /share command could not be registered")
        log.info("Connected as %s, %s members", self.user, guild.member_count)

    def _add_commands(self) -> None:
        @self.tree.command(name="share", description="Show or hide your activity on your GREJ.LOL page", guild=discord.Object(self.guild_id))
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
        guild = self.get_guild(self.guild_id)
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
        guild = self.get_guild(self.guild_id)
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
        ready = self.is_ready() and self.get_guild(self.guild_id) is not None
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


def main() -> None:
    token, guild = os.environ.get("DISCORD_TOKEN", ""), os.environ.get("GUILD_ID", "")
    origin = os.environ.get("SITE_ORIGIN", "").rstrip("/")
    if not token or not guild.isdecimal() or not origin.startswith("http"):
        sys.exit("Set DISCORD_TOKEN, GUILD_ID and SITE_ORIGIN. See .env.example.")
    discord.utils.setup_logging()
    try:
        Bot(int(guild), origin, int(os.environ.get("PORT", "8080"))).run(token, log_handler=None)
    except discord.LoginFailure:
        sys.exit("Discord did not accept the token.")
    except discord.PrivilegedIntentsRequired:
        sys.exit("Turn on Presence Intent and Server Members Intent in the developer portal, under Bot.")


if __name__ == "__main__":
    main()
