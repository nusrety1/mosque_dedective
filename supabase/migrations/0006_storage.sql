-- Mescid Dedektifi - Yorum fotoğrafları için depolama (Supabase Storage)
-- Bucket 'review-photos': herkese açık okuma; yükleme yalnızca oturum açan kullanıcının
-- kendi klasörüne (<user_id>/dosya.jpg) yapılabilir.
-- Supabase SQL Editor'de tek seferde çalıştırılabilir (idempotent).

-- 1) Bucket (5 MB sınır, yalnızca görsel türleri)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'review-photos',
  'review-photos',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 2) Erişim politikaları
drop policy if exists review_photos_read on storage.objects;
create policy review_photos_read on storage.objects
  for select using (bucket_id = 'review-photos');

drop policy if exists review_photos_insert on storage.objects;
create policy review_photos_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'review-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists review_photos_delete on storage.objects;
create policy review_photos_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'review-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
