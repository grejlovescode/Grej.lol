-- Triggers and functions. Every SECURITY DEFINER function pins search_path and
-- checks auth.uid() itself, because it bypasses row level security.

-- Shared helpers ------------------------------------------------------------

create function public.my_profile_id() returns uuid
language sql stable security definer set search_path = '' as
$$ select id from public.profiles where user_id = (select auth.uid()) $$;

create function public.is_moderator() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.moderators where user_id = (select auth.uid())) $$;

-- True for requests that arrive through the public API as a visitor or a user.
-- False for the SQL editor, migrations and the service role.
create function public.is_api_request() returns boolean
language sql stable set search_path = '' as
$$ select coalesce(auth.role(), '') in ('anon', 'authenticated') $$;

-- Usernames -----------------------------------------------------------------

create function public.username_is_reserved(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  with n as (select lower(p_name) as raw, regexp_replace(lower(p_name), '[-_]', '', 'g') as squashed)
  select exists (
    select 1 from public.reserved_usernames r, n
    where r.name = n.raw or replace(r.name, '-', '') = n.squashed
  )
  -- grej-support, official_grej, grejlolteam ...
  or exists (
    select 1 from n
    where squashed ~ '^(the)?grej(lol)?(admin|administrator|support|help|helpdesk|team|staff|official|security|billing|mod|moderator|moderation|system|verify|verified)s?$'
       or squashed ~ '^(admin|support|team|staff|official|security|billing|mod|moderator)s?grej(lol)?$'
  )
$$;

create function public.username_status(p_name text) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when lower(p_name) !~ '^[a-z0-9](?:[a-z0-9_-]{1,28}[a-z0-9])$' then 'invalid'
    when public.username_is_reserved(p_name) then 'reserved'
    when exists (
      select 1 from public.profiles
      where username = lower(p_name) and user_id is distinct from (select auth.uid())
    ) then 'taken'
    else 'available'
  end
$$;

create function public.profiles_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.username := lower(new.username);
  new.updated_at := now();
  -- An administrator can hand out a reserved name from the SQL editor.
  if public.is_api_request()
     and (tg_op = 'INSERT' or new.username is distinct from old.username)
     and public.username_is_reserved(new.username) then
    raise exception 'That username is reserved.' using errcode = 'GR001';
  end if;
  return new;
end $$;
create trigger profiles_guard before insert or update on public.profiles
  for each row execute function public.profiles_guard();

-- The first 1,000 people get a badge for being here.
create function public.profiles_early_badge() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.uid <= 1000 then insert into public.profile_badges (profile_id, badge) values (new.id, 'early'); end if;
  return new;
end $$;
create trigger profiles_early_badge after insert on public.profiles
  for each row execute function public.profiles_early_badge();

create function public.badges_of(p_id uuid) returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(b), '{}') from (
    select badge as b from public.profile_badges where profile_id = p_id
    union all select 'featured' from public.profiles where id = p_id and featured
  ) x
$$;
create function public.my_badges() returns text[]
language sql stable security definer set search_path = '' as $$ select public.badges_of(public.my_profile_id()) $$;

-- Username, discovery and moderation changes apply to the live site at once.
create function public.profiles_sync_published() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.published_sites set
    username = new.username,
    category = new.category,
    discoverable = new.discoverable,
    featured = new.featured,
    suspended = new.suspended_at is not null
  where profile_id = new.id;
  return new;
end $$;
create trigger profiles_sync_published
  after update of username, category, discoverable, featured, suspended_at on public.profiles
  for each row execute function public.profiles_sync_published();

-- Row limits ----------------------------------------------------------------
-- Enforced here as well as in the app, because the API can be called directly.

create function public.enforce_row_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  execute format('select count(*) from public.%I where profile_id = $1', tg_table_name) into n using new.profile_id;
  if n >= tg_argv[0]::int then
    raise exception 'You have reached the limit of % here.', tg_argv[0] using errcode = 'GR002';
  end if;
  return new;
end $$;
create trigger social_links_limit before insert on public.social_links for each row execute function public.enforce_row_limit('24');
create trigger projects_limit before insert on public.projects for each row execute function public.enforce_row_limit('40');
create trigger sections_limit before insert on public.profile_sections for each row execute function public.enforce_row_limit('24');

-- Saving --------------------------------------------------------------------
-- SECURITY INVOKER: row level security still applies to every statement.
-- One transaction, so a failed save never leaves half a site behind.

create function public.save_site(p_doc jsonb, p_revision int) returns int
language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid;
  v_rev int;
  p jsonb := p_doc -> 'profile';
  t jsonb := p_doc -> 'theme';
