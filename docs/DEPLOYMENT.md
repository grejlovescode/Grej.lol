# Deployment

GREJ.LOL runs on your own server as one Node.js process behind a web server such as nginx. The database, logins and uploads are on Supabase.

## 1. Check the hosting first

The app needs a program that keeps running. Ask whoever runs the server, or look yourself:

| Question | Needed | How to check |
| --- | --- | --- |
| Can it run Node.js all the time? | Node 20.9 or newer, or Docker | `node -v`, `docker -v` |
| Is there enough memory? | About 512 MB to run. 2 GB to build, or build on another computer | `free -h` |
| Can the web server pass requests on? | nginx, Apache or Caddy as a reverse proxy | `nginx -v` |
| Is there HTTPS? | Yes. Logins need it | Open the site with `https://` |
| Can it reach the internet? | It must reach your Supabase project | `curl -I https://supabase.com` |

**If the hosting only serves static files** (upload a folder, no terminal, no Node), this app cannot run there. Accounts, saving, publishing and live `/username` pages all need a server. The honest options are to use a small virtual server, ask for Node support, or run the app at home behind a tunnel. A static export is not one of them: it would lose everything except the front page.

> **There is already a website at grej.lol.** It is the static portfolio, which now lives in `legacy/portfolio`. If the server publishes the `main` branch straight from its root folder, merging this project removes the `index.html` it serves, and the site goes down. Set up steps 2 to 5 first, then switch nginx over, then merge. To keep the portfolio, publish that folder on another address.

## 2. Supabase

1. Create a project and apply the migrations: [DATABASE.md](DATABASE.md#set-up-a-hosted-project).
2. **Authentication → URL configuration**
   - Site URL: `https://grej.lol`
   - Redirect URLs: `https://grej.lol/**`
3. **Authentication → Sign in / Providers → Email**: keep "Confirm email" on, and set the minimum password length to 8.
4. **Authentication → Emails**: paste the files from `supabase/templates` into the matching templates (confirm sign up, reset password, change email address). They work in any browser. The default ones only work in the browser that asked for them.
5. **Authentication → Emails → SMTP settings**: add your own mail service. Supabase's built-in sender is for testing and only sends a few emails an hour.
6. **Project settings → API**: copy the project URL and the `anon` (or publishable) key. Never put the `service_role` key anywhere near this app.
7. **Optional, for the Connect Discord button.** Create an application at [discord.com/developers](https://discord.com/developers/applications). Under OAuth2, add the callback address that Supabase shows in **Authentication → Providers → Discord**. Enter the client ID and secret there, and turn on **Allow manual linking** in the Authentication settings. Until you do, the button stays hidden and people type their Discord ID instead.

## 3. Build

`NEXT_PUBLIC_` values are written into the build. Set them first, and build again when they change.

```bash
git clone https://github.com/grejlovescode/Grej.lol.git
cd Grej.lol
cp .env.example .env.production   # fill in the three values
npm ci
npm run build
```

The result is `.next/standalone`: everything the server needs, about 75 MB, with no `npm install` on the server. You can build on your own computer and copy that folder over, as long as both run the same system (Linux on the same kind of processor).

## 4. Run

### With systemd

```bash
sudo useradd --system --home /srv/grej grej
release=/srv/grej/releases/$(date +%Y%m%d-%H%M)
sudo mkdir -p "$release"
sudo cp -r .next/standalone/. "$release"
sudo chown -R grej: /srv/grej
sudo ln -sfn "$release" /srv/grej/current
```

`/etc/systemd/system/grej.service`:

```ini
[Unit]
Description=GREJ.LOL
After=network-online.target
Wants=network-online.target

[Service]
User=grej
WorkingDirectory=/srv/grej/current
Environment=NODE_ENV=production HOSTNAME=127.0.0.1 PORT=3000 NEXT_TELEMETRY_DISABLED=1
ExecStart=/usr/bin/node server.js
Restart=always
NoNewPrivileges=true
ProtectSystem=full
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now grej
curl http://127.0.0.1:3000/api/health    # {"app":"ok","database":"ok"}
```

### With Docker

```bash
docker build -t grej \
  --build-arg NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co \
  --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key \
  --build-arg NEXT_PUBLIC_SITE_URL=https://grej.lol .
docker run -d --name grej --restart unless-stopped -p 127.0.0.1:3000:3000 grej
```

## 5. nginx and HTTPS

Keep a copy of the current file before you change it.

```nginx
server {
  server_name grej.lol;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Forwarded-Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_buffer_size 16k;   # logins travel in the headers, and 4k is tight
    proxy_buffers 8 16k;
    proxy_buffers 8 32k;
    proxy_buffer_size 32k;   # login cookies are larger than the default allows
  }

  listen 80;
}
```

```bash
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d grej.lol    # skip if HTTPS is already set up
```

`X-Real-IP` matters. The report and statistics limits use it, and it must come from nginx and not from the visitor. If you use `www`, redirect it to the address in `NEXT_PUBLIC_SITE_URL`.

## 6. Check it

1. `https://grej.lol/api/health` answers `ok` twice.
2. Register with a real address. The email arrives, and its link opens the first question.
3. Publish a site and open it on a phone, without logging in.
4. Upload a picture.
5. Paste the link into a chat. The preview image shows up.

Then make yourself a moderator and claim your own reserved name with the SQL in [DATABASE.md](DATABASE.md#jobs-for-the-owner).

## Updating

Pull, `npm ci`, `npm run build`, copy to a new release folder, move the `current` link, then `sudo systemctl restart grej`. If something is wrong, point the link at the previous folder and restart. New migrations: run `npx supabase db push` before you restart.

## Backups

The server holds nothing you cannot rebuild. The data is in Supabase. Paid plans make daily backups. On the free plan, make your own: `npx supabase db dump --data-only -f backup.sql`. Uploads are not part of it.

## When something is off

| You see | Look at |
| --- | --- |
| "Supabase is not configured" in the log | The values were missing during the build. Set them and build again |
| `502` from nginx | `systemctl status grej` and `journalctl -u grej -n 50`. If it only happens after logging in, check `proxy_buffer_size` |
| Email links open the wrong address | Site URL in Supabase, and `NEXT_PUBLIC_SITE_URL` |
| "Invalid Server Actions request" in the log | nginx is not passing `Host` and `X-Forwarded-Host` |
| Every visitor counts as one | nginx is not passing `X-Real-IP` |
