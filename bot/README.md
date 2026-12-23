# The Discord bot

Shows on someone's page what they are doing on Discord, through your own server instead of [Lanyard](https://github.com/Phineas/lanyard). It is optional: without it, the site keeps using Lanyard.

## Set it up

1. Make an application at [discord.com/developers](https://discord.com/developers/applications). Under **Bot**, turn on **Presence Intent** and **Server Members Intent**, and copy the token. The token is a password: it goes in the bot's settings and nowhere else. For the picture, upload `logo.png` from this folder, and `banner-bot.png` as the banner. `banner-server.png` is for the server itself.
2. Under **OAuth2 → URL Generator**, pick the scopes `bot` and `applications.commands` and the permissions **Manage Roles** and **Create Invite** (some pages call it Create Instant Invite). Open the link and add the bot to your server.
3. Start it on a machine that stays on, with Python 3.10 or newer:

   ```bash
   cd bot
   python -m venv .venv && . .venv/bin/activate
   pip install -r requirements.txt
   cp .env.example .env   # fill it in
   python bot.py
   ```

   Settings come from the host or from `.env` next to `bot.py`; the host wins. `GUILD_ID` can stay empty while the bot is in one server only.

   Or with Docker: `docker build -t grej-bot . && docker run --env-file .env -p 8080:8080 grej-bot`
4. Put it behind HTTPS, on an address such as `https://bot.example.com`. `/health` answers `{"ok": true}` when it is connected.
5. For the **Connect Discord** button, set up Discord login in Supabase with *this same application*: under **OAuth2**, add the callback address that Supabase shows in **Authentication → Providers → Discord**, enter the client ID and secret there, and turn on **Allow manual linking**.
6. Give the site these two settings and build it again:

   ```
   NEXT_PUBLIC_PRESENCE_URL=https://bot.example.com
   NEXT_PUBLIC_DISCORD_INVITE=https://discord.gg/your-invite
   ```

## For the people on your site

Press **Connect Discord** in the editor and say yes. The bot adds them to the server and their activity shows. Without the button, join the server and type `/share`. `/share show:False` or leaving the server hides everything again. While it is on, anyone who knows someone's Discord ID can ask the bot what they are doing. The bot keeps no history.

Behind the button: the site's server passes Discord's answer to the bot once, at `POST /v1/connect`. The bot asks Discord whose it is, refuses anything not given to this application, adds that person and forgets it.

Discord reviews bots that use these intents once they grow large. Its current limits are in the developer portal.

## The bot's own status

Every 20 seconds it says something else and its dot changes: online, idle, do not disturb. The numbers in it are real and count only people who share. To change the words, edit `lines` in `bot.py`; to change the pace, `CHANGE_EVERY`. Discord refuses more than five changes in 20 seconds.

## Test

`python -m unittest`