begin
  select id, revision into v_id, v_rev from public.profiles
    where user_id = (select auth.uid()) for update;
  if v_id is null then
    raise exception 'No site to save.' using errcode = 'GR003';
  end if;
  if v_rev <> p_revision then
    raise exception 'This site was changed somewhere else.' using errcode = 'GR004';
  end if;

  update public.profiles set
    display_name = coalesce(p ->> 'displayName', ''),
    bio = coalesce(p ->> 'bio', ''),
    status = coalesce(p ->> 'status', ''),
    location = coalesce(p ->> 'location', ''),
    avatar_url = coalesce(p ->> 'avatarUrl', ''),
    cover_url = coalesce(p ->> 'coverUrl', ''),
    selected_template = p_doc ->> 'template',
    revision = v_rev + 1
  where id = v_id;

  insert into public.profile_themes (profile_id, colors, typography, background, effects, layout_configuration)
  values (v_id, t -> 'colors', t -> 'typography', t -> 'background', t -> 'effects', t -> 'layout')
  on conflict (profile_id) do update set
    colors = excluded.colors, typography = excluded.typography, background = excluded.background,
    effects = excluded.effects, layout_configuration = excluded.layout_configuration;

  delete from public.social_links where profile_id = v_id;
  insert into public.social_links (id, profile_id, platform, label, url, visible, display_order)
  select (e ->> 'id')::uuid, v_id, e ->> 'platform', e ->> 'label', e ->> 'url', (e ->> 'visible')::boolean, ord
  from jsonb_array_elements(p_doc -> 'links') with ordinality x (e, ord);

  delete from public.projects where profile_id = v_id;
  insert into public.projects (id, profile_id, title, description, image_url, project_url, visible, display_order)
  select (e ->> 'id')::uuid, v_id, e ->> 'title', e ->> 'description', e ->> 'imageUrl', e ->> 'url', (e ->> 'visible')::boolean, ord
  from jsonb_array_elements(p_doc -> 'projects') with ordinality x (e, ord);

  delete from public.profile_sections where profile_id = v_id;
  insert into public.profile_sections (id, profile_id, section_type, configuration, visible, display_order)
  select (e ->> 'id')::uuid, v_id, e ->> 'type', e -> 'config', (e ->> 'visible')::boolean, ord
  from jsonb_array_elements(p_doc -> 'sections') with ordinality x (e, ord);

  return v_rev + 1;
end $$;

-- Publishing ----------------------------------------------------------------

create function public.publish_site() returns text
language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles;
  v_snapshot jsonb;
begin
  select * into p from public.profiles where user_id = (select auth.uid()) for update;
  if p.id is null then
    raise exception 'No site to publish.' using errcode = 'GR003';
  end if;
  if p.suspended_at is not null then
    raise exception 'This site is suspended.' using errcode = 'GR005';
  end if;
  if p.selected_template is null then
    raise exception 'Choose a template first.' using errcode = 'GR006';
  end if;

  -- Hidden items are left out entirely, not just hidden with CSS.
  select jsonb_build_object(
    'profile', jsonb_build_object(
      'displayName', p.display_name, 'bio', p.bio, 'status', p.status, 'location', p.location,
      'avatarUrl', p.avatar_url, 'coverUrl', p.cover_url),
    'template', p.selected_template,
    'theme', (select jsonb_build_object('colors', t.colors, 'typography', t.typography, 'background', t.background,
                'effects', t.effects, 'layout', t.layout_configuration)
              from public.profile_themes t where t.profile_id = p.id),
    'links', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'platform', l.platform, 'label', l.label,
                'url', l.url, 'visible', true) order by l.display_order)
              from public.social_links l where l.profile_id = p.id and l.visible and l.url <> ''), '[]'),
    'projects', coalesce((select jsonb_agg(jsonb_build_object('id', j.id, 'title', j.title, 'description', j.description,
                'imageUrl', j.image_url, 'url', j.project_url, 'visible', true) order by j.display_order)
              from public.projects j where j.profile_id = p.id and j.visible and j.title <> ''), '[]'),
    'sections', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'type', s.section_type,
                'config', s.configuration, 'visible', true) order by s.display_order)
              from public.profile_sections s where s.profile_id = p.id and s.visible), '[]')
  ) into v_snapshot;

  insert into public.published_sites as s
    (profile_id, username, display_name, category, template, snapshot, discoverable, featured)
  values (p.id, p.username, coalesce(nullif(p.display_name, ''), p.username), p.category, p.selected_template,
          v_snapshot, p.discoverable, p.featured)
  on conflict (profile_id) do update set
    username = excluded.username, display_name = excluded.display_name, category = excluded.category,
    template = excluded.template, snapshot = excluded.snapshot, discoverable = excluded.discoverable,
    updated_at = now();

  update public.profiles set published = true, published_revision = p.revision where id = p.id;
  return p.username;
end $$;

create function public.unpublish_site() returns text
language plpgsql security definer set search_path = '' as $$
declare v_name text; v_id uuid;
begin
  update public.profiles set published = false, published_revision = null
    where user_id = (select auth.uid()) returning id, username into v_id, v_name;
  delete from public.published_sites where profile_id = v_id;
  return v_name;
end $$;

-- Public reads --------------------------------------------------------------
-- Works for sites that opted out of discovery: you need to know the address.

create function public.get_public_site(p_username text)
returns table (username text, category text, discoverable boolean, snapshot jsonb, published_at timestamptz, updated_at timestamptz, views bigint, uid bigint, badges text[])
language sql stable security definer set search_path = '' as $$
  select s.username, s.category, s.discoverable, s.snapshot, s.published_at, s.updated_at,
    (select count(*) from public.analytics a where a.profile_id = s.profile_id and a.event_type = 'view'),
    (select p.uid from public.profiles p where p.id = s.profile_id), public.badges_of(s.profile_id)
  from public.published_sites s
  where s.username = lower(p_username) and not s.suspended
