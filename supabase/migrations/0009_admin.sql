-- Mescid Dedektifi - Yönetici (admin) rolü, yetkileri ve yönetim RPC'leri
-- Admin panelinin veri katmanı: mescid bilgisi/fotoğrafı düzenleme, kullanıcı
-- listesi, yorum & öneri moderasyonu.
--
-- ÖN KOŞUL: 0001..0008 migration'ları çalıştırılmış olmalı.
-- Supabase SQL Editor'de tek seferde çalıştırılabilir. Tekrar çalıştırmaya dayanıklıdır.
--
-- NOT: Yeni enum değeri ('admin') bu betikte hiçbir yerde doğrudan enum olarak
-- kullanılmaz; yalnızca ::text karşılaştırması ile kontrol edilir. Böylece
-- "ALTER TYPE ... ADD VALUE" aynı işlem içinde kullanılamaz kuralına takılmaz.

set search_path = public, extensions;

-- 1) user_role enum'una 'admin' değerini ekle
alter type user_role add value if not exists 'admin';

-- 2) Yöneticilik kontrolü. security definer sayesinde RLS döngüsüne girmez.
create or replace function is_admin(p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $$
  select exists (
    select 1
    from profiles p
    where p.id = coalesce(p_user_id, auth.uid())
      and p.role::text = 'admin'
  );
$$;

-- 3) RLS: yöneticiye ek yetkiler (mevcut politikaların ÜZERİNE eklenir).
--    Postgres politikaları OR ile birleştiği için normal kullanıcı davranışı bozulmaz.

-- mosques
drop policy if exists mosques_admin_update on mosques;
create policy mosques_admin_update on mosques
  for update to authenticated using (is_admin()) with check (is_admin());

drop policy if exists mosques_admin_delete on mosques;
create policy mosques_admin_delete on mosques
  for delete to authenticated using (is_admin());

-- reviews
drop policy if exists reviews_admin_select on reviews;
create policy reviews_admin_select on reviews
  for select to authenticated using (is_admin());

drop policy if exists reviews_admin_update on reviews;
create policy reviews_admin_update on reviews
  for update to authenticated using (is_admin()) with check (is_admin());

drop policy if exists reviews_admin_delete on reviews;
create policy reviews_admin_delete on reviews
  for delete to authenticated using (is_admin());

-- suggestions
drop policy if exists suggestions_admin_update on suggestions;
create policy suggestions_admin_update on suggestions
  for update to authenticated using (is_admin()) with check (is_admin());

drop policy if exists suggestions_admin_delete on suggestions;
create policy suggestions_admin_delete on suggestions
  for delete to authenticated using (is_admin());

-- profiles (rol değiştirme vb.)
drop policy if exists profiles_admin_update on profiles;
create policy profiles_admin_update on profiles
  for update to authenticated using (is_admin()) with check (is_admin());

/* ------------------------------------------------------------------ */
/* Yönetim RPC'leri                                                    */
/* ------------------------------------------------------------------ */

-- Dashboard sayaçları
create or replace function admin_get_stats()
returns jsonb
language sql
stable
security definer
set search_path = public, extensions
as $$
  select case when is_admin() then jsonb_build_object(
    'users', (select count(*) from profiles),
    'mosques', (select count(*) from mosques),
    'verifiedMosques', (select count(*) from mosques where verified),
    'reviews', (select count(*) from reviews),
    'pendingReviews', (select count(*) from reviews where status = 'pending'),
    'suggestions', (select count(*) from suggestions),
    'openSuggestions', (select count(*) from suggestions where status = 'open')
  ) else '{}'::jsonb end;
$$;

-- Kayıtlı kullanıcı listesi
create or replace function admin_list_users()
returns setof jsonb
language sql
stable
security definer
set search_path = public, extensions
as $$
  select jsonb_build_object(
    'id', p.id,
    'name', p.name,
    'email', p.email,
    'role', p.role,
    'city', p.city,
    'points', p.points,
    'reviewCount', p.review_count,
    'suggestionCount', p.suggestion_count,
    'joinedAt', p.joined_at
  )
  from profiles p
  where is_admin()
  order by p.joined_at desc;
$$;

-- Tüm mescidler (doğrulanmamış olanlar dahil)
create or replace function admin_list_mosques(p_query text default null)
returns setof jsonb
language sql
stable
security definer
set search_path = public, extensions
as $$
  select mosque_shape(m, null::double precision)
  from mosques m
  where is_admin()
    and (
      p_query is null or p_query = ''
      or m.name ilike '%' || p_query || '%'
      or m.district ilike '%' || p_query || '%'
      or m.city ilike '%' || p_query || '%'
    )
  order by m.created_at desc;
$$;

