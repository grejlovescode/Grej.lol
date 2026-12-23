-- GREJ.LOL core schema.
--
-- The tables in this file hold each owner's working DRAFT. Nobody but the owner
-- can read them. Publishing copies a filtered snapshot into `published_sites`,
-- which is the only thing visitors ever see (see 20261222000002_functions.sql).

-- ---------------------------------------------------------------- templates --
-- Catalogue only. Layout code and default themes live in src/templates, where
-- they are type-checked. `tier` exists so premium templates can be added later.
create table public.templates (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  name        text not null,
  description text not null,
  category    text not null,
  tier        text not null default 'free' check (tier in ('free', 'premium')),
  enabled     boolean not null default true,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now()
);

insert into public.templates (slug, name, description, category, sort_order) values
  ('card',   'Card',    'Everything centered on one card.', 'Layout', 1),
  ('banner', 'Banner',  'A cover image on top, details below.', 'Layout', 2),
  ('split',  'Wide',    'Avatar on one side, the rest next to it.', 'Layout', 3),
  ('bare',   'No card', 'Straight on the background.', 'Layout', 4);

-- ------------------------------------------------------- reserved usernames --
create table public.reserved_usernames (
  name   text primary key check (name = lower(name)),
  reason text not null default 'system'
);

insert into public.reserved_usernames (name, reason)
select unnest(array[
  -- routes, present and likely
  'about','account','admin','api','app','apps','assets','auth','billing','blog','callback','cdn','changelog','claim',
  'community','contact','cookies','create','dashboard','demo','developers','discover','docs','domains','download',
  'edit','editor','explore','export','favicon','features','feed','files','forgot-password','forum','free','guide',
  'guides','health','help','home','icon','images','import','index','invite','jobs','join','legal','library','login',
  'logout','logs','mail','manage','manifest','media','me','moderation','new','news','next','notifications','oauth',
  'onboarding','opengraph-image','page','password','pay','payment','payments','plans','preview','premium','press','pricing',
  'privacy','pro','profile','profiles','public','register','report','reports','reset-password','robots','rss',
  'sample','samples','search','security','settings','shop','signin','signout','signup','site','sitemap','sites',
  'static','status','store','subscribe','support','team','template','templates','terms','theme','themes','tos','undefined',
  'null','unsubscribe','upload','uploads','user','username','users','verify','www'
]), 'route'
on conflict do nothing;

insert into public.reserved_usernames (name, reason)
select unnest(array[
  'grej','grejlol','grejlabs','administrator','mod','moderator','moderators','owner','root','staff','system','sysadmin',
  'official','postmaster','webmaster','hostmaster','abuse','noreply','no-reply','trust','safety','supabase','anonymous','everyone'
]), 'identity'
on conflict do nothing;

-- ----------------------------------------------------------------- profiles --
create table public.profiles (
  id                uuid primary key default gen_random_uuid(),
  -- Public number, in order of arrival.
  uid               bigint generated always as identity unique,
  user_id           uuid not null unique references auth.users (id) on delete cascade,
  username          text not null unique,
  display_name      text not null default '',
  bio               text not null default '',
  status            text not null default '',
  location          text not null default '',
  avatar_url        text not null default '',
  cover_url         text not null default '',
  category          text not null default 'other',
  selected_template text references public.templates (slug) on update cascade,
  discoverable      boolean not null default true,
  -- Bumped on every save, so a second open tab cannot silently overwrite the first.
  revision          int not null default 0,
  -- Columns below are only written by functions; users hold no UPDATE grant on them.
  published         boolean not null default false,
  published_revision int,
  featured          boolean not null default false,
  suspended_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),

  constraint username_format check (username ~ '^[a-z0-9](?:[a-z0-9_-]{1,28}[a-z0-9])$'),
  constraint display_name_length check (char_length(display_name) <= 60),
  constraint bio_length check (char_length(bio) <= 600),
  constraint status_length check (char_length(status) <= 80),
  constraint location_length check (char_length(location) <= 60),
  constraint avatar_url_valid check (avatar_url = '' or (avatar_url ~* '^https?://' and char_length(avatar_url) <= 1000)),
  constraint cover_url_valid check (cover_url = '' or (cover_url ~* '^https?://' and char_length(cover_url) <= 1000)),
  constraint category_valid check (category in ('developer','designer','artist','creator','social','gamer','student','entrepreneur','other'))
);

