-- AudioBattle mobile-safe audio upload bucket hardening
-- Run once in Supabase SQL Editor.
-- Safe/idempotent.

do $$
declare
  target_bucket text;
begin
  -- Try common AudioBattle bucket names.
  select id
  into target_bucket
  from storage.buckets
  where id in (
    'audio',
    'audios',
    'audio-drops',
    'drops',
    'submissions',
    'battle-audio',
    'audiobattle'
  )
  limit 1;

  if target_bucket is null then
    raise notice 'No known audio bucket found. Existing buckets:';
    return;
  end if;

  update storage.buckets
  set
    file_size_limit = 20971520,
    allowed_mime_types = array[
      'audio/mpeg',
      'audio/mp3',
      'audio/wav',
      'audio/x-wav',
      'audio/mp4',
      'audio/x-m4a',
      'audio/aac',
      'audio/ogg',
      'audio/oga',
      'application/ogg'
    ]
  where id = target_bucket;

  raise notice 'Updated audio upload bucket: %', target_bucket;
end $$;