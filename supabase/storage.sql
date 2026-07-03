-- supabase/storage.sql
-- Audio uploads bucket. Uploads use SERVER-ISSUED SIGNED UPLOAD URLs:
-- the client asks a server action for a one-time signed path, uploads the file
-- straight to Storage with that token, then submits the resulting public URL.
-- That keeps the bucket closed to arbitrary anonymous writes.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'audio', 'audio', true,
  20971520,                              -- 20 MB cap
  array['audio/mpeg','audio/mp3','audio/wav','audio/x-wav','audio/ogg','audio/webm','audio/aac','audio/mp4','audio/x-m4a']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Public read so <audio> tags and the OBS display can stream files.
drop policy if exists "audio_public_read" on storage.objects;
create policy "audio_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'audio');

-- No anon INSERT policy: direct anonymous uploads are denied. The signed upload
-- URL minted by the service-role server action is what authorizes each upload.