create table public.profile_themes (
  id                   uuid primary key default gen_random_uuid(),
  profile_id           uuid not null unique references public.profiles (id) on delete cascade,
  colors               jsonb not null default '{}',
  typography           jsonb not null default '{}',
  background           jsonb not null default '{}',
  effects              jsonb not null default '{}',
  layout_configuration jsonb not null default '{}',
  constraint theme_size check (
    octet_length(colors::text) + octet_length(typography::text) + octet_length(background::text)
    + octet_length(effects::text) + octet_length(layout_configuration::text) < 12000
  )
);

create table public.social_links (
  id            uuid primary key default gen_random_uuid(),
  profile_id    uuid not null references public.profiles (id) on delete cascade,
  platform      text not null check (platform in ('github','discord','instagram','x','youtube','linkedin','twitch','tiktok','spotify','soundcloud','steam','roblox','telegram','snapchat','reddit','bluesky','kofi','website','email')),
  label         text not null default '' check (char_length(label) <= 60),
  url           text not null default '' check (url = '' or (url ~* '^(https?://|mailto:)' and char_length(url) <= 1000)),
  display_order int not null default 0,
  visible       boolean not null default true
);
create index social_links_profile on public.social_links (profile_id, display_order);

create table public.projects (
  id            uuid primary key default gen_random_uuid(),
  profile_id    uuid not null references public.profiles (id) on delete cascade,
  title         text not null default '' check (char_length(title) <= 100),
  description   text not null default '' check (char_length(description) <= 600),
  image_url     text not null default '' check (image_url = '' or (image_url ~* '^https?://' and char_length(image_url) <= 1000)),
  project_url   text not null default '' check (project_url = '' or (project_url ~* '^https?://' and char_length(project_url) <= 1000)),
  display_order int not null default 0,
  visible       boolean not null default true
);
create index projects_profile on public.projects (profile_id, display_order);

create table public.profile_sections (
  id            uuid primary key default gen_random_uuid(),
  profile_id    uuid not null references public.profiles (id) on delete cascade,
  section_type  text not null check (section_type in ('text','projects','music','video','gallery','quote','list')),
  configuration jsonb not null default '{}' check (octet_length(configuration::text) < 16000),
  display_order int not null default 0,
  visible       boolean not null default true
);
create index profile_sections_profile on public.profile_sections (profile_id, display_order);

-- Handed out by a trigger or a moderator. Owners can hide a badge, never add one.
create table public.profile_badges (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  badge      text not null check (badge in ('staff','verified','early','contributor','hunter')),
  created_at timestamptz not null default now(),
  primary key (profile_id, badge)
);

-- ---------------------------------------------------------- published_sites --
create table public.published_sites (
  profile_id   uuid primary key references public.profiles (id) on delete cascade,
  username     text not null unique,
  display_name text not null,
  category     text not null,
  template     text not null references public.templates (slug) on update cascade,
  snapshot     jsonb not null,
  discoverable boolean not null,
  featured     boolean not null default false,
  suspended    boolean not null default false,
  published_at timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index published_sites_recent on public.published_sites (published_at desc) where discoverable and not suspended;
create index published_sites_category on public.published_sites (category, published_at desc) where discoverable and not suspended;

-- ---------------------------------------------------------------- analytics --
-- No IP address, user agent or account is stored. visitor_hash is salted with a
-- random value that the server throws away every day, so it cannot be reversed
-- or followed from one day to the next.
create table public.analytics (
  id           bigint generated always as identity primary key,
  profile_id   uuid not null references public.profiles (id) on delete cascade,
  event_type   text not null check (event_type in ('view','link_click','project_click')),
  target       text not null default '' check (char_length(target) <= 120),
  visitor_hash text not null default '' check (char_length(visitor_hash) <= 64),
  created_at   timestamptz not null default now()
);
create index analytics_profile_time on public.analytics (profile_id, created_at desc);

-- --------------------------------------------------------------- moderation --
create table public.moderators (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid not null references public.profiles (id) on delete cascade,
  reason      text not null check (reason in ('impersonation','spam','harassment','illegal','sexual','malware','other')),
  details     text not null default '' check (char_length(details) <= 1000),
  status      text not null default 'open' check (status in ('open','resolved','dismissed')),
  created_at  timestamptz not null default now(),
  resolved_by uuid references auth.users (id) on delete set null,
  resolved_at timestamptz
);
create index reports_open on public.reports (created_at) where status = 'open';
create index reports_profile on public.reports (profile_id);