-- Mescid bilgilerini + fotoğraflarını güncelle (kısmi güncelleme: jsonb patch)
create or replace function admin_update_mosque(p_id uuid, p_patch jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mosque mosques;
begin
  if not is_admin() then
    raise exception 'Bu işlem için yönetici yetkisi gerekir.' using errcode = 'P0001';
  end if;

  update mosques m set
    name = coalesce(p_patch->>'name', m.name),
    place_type = coalesce((p_patch->>'placeType')::place_type, m.place_type),
    venue_type = coalesce((p_patch->>'venueType')::venue_type, m.venue_type),
    status = coalesce((p_patch->>'status')::mosque_status, m.status),
    street = coalesce(p_patch->>'street', m.street),
    district = coalesce(p_patch->>'district', m.district),
    city = coalesce(p_patch->>'city', m.city),
    description = coalesce(p_patch->>'description', m.description),
    directions = coalesce(p_patch->>'directions', m.directions),
    capacity = coalesce((p_patch->>'capacity')::integer, m.capacity),
    verified = coalesce((p_patch->>'verified')::boolean, m.verified),
    photos = case
      when p_patch ? 'photos'
      then coalesce((select array_agg(value) from jsonb_array_elements_text(p_patch->'photos') as value), '{}')
      else m.photos
    end,
    amenities = case
      when p_patch ? 'amenities'
      then coalesce((select array_agg(value)::mosque_amenity[] from jsonb_array_elements_text(p_patch->'amenities') as value), '{}'::mosque_amenity[])
      else m.amenities
    end,
    location = case
      when p_patch ? 'lat' and p_patch ? 'lng'
      then ST_SetSRID(ST_MakePoint((p_patch->>'lng')::double precision, (p_patch->>'lat')::double precision), 4326)::geography
      else m.location
    end
  where m.id = p_id
  returning * into v_mosque;

  if v_mosque.id is null then
    raise exception 'Mescid bulunamadı.' using errcode = 'P0001';
  end if;

  return mosque_shape(v_mosque, null::double precision);
end;
$$;

-- Doğrulama durumunu değiştir
create or replace function admin_set_mosque_verified(p_id uuid, p_verified boolean)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not is_admin() then
    raise exception 'Bu işlem için yönetici yetkisi gerekir.' using errcode = 'P0001';
  end if;
  update mosques set verified = p_verified where id = p_id;
end;
$$;

-- Mescid sil
create or replace function admin_delete_mosque(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not is_admin() then
    raise exception 'Bu işlem için yönetici yetkisi gerekir.' using errcode = 'P0001';
  end if;
  delete from mosques where id = p_id;
end;
$$;

-- Yorum listesi (durum filtresiyle; doğrulanmamış/yayın bekleyenler dahil)
create or replace function admin_list_reviews(p_status text default null)
returns setof jsonb
language sql
stable
security definer
set search_path = public, extensions
as $$
  select jsonb_build_object(
    'id', r.id,
    'mosqueId', r.mosque_id,
    'mosqueName', coalesce(m.name, ''),
    'authorId', r.author_id,
    'authorName', coalesce(pr.name, 'Misafir'),
    'authorRole', coalesce(pr.role, 'member'),
    'ratings', jsonb_build_object(
      'overall', r.overall,
      'cleanliness', r.cleanliness,
      'accessibility', r.accessibility
    ),
    'comment', r.comment,
    'photos', to_jsonb(r.photos),
    'visitedAt', r.visited_at,
    'createdAt', r.created_at,
    'helpfulCount', r.helpful_count,
    'status', r.status
  )
  from reviews r
  left join profiles pr on pr.id = r.author_id
  left join mosques m on m.id = r.mosque_id
  where is_admin()
    and (p_status is null or p_status = '' or r.status::text = p_status)
  order by r.created_at desc;
$$;

create or replace function admin_set_review_status(p_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not is_admin() then
    raise exception 'Bu işlem için yönetici yetkisi gerekir.' using errcode = 'P0001';
  end if;
  update reviews set status = p_status::review_status where id = p_id;
end;
$$;

create or replace function admin_delete_review(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not is_admin() then
    raise exception 'Bu işlem için yönetici yetkisi gerekir.' using errcode = 'P0001';
  end if;
  delete from reviews where id = p_id;
end;
$$;

-- Öneri listesi (durum filtresiyle)
create or replace function admin_list_suggestions(p_status text default null)
returns setof jsonb
language sql
stable
security definer
set search_path = public, extensions
as $$
  select jsonb_build_object(
    'id', s.id,
    'mosqueId', s.mosque_id,
    'mosqueName', coalesce(m.name, ''),
    'authorId', s.author_id,
    'authorName', coalesce(pr.name, 'Misafir'),
    'type', s.type,
    'title', s.title,
    'body', s.body,
    'status', s.status,
    'votes', s.votes,
    'createdAt', s.created_at
  )
  from suggestions s
  left join profiles pr on pr.id = s.author_id
  left join mosques m on m.id = s.mosque_id
  where is_admin()
    and (p_status is null or p_status = '' or s.status::text = p_status)
  order by s.created_at desc;
$$;

create or replace function admin_set_suggestion_status(p_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not is_admin() then
    raise exception 'Bu işlem için yönetici yetkisi gerekir.' using errcode = 'P0001';
  end if;
  update suggestions set status = p_status::suggestion_status where id = p_id;
end;
$$;

create or replace function admin_delete_suggestion(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not is_admin() then
    raise exception 'Bu işlem için yönetici yetkisi gerekir.' using errcode = 'P0001';
  end if;
  delete from suggestions where id = p_id;
end;
$$;

-- Kullanıcı rolünü değiştir
create or replace function admin_set_user_role(p_id uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not is_admin() then
    raise exception 'Bu işlem için yönetici yetkisi gerekir.' using errcode = 'P0001';
  end if;
  update profiles set role = p_role::user_role where id = p_id;
end;
$$;

-- 4) Mescid fotoğrafları için depolama kovası (yalnızca yönetici yazar)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'mosque-photos',
  'mosque-photos',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists mosque_photos_read on storage.objects;
create policy mosque_photos_read on storage.objects
  for select using (bucket_id = 'mosque-photos');

drop policy if exists mosque_photos_insert on storage.objects;
create policy mosque_photos_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'mosque-photos' and public.is_admin());

drop policy if exists mosque_photos_delete on storage.objects;
create policy mosque_photos_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'mosque-photos' and public.is_admin());

-- 5) İlk yöneticiyi atamak için kullanım:
--    update profiles set role = 'admin' where email = 'yonetici@ornek.com';
