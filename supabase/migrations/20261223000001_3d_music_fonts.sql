-- 3D layouts, font uploads, and room for playlists and slideshows in a theme.

insert into public.templates (slug, name, description, category, sort_order) values
  ('prism',  'Prism',  'A solid that turns. Every section gets a side of its own.', '3D', 5),
  ('orbit',  'Orbit',  'Links circle around the avatar.', '3D', 6),
  ('tunnel', 'Tunnel', 'Cards lined up into the distance.', '3D', 7);

alter table public.profile_themes drop constraint theme_size;
alter table public.profile_themes add constraint theme_size check (
  octet_length(colors::text) + octet_length(typography::text) + octet_length(background::text)
  + octet_length(effects::text) + octet_length(layout_configuration::text) < 48000
);

update storage.buckets set
  file_size_limit = 31457280,
  allowed_mime_types = allowed_mime_types || array['font/woff2','font/woff','font/ttf','font/otf']
where id = 'media';
