# GREJ.LOL

**Your space. Your identity. Your internet.**

An open-source personal website builder. Claim a username, answer five questions, pick one of four designs made for your answers, change anything you like in a visual editor, and publish at `grej.lol/you`.

![The front page: a headline next to a sample site](docs/images/landing.webp)

## What it does

- **Four templates that are really different.** Afterdark puts one card over a full-screen scene. Monolith is a wall of type. Index is an editorial contents page. Glitch is a desk of windows visitors can drag around.
- **A visual editor.** Live preview for desktop, tablet and phone, undo and redo, autosave, and a draft that stays private until you publish.
- **Lots to change.** 18 fonts, sizes, weights and spacing, colors and palettes, image, video, gradient and pattern backgrounds, blur and overlays, snow, rain and stars, name effects, a click-to-enter screen, music, and custom cursors.
- **Content that outlives the design.** Switch template at any time and keep every word, link and project.
- **Public pages** with their own title, description, share image and sitemap entry.
- **Explore**, with search, categories, an opt-out, reports and moderation.
- **Private statistics.** Views and clicks without cookies and without storing IP addresses.

| Editor | Template on a phone |
| --- | --- |
| ![The editor](docs/images/editor.webp) | ![Afterdark on a phone](docs/images/phone.webp) |

The people in the sample sites are invented, and the app labels them as samples.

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
- [Templates](docs/TEMPLATES.md): adding a fifth design
- [Contributing](CONTRIBUTING.md)

The static portfolio that lived in this repository before is kept, unchanged, in [`legacy/portfolio`](legacy/portfolio).

## License

[MIT](LICENSE). Platform icons are from [Simple Icons](https://simpleicons.org) (CC0). Fonts are under the SIL Open Font License.