$$;

-- Analytics -----------------------------------------------------------------

create function public.track_event(p_username text, p_event text, p_target text, p_visitor text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  select profile_id into v_id from public.published_sites where username = lower(p_username) and not suspended;
  if v_id is null then return; end if;

  -- A reload is not a second visit.
  if exists (
    select 1 from public.analytics where profile_id = v_id and event_type = p_event
      and target = left(coalesce(p_target, ''), 120) and visitor_hash = left(p_visitor, 64)
      and created_at > now() - interval '30 minutes'
  ) then return; end if;

  -- Flood guard: one site cannot be used to fill the table.
  if (select count(*) from (select 1 from public.analytics where profile_id = v_id
        and created_at > now() - interval '1 minute' limit 300) x) >= 300 then return; end if;

  insert into public.analytics (profile_id, event_type, target, visitor_hash)
  values (v_id, p_event, left(coalesce(p_target, ''), 120), left(p_visitor, 64));
end $$;

create function public.site_analytics(p_days int default 30) returns jsonb
language sql stable security definer set search_path = '' as $$
  with days as (
    select d::date as day from generate_series(
      (now() at time zone 'utc')::date - (least(greatest(p_days, 1), 90) - 1), (now() at time zone 'utc')::date, interval '1 day') d
  ), ev as (
    select event_type, target, visitor_hash, (created_at at time zone 'utc')::date as day
    from public.analytics
    where profile_id = (select public.my_profile_id())
      and created_at >= (select min(day) from days)::timestamp at time zone 'utc'
  )
  select jsonb_build_object(
    'days', (select jsonb_agg(jsonb_build_object('day', d.day,
        'views', (select count(*) from ev where ev.day = d.day and event_type = 'view'),
        'visitors', (select count(distinct visitor_hash) from ev where ev.day = d.day and event_type = 'view')) order by d.day) from days d),
    'total', (select count(*) from public.analytics where profile_id = (select public.my_profile_id()) and event_type = 'view'),
    'clicks', (select count(*) from ev where event_type <> 'view'),
    'top', coalesce((select jsonb_agg(x) from (
        select target, event_type as kind, count(*) as clicks from ev where event_type <> 'view'
        group by 1, 2 order by 3 desc, 1 limit 8) x), '[]')
  )
$$;

-- Reports and moderation ----------------------------------------------------

create function public.report_site(p_username text, p_reason text, p_details text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  select profile_id into v_id from public.published_sites where username = lower(p_username);
  if v_id is null then
    raise exception 'That site is not published.' using errcode = 'GR003';
  end if;
  -- Past 25 open reports on one site, more of them add nothing for a moderator.
  if (select count(*) from public.reports where profile_id = v_id and status = 'open') >= 25 then return; end if;
  insert into public.reports (profile_id, reason, details) values (v_id, p_reason, left(coalesce(p_details, ''), 1000));
end $$;

create function public.moderation_queue()
returns table (id uuid, username text, display_name text, reason text, details text, created_at timestamptz, suspended boolean, featured boolean)
language sql stable security definer set search_path = '' as $$
  select r.id, p.username, p.display_name, r.reason, r.details, r.created_at, p.suspended_at is not null, p.featured
  from public.reports r join public.profiles p on p.id = r.profile_id
  where r.status = 'open' and (select public.is_moderator())
  order by r.created_at limit 100
$$;

create function public.moderate_site(p_username text, p_action text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_badge text := split_part(p_action, ':', 2);
begin
  if not (select public.is_moderator()) then
    raise exception 'Moderators only.' using errcode = '42501';
  end if;
  select id into v_id from public.profiles where username = lower(p_username);
  if v_id is null then raise exception 'No such user.' using errcode = 'GR003'; end if;

  case split_part(p_action, ':', 1)
    when 'grant'     then insert into public.profile_badges (profile_id, badge) values (v_id, v_badge) on conflict do nothing;
    when 'revoke'    then delete from public.profile_badges where profile_id = v_id and badge = v_badge;
    when 'suspend'   then update public.profiles set suspended_at = now() where id = v_id;
                          update public.reports set status = 'resolved', resolved_by = auth.uid(), resolved_at = now()
                            where profile_id = v_id and status = 'open';
    when 'unsuspend' then update public.profiles set suspended_at = null where id = v_id;
    when 'feature'   then update public.profiles set featured = true where id = v_id;
    when 'unfeature' then update public.profiles set featured = false where id = v_id;
    when 'dismiss'   then update public.reports set status = 'dismissed', resolved_by = auth.uid(), resolved_at = now()
                            where profile_id = v_id and status = 'open';
    else raise exception 'Unknown action.' using errcode = '22023';
  end case;
end $$;

-- Accounts ------------------------------------------------------------------

create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'Not signed in.' using errcode = '42501'; end if;
  delete from auth.users where id = (select auth.uid());
end $$;
