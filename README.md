# GREJ.LOL

**Your space. Your identity. Your internet.**

One link with everything about you on it. Claim a username, make the card yours in a live editor, and publish it at `grej.lol/you`. Free and open source.

![The front page: a headline next to a sample card](docs/images/landing.webp)

## What it does

- **One card, four layouts.** Centered, with a cover image, wide, or no card at all. Eight looks change colors, font, background and effects in one tap.
- **Backgrounds.** Your own image or video, a gradient, or fourteen built-in scenes, with blur, overlay, patterns, snow, rain, stars and petals.
- **Text.** 18 fonts, sizes, weights and spacing, plus glow, shimmer and typewriter effects for the name and bio.
- **Links.** 19 platforms, as icons or buttons, in your text color, your accent or the brand's color.
- **Music**, with a click-to-enter screen so it can start with the first click, and custom cursors.
- **Live Discord status**, through [Lanyard](https://github.com/Phineas/lanyard).
- **Badges** that come from the database or a moderator. Nobody can buy one or give one to themselves.
- **More cards** for text, projects, lists, quotes, galleries, music and video.
- **An editor** with live preview for desktop, tablet and phone, undo, autosave, and a draft that stays private until you publish.
- **Explore**, with search, categories, an opt-out, reports and moderation.
- **Private statistics.** Views and clicks without cookies and without storing IP addresses.

| Editor | On a phone |
| --- | --- |
| ![The editor](docs/images/editor.webp) | ![A card on a phone](docs/images/phone.webp) |

The people on the sample cards are invented, and the app labels them as samples.

## Built with

Next.js (App Router), React, TypeScript, Tailwind CSS, Framer Motion, and Supabase for the database, accounts and files. It runs as one Node.js process on your own server.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.9 or newer and [Docker](https://docs.docker.com/get-docker/), which runs a local copy of Supabase.

```bash
git clone https://github.com/grejlovescode/Grej.lol.git
cd Grej.lol
npm install
npx supabase start          # prints an API URL and an anon key
cp .env.example .env.local  # paste them in, and set NEXT_PUBLIC_SITE_URL=http://127.0.0.1:3000
npm run dev
```

Open <http://127.0.0.1:3000>. Confirmation emails do not leave your machine: read them at <http://127.0.0.1:54324>.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` then `npm start` | Production build, then run it |
| `npm run lint`, `npm run typecheck` | Static checks |
| `npm test` | Unit tests |
| `npm run test:db` | Attacks the local database through its public API to prove the access rules hold |
| `npm run test:e2e` | Drives the production build in a real browser. Needs the local database and a build. The first time, run `npx playwright install chromium` |

## Read more

- [Architecture](docs/ARCHITECTURE.md): how the pieces fit, and why
- [Database](docs/DATABASE.md): tables, access rules, migrations, moderators
- [Deployment](docs/DEPLOYMENT.md): putting it on your own server
- [Contributing](CONTRIBUTING.md)

The static portfolio that lived in this repository before is kept, unchanged, in [`legacy/portfolio`](legacy/portfolio).

## License

[MIT](LICENSE). Platform icons are from [Simple Icons](https://simpleicons.org) (CC0). Fonts are under the SIL Open Font License.
