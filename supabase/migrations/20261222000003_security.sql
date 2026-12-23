-- Row level security, grants and storage.

alter table public.templates          enable row level security;
alter table public.reserved_usernames enable row level security;
alter table public.profiles           enable row level security;
alter table public.profile_themes     enable row level security;
alter table public.social_links       enable row level security;
alter table public.projects           enable row level security;
alter table public.profile_sections   enable row level security;
alter table public.onboarding         enable row level security;
alter table public.published_sites    enable row level security;
alter table public.analytics          enable row level security;
alter table public.moderators         enable row level security;
alter table public.reports            enable row level security;

-- Start from nothing, then grant exactly what the app uses.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

grant usage on schema public to anon, authenticated;

-- templates: public catalogue
grant select on public.templates to anon, authenticated;
create policy "anyone reads enabled templates" on public.templates for select using (enabled);

-- profiles: owner only, and only some columns are writable
grant select on public.profiles to authenticated;
grant insert (user_id, username, display_name, bio, status, location, category, discoverable) on public.profiles to authenticated;
grant update (username, display_name, bio, status, location, avatar_url, cover_url, category,
              selected_template, discoverable, revision) on public.profiles to authenticated;
create policy "owner reads profile" on public.profiles for select to authenticated using (user_id = (select auth.uid()));
create policy "owner creates profile" on public.profiles for insert to authenticated with check (user_id = (select auth.uid()));
create policy "owner updates profile" on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- draft content: owner only
grant select, insert, update, delete on public.profile_themes, public.social_links, public.projects, public.profile_sections to authenticated;
create policy "owner manages theme" on public.profile_themes for all to authenticated
  using (profile_id = (select public.my_profile_id())) with check (profile_id = (select public.my_profile_id()));
create policy "owner manages links" on public.social_links for all to authenticated
  using (profile_id = (select public.my_profile_id())) with check (profile_id = (select public.my_profile_id()));
create policy "owner manages projects" on public.projects for all to authenticated
  using (profile_id = (select public.my_profile_id())) with check (profile_id = (select public.my_profile_id()));
create policy "owner manages sections" on public.profile_sections for all to authenticated
  using (profile_id = (select public.my_profile_id())) with check (profile_id = (select public.my_profile_id()));

grant select, insert, update on public.onboarding to authenticated;
create policy "owner manages onboarding" on public.onboarding for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- published sites: listing covers only sites that opted in to discovery.
-- Everything else goes through get_public_site(), which needs the username.
grant select on public.published_sites to anon, authenticated;
create policy "anyone lists discoverable sites" on public.published_sites for select using (discoverable and not suspended);

-- analytics, reports, moderators, reserved_usernames: no direct access at all.

grant execute on function public.my_profile_id()        to authenticated;
grant execute on function public.is_moderator()         to authenticated;
grant execute on function public.is_api_request()       to authenticated;
grant execute on function public.username_is_reserved(text) to authenticated;
grant execute on function public.username_status(text)  to anon, authenticated;
grant execute on function public.save_site(jsonb, int)  to authenticated;
grant execute on function public.publish_site()         to authenticated;
grant execute on function public.unpublish_site()       to authenticated;
grant execute on function public.get_public_site(text)  to anon, authenticated;
grant execute on function public.track_event(text, text, text, text) to anon, authenticated;
grant execute on function public.site_analytics(int)    to authenticated;
grant execute on function public.report_site(text, text, text) to anon, authenticated;
grant execute on function public.moderation_queue()     to authenticated;
grant execute on function public.moderate_site(text, text) to authenticated;
grant execute on function public.delete_my_account()    to authenticated;

-- storage -------------------------------------------------------------------
-- Files live under <profile id>/. SVG is not allowed: it can carry scripts.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 15728640,
        array['image/webp','image/png','image/jpeg','image/gif','image/avif','video/mp4','video/webm',
              'audio/mpeg','audio/mp4','audio/ogg','audio/wav'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create function public.media_count() returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from storage.objects
  where bucket_id = 'media' and (storage.foldername(name))[1] = (select public.my_profile_id())::text
$$;
revoke all on function public.media_count() from public, anon;
grant execute on function public.media_count() to authenticated;

create policy "owner lists media" on storage.objects for select to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select public.my_profile_id())::text);
create policy "owner uploads media" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = (select public.my_profile_id())::text
              and (select public.media_count()) < 120);
create policy "owner deletes media" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select public.my_profile_id())::text);
