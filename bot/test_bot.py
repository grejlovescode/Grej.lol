"""python -m unittest, from this folder. Discord itself is not contacted."""

import unittest
from types import SimpleNamespace as Fake
from unittest.mock import AsyncMock, MagicMock, patch

import discord
from aiohttp import web
from aiohttp.test_utils import TestClient, TestServer
from discord.activity import create_activity

import bot

ID = 123456789012345678
GAME = {"type": 0, "name": "Hades", "details": "Elysium", "state": "Room 31", "application_id": "42", "timestamps": {"start": 1_700_000_000_000}, "assets": {"large_image": "77", "large_text": "Zagreus"}, "created_at": 1}
SONG = {"type": 2, "name": "Spotify", "details": "Night Bus", "state": "Someone; Else", "sync_id": "track", "session_id": "s", "party": {"id": f"spotify:{ID}"}, "timestamps": {"start": 1_700_000_000_000, "end": 1_700_000_180_000}, "assets": {"large_image": "spotify:ab12", "large_text": "Late"}, "created_at": 1}
SAID = {"type": 4, "name": "Custom Status", "state": "sleeping", "created_at": 1}


def member(*activities, roles=(bot.ROLE,), status=discord.Status.dnd):
    return Fake(
        id=ID, name="noor", global_name="Noor", avatar=Fake(key="abc123"), status=status,
        roles=[Fake(name=r) for r in roles], activities=[create_activity(a, MagicMock()) for a in activities],
    )


class Shape(unittest.TestCase):
    def test_game(self):
        got = bot.presence(member(GAME))
        self.assertEqual(got["discord_status"], "dnd")
        self.assertEqual(got["discord_user"], {"id": str(ID), "username": "noor", "global_name": "Noor", "avatar": "abc123"})
        game = got["activities"][0]
        self.assertEqual((game["type"], game["name"], game["details"], game["state"], game["application_id"]), (0, "Hades", "Elysium", "Room 31", "42"))
        self.assertEqual(game["timestamps"], {"start": 1_700_000_000_000, "end": None})
        self.assertEqual(game["assets"]["large_image"], "77")
        self.assertIsNone(got["spotify"])

    def test_song_and_words(self):
        got = bot.presence(member(SONG, SAID))
        self.assertEqual(got["spotify"]["song"], "Night Bus")
        self.assertEqual(got["spotify"]["album_art_url"], "https://i.scdn.co/image/ab12")
        self.assertEqual(got["spotify"]["timestamps"], {"start": 1_700_000_000_000, "end": 1_700_000_180_000})
        self.assertEqual([(a["type"], a["state"]) for a in got["activities"]], [(4, "sleeping")])

    def test_plain_game_and_invisible(self):
        got = bot.presence(member({"type": 0, "name": "Chess", "created_at": 1}, status=discord.Status.invisible))
        self.assertEqual((got["discord_status"], got["activities"][0]["name"]), ("offline", "Chess"))


class Http(unittest.IsolatedAsyncioTestCase):
    async def ask(self, who, path=f"/v1/users/{ID}", ready=True):
        app = bot.Bot(1, "https://example.com", 0)
        app.is_ready = lambda: ready
        app.get_guild = lambda _: Fake(get_member=lambda i: who if i == ID else None)
        async with TestClient(TestServer(app.pages())) as client:
            answer = await client.get(path)
            return answer.status, await answer.json(), answer.headers

    async def test_shares(self):
        status, body, headers = await self.ask(member(GAME))
        self.assertEqual((status, body["success"], body["data"]["activities"][0]["name"]), (200, True, "Hades"))
        self.assertEqual(headers["Access-Control-Allow-Origin"], "https://example.com")

    async def test_hidden_looks_like_a_stranger(self):
        hidden, stranger = await self.ask(member(GAME, roles=("Mod",))), await self.ask(None)
        self.assertEqual(hidden[:2], stranger[:2])
        self.assertEqual(hidden[0], 404)

    async def test_wrong_address_and_not_ready(self):
        self.assertEqual((await self.ask(None, "/v1/users/abc"))[0], 404)
        self.assertEqual((await self.ask(member(), ready=False))[0], 503)
        self.assertEqual((await self.ask(None, "/health"))[1], {"ok": True})

    async def test_connect(self):
        async def ask(owner, headers={"Authorization": "Bearer abc"}):
            app = bot.Bot(1, "https://example.com", 0)
            app.is_ready = lambda: True
            app.owner = AsyncMock(return_value=owner)
            app.connect_member = AsyncMock()
            async with TestClient(TestServer(app.pages())) as client:
                return (await client.post("/v1/connect", headers=headers)).status, app.connect_member
        status, joined = await ask(ID)
        self.assertEqual(status, 200)
        joined.assert_awaited_once_with(ID, "abc")
        for owner, headers in ((None, {"Authorization": "Bearer abc"}), (ID, {})):
            status, joined = await ask(owner, headers)
            self.assertEqual(status, 401)
            joined.assert_not_awaited()

    async def test_only_our_own_tokens_count(self):
        good = {"application": {"id": "7"}, "scopes": ["identify", "guilds.join"], "user": {"id": str(ID)}}
        for said, code, expected in (
            (good, 200, ID), ({}, 401, None), ({**good, "application": {"id": "8"}}, 200, None), ({**good, "scopes": ["identify"]}, 200, None),
        ):
            async def me(request, said=said, code=code):
                self.assertEqual(request.headers["Authorization"], "Bearer abc")
                return web.json_response(said, status=code)
            fake = web.Application()
            fake.router.add_get("/me", me)
            async with TestServer(fake) as server:
                app = bot.Bot(1, "https://example.com", 0)
                app._connection.application_id = 7
                with patch.object(bot, "WHOSE", str(server.make_url("/me"))):
                    self.assertEqual(await app.owner("abc"), expected)

    async def test_joining(self):
        role = Fake(name=bot.ROLE, id=5)
        there = Fake(add_roles=AsyncMock())
        for found in (None, there):
            app = bot.Bot(1, "https://example.com", 0)
            app.http.request = AsyncMock()
            app.get_guild = lambda _, found=found: Fake(id=1, roles=[role], get_member=lambda _: found)
            await app.connect_member(ID, "abc")
            if found:
                there.add_roles.assert_awaited_once_with(role)
                app.http.request.assert_not_awaited()
            else:
                self.assertTrue(app.http.request.await_args.args[0].url.endswith(f"/guilds/1/members/{ID}"))
                self.assertEqual(app.http.request.await_args.kwargs["json"], {"access_token": "abc", "roles": ["5"]})

    async def test_share_command(self):
        app = bot.Bot(1, "https://example.com", 0)
        role = Fake(name=bot.ROLE)
        who = MagicMock(spec=discord.Member, id=ID, guild=Fake(roles=[role]), add_roles=AsyncMock(), remove_roles=AsyncMock())
        self.assertIn(str(ID), await app.set_sharing(who, True))
        who.add_roles.assert_awaited_once_with(role)
        await app.set_sharing(who, False)
        who.remove_roles.assert_awaited_once_with(role)


if __name__ == "__main__":
    unittest.main()
