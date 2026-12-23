# Database

Three migrations in `supabase/migrations` create everything: tables, functions, then access rules.

## Tables

| Table | Holds | Who can read it |
| --- | --- | --- |
| `profiles` | Username, name, bio, chosen template, revision, status | Owner |
| `profile_themes` | Colors, typography, background, effects, layout | Owner |
| `social_links`, `projects`, `profile_sections` | Content, in order | Owner |
| `onboarding` | Answers to the five questions | Owner |
| `published_sites` | The public snapshot of each site | Everyone, if the owner allows discovery. Otherwise only by address, through `get_public_site()` |
| `analytics` | Views and clicks | Owner, as totals, through `site_analytics()` |
| `templates` | The catalogue | Everyone |
| `reports` | Reports from visitors | Moderators, through `moderation_queue()` |
| `moderators`, `reserved_usernames` | Lists you manage yourself | Nobody through the API |

Uploads go to the public `media` bucket, in a folder named after the profile. Owners can write only to their own folder: 120 files, 15 MB each, images, video and audio.

## Functions

| Function | Does |
| --- | --- |
| `save_site(doc, revision)` | Stores the whole draft at once, or refuses with `GR004` if it changed elsewhere |
| `publish_site()`, `unpublish_site()` | Writes or removes the snapshot |
| `get_public_site(username)` | One published site and its view count |
| `track_event(...)` | Counts a view or click, once per visitor per 30 minutes |
| `moderate_site(username, action)` | Suspend, lift, feature, dismiss. Moderators only |
| `delete_my_account()` | Removes the account and everything attached to it |

## Set up a hosted project

1. Create a project at [supabase.com](https://supabase.com). The free plan is enough to start.
2. Apply the migrations:

   ```bash
   npx supabase login
   npx supabase link --project-ref your-project-ref
   npx supabase db push
   ```

   Or paste the three files into the SQL editor, in order.
3. Follow the Supabase part of [DEPLOYMENT.md](DEPLOYMENT.md) for the login settings and emails.

## Change the database

Create a new migration. Do not edit one that has already run on a live project.

```bash
npx supabase migration new what_it_does
npx supabase db reset     # rebuilds the LOCAL database from scratch and deletes its data
npm run test:db
```

## Jobs for the owner

Run these in the Supabase SQL editor.

```sql
-- Make someone a moderator. A Moderation link then appears in their dashboard.
insert into public.moderators (user_id)
select id from auth.users where email = 'person@example.com';

-- Give a reserved name, such as grej, to its rightful owner.
update public.profiles set username = 'grej' where username = 'current-name';

-- Reserve another name.
insert into public.reserved_usernames (name) values ('some-name');

-- Take a template off the menu. Existing sites keep it.
update public.templates set enabled = false where slug = 'glitch';
```

After changing a username this way, the owner should press Publish once, so the new address appears at once.
