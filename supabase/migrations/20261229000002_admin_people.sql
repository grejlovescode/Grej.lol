-- Everyone who has claimed a username, newest first, for the admin panel.

create function public.admin_people(p_query text default '', p_page int default 0)
returns table (uid bigint, username text, display_name text, created_at timestamptz, published boolean, suspended boolean, featured boolean, badges text[], total bigint)
language sql stable security definer set search_path = '' as $$
  select p.uid, p.username, p.display_name, p.created_at, p.published, p.suspended_at is not null, p.featured, public.badges_of(p.id), count(*) over ()
  from public.profiles p
  where (select public.is_moderator())
    and (strpos(p.username, lower(p_query)) > 0 or strpos(lower(p.display_name), lower(p_query)) > 0)
  order by p.uid desc
  limit 50 offset greatest(p_page, 0) * 50
$$;

revoke all on function public.admin_people(text, int) from public, anon;
grant execute on function public.admin_people(text, int) to authenticated;
