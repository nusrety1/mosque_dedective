-- Mescid Dedektifi - Vitrin (kapak) görseli
-- Amaç: Kartlarda (ana sayfa vitrini, listeler) tek bir "kapak" görseli gösterilir.
--       Kapak, o mescidin YAYINLANMIŞ yorumlarındaki fotoğraflardan rastgele seçilip
--       mosques.cover_photo alanına KALICI olarak yazılır. Admin panelinden
--       değiştirilene kadar sabit kalır; farklı bir görsel seçildiğinde güncellenir.
--
-- ÖN KOŞUL: 0001..0022 migration'ları çalıştırılmış olmalı.
-- Supabase SQL Editor'de tek seferde çalıştırılabilir (idempotent).

set search_path = public, extensions;

-- 1) Kapak görseli kolonu (yoksa ekle).
alter table mosques add column if not exists cover_photo text;

-- 2) Bir mescidin yayınlanmış yorum fotoğraflarından rastgele bir URL seçer.
create or replace function pick_random_review_photo(p_mosque_id uuid)
returns text
language sql
stable
security definer
set search_path = public, extensions
as $$
  select (array_agg(p.url order by random()))[1]
  from (
    select unnest(r.photos) as url
    from reviews r
    where r.mosque_id = p_mosque_id and r.status = 'published'
  ) p
  where p.url is not null and p.url <> '';
$$;

-- 3) Kapak yoksa yorum fotoğraflarından rastgele bir kapak atar. Kapak zaten
--    varsa (admin seçimi veya önceki atama) DOKUNMAZ.
create or replace function assign_random_cover(p_mosque_id uuid)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_photo text;
begin
  if exists (select 1 from mosques where id = p_mosque_id and cover_photo is null) then
    v_photo := pick_random_review_photo(p_mosque_id);
    if v_photo is not null then
      update mosques
      set cover_photo = v_photo
      where id = p_mosque_id and cover_photo is null;
    end if;
  end if;
end;
$$;

-- 4) Mevcut kayıtlar için backfill: yorum fotoğrafı olup kapağı olmayan mescidlere
--    rastgele bir kapak ata.
update mosques m
set cover_photo = (
  select (array_agg(p.url order by random()))[1]
  from (
    select unnest(r.photos) as url
    from reviews r
    where r.mosque_id = m.id and r.status = 'published'
  ) p
  where p.url is not null and p.url <> ''
)
where m.cover_photo is null
  and exists (
    select 1
    from reviews r
    where r.mosque_id = m.id
      and r.status = 'published'
      and array_length(r.photos, 1) > 0
  );

-- 5) Yeni yorum eklendiğinde: kapağı olmayan mescide rastgele bir kapak ata.
create or replace function trg_reviews_assign_cover()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if new.mosque_id is not null and array_length(new.photos, 1) > 0 then
    perform assign_random_cover(new.mosque_id);
  end if;
  return null;
end;
$$;

drop trigger if exists reviews_assign_cover on reviews;
create trigger reviews_assign_cover
after insert on reviews
for each row execute function trg_reviews_assign_cover();

-- 6) mosque_shape: kapak görselini (coverPhoto) JSON çıktısına ekle.
--    (search_mosques, get_mosque_by_slug, get_leaderboards, admin_list_mosques,
--     map_mosques bu fonksiyon üzerinden kapağı otomatik döndürür.)
create or replace function mosque_shape(m mosques, dist double precision default null)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'id', m.id,
    'slug', m.slug,
    'name', m.name,
    'placeType', m.place_type,
    'venueType', m.venue_type,
    'status', m.status,
    'point', jsonb_build_object(
      'lat', ST_Y(m.location::geometry),
      'lng', ST_X(m.location::geometry)
    ),
    'address', jsonb_build_object(
      'street', m.street,
      'district', m.district,
      'city', m.city
    ),
    'description', m.description,
    'directions', m.directions,
    'photos', to_jsonb(m.photos),
    'coverPhoto', m.cover_photo,
    'amenities', to_jsonb(m.amenities),
    'capacity', m.capacity,
    'verified', m.verified,
    'createdBy', m.created_by,
    'createdAt', m.created_at,
    'ratings', jsonb_build_object(
      'overall', m.overall,
      'cleanliness', m.cleanliness,
      'accessibility', m.accessibility
    ),
    'reviewCount', m.review_count,
    'suggestionCount', m.suggestion_count,
    'trend', m.trend,
    'distance', dist
  );
$$;

-- 7) admin_update_mosque: vitrin görselini (coverPhoto) düzenleme desteği.
--    Boş string gönderilirse kapak temizlenir (otomatik/rastgele moda döner).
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
    cover_photo = case
      when p_patch ? 'coverPhoto'
      then nullif(p_patch->>'coverPhoto', '')
      else m.cover_photo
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
