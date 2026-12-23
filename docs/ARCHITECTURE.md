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
| `src/lib/onboarding.ts` | The five questions, the recommendation scores, the starter site |
| `src/templates` | The rendering engine and the four templates |
| `src/components` | The interface of the app itself |
| `src/proxy.ts` | Refreshes sessions and sends strangers away from private pages |
| `supabase` | Migrations, email templates, local settings |

## One renderer

`SiteRenderer` draws a `SiteDoc` everywhere: the public page, the editor canvas, and every thumbnail. Templates size themselves with container queries, so a 390-pixel box looks exactly like a phone. What you see in the editor is not an imitation of the page. It is the page.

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

## Recommendations

`recommend()` adds up points per template for the aesthetic (which counts most), atmosphere, goal and identity, and picks a palette to match. The same answers always give the same result. It returns the best four, so it keeps working when there are more templates.

## Paid plans, one day

Nothing is sold and nothing pretends to be. If that changes, limits already live in one place each: `LIMITS` in `src/lib/site/options.ts` for the interface and the `enforce_row_limit` triggers in the database. A `plan` column on `profiles`, written only by a payment webhook, is the natural next step.

## Known limits

- The rate limiter for reports and statistics is in memory. That suits one server process. Several processes would each count on their own. The database has its own caps as a second line.
- The page cache is on disk for the same reason. To run several copies, give Next.js a shared [cache handler](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandler).
