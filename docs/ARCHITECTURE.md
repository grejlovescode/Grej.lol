# Architecture

One Next.js app and one Supabase project. There is no other server and no background job.

```
browser ── Next.js (Node) ── Supabase API ── Postgres
   └────────── uploads ───── Supabase Storage
```

## Where things live

| Path | Contents |
| --- | --- |
| `src/app` | Pages and the two small API routes (`/api/track`, `/api/health`) |
| `src/lib/site` | The shape of a site: options, zod schema, types, link rules, safe parsing |
| `src/lib/actions` | Everything that writes: server actions for accounts, sites, moderation |
| `src/lib/data` | Everything that reads: `account.ts` for the owner, `public.ts` for visitors |
| `src/templates` | The card, its layouts, the looks, the player and the effects. `space` holds everything 3D |
| `src/components` | The interface of the app itself |
| `src/proxy.ts` | Refreshes sessions and sends strangers away from private pages |
| `supabase` | Migrations, email templates, local settings |

## One renderer

`SiteRenderer` draws a `SiteDoc` everywhere: the public page, the editor canvas, and every thumbnail. The card sizes itself with container queries, so a 390-pixel box looks exactly like a phone. What you see in the editor is not an imitation of the page. It is the page.

`mode` decides how alive it is: `live` for visitors, `edit` on the canvas, `still` for thumbnails, which have no motion and no links.

## Draft and published are separate

The draft is stored in normal tables that only its owner can read. Publishing runs one database function that writes a filtered snapshot into `published_sites`. Visitors can only ever read the snapshot. Hidden sections and unfinished links are left out of it, so they cannot leak through the page source.

Public pages are cached and cleared the moment you publish. They also refresh every minute, which keeps the view count close to right.

## Saving

The editor holds the whole draft in memory with an undo history. 0.9 seconds after the last change it sends the draft with the revision it started from. `save_site` stores everything in one transaction, or refuses if another tab saved first. A failed save keeps your work on screen and offers a retry.

## Trust

- Row-level security in Postgres is the real gate. The app checks too, but only to give better messages.
- There is no service-role key anywhere in the app, so there is none to leak.
- Stored data is parsed again before drawing (`parseSite`), so an old or broken row cannot break a page or inject a link.
- Links accept `http`, `https` and `mailto`. Embeds are limited to five known players, and the Content-Security-Policy enforces the same list.
- Reserved usernames are a table in the database, so no request can get around them.

## Statistics

A view stores the site, the time, and a hash of address and browser with a random salt. The salt lives in memory and is replaced every day, so the hash cannot be traced back or followed from one day to the next. The address itself is never stored.

## Looks and layouts

A layout (called `template` in the database) decides how the card is arranged. A look is a set of colors, font, background and effects. Both are plain data in `src/templates/themes.ts`. To add a look, add an entry to `LOOKS`. A test checks that its text is readable and its picture exists.

The built-in scenes are drawn by `scripts/render-samples.mjs`, so there is no stock art to license.

## 3D

The cards are ordinary HTML turned with CSS, so links, text and keyboard focus keep working. `Scene.tsx` writes where the visitor looks from into `--sx` and `--sy`, and `space.css` does the rest. `backdrop-filter` and `overflow` flatten 3D, so the glass is its own element (`.c-glass`) next to the content, never around it.

The 3D worlds in `worlds.ts` are fragment shaders. Each takes two gradient colors, the accent, the viewpoint and the beat. They run only while visible, lower their own resolution on slow devices, and fall back to a gradient without WebGL. Thumbnails share one WebGL context, because browsers allow only about sixteen.

The statue world is the exception: a real model, drawn with three.js (`Statue.tsx` and `statueScene.ts`). The library and the 2.6 MB in `public/samples/statue` are only fetched by pages that use it. Each screen of scrolling moves the camera to the next entry in `SHOTS`. Thumbnails, reduced motion and browsers without WebGL get `still.webp`, a grey picture that CSS lights in the accent color.

People who ask for less motion get one still frame and cards that do not sway. Without JavaScript the cards stack, so nothing is out of reach.

## Music

The player reads the bass with Web Audio and writes it into `--beat`. That needs the file's host to allow it (Supabase Storage does). If it does not, the song plays without the pulse.

## Designs that travel

`toLook` in `src/lib/site/look.ts` decides what may leave a page: colors, layout and effects. Uploads, songs, fonts, links and accounts are dropped. The result waits in the visitor's own browser until they claim a name, and the server parses it like any other untrusted input.

## Badges

`profile_badges` can only be written by a trigger (Early, for the first 1,000 accounts) or by a moderator. Featured follows the featured flag. Owners can hide a badge, which is a normal setting. Badges are read live, not copied into the snapshot, so a change shows within a minute.

## Discord status

The visitor's browser asks `api.lanyard.rest` for the owner's status every 15 seconds, only on pages where the owner turned it on. That service sees the visitor's IP address, as any website would. If `NEXT_PUBLIC_PRESENCE_URL` is set, this site asks your own bot instead (see [bot/README.md](../bot/README.md)) and the visitor's browser only talks to this site. The owner has to join its Discord server first. If it does not answer, the card shows nothing. Activity pictures come from Discord's and Spotify's own image servers.

Connecting Discord proves which account is yours and fills in the ID and avatar. It cannot read activity: Discord only gives that to bots, which is why Lanyard or your own bot is still needed. With your own bot, the same yes also adds them to your server, so one button does it all. The button appears once the Supabase project has Discord login set up.

## Paid plans, one day

Nothing is sold and nothing pretends to be. If that changes, limits already live in one place each: `LIMITS` in `src/lib/site/options.ts` for the interface and the `enforce_row_limit` triggers in the database. A `plan` column on `profiles`, written only by a payment webhook, is the natural next step.

## Known limits

- The rate limiter for reports and statistics is in memory. That suits one server process. Several processes would each count on their own. The database has its own caps as a second line.
- The page cache is on disk for the same reason. To run several copies, give Next.js a shared [cache handler](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandler).
