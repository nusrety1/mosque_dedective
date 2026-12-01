-- Mescid Dedektifi - yeni olanak (amenity) türleri + mescid eklerken olanak seçimi
-- mosque_amenity enum'una yeni değerler ekler ve submit_mosque RPC'sini
-- p_amenities parametresiyle günceller.
-- Supabase SQL Editor'de tek seferde çalıştırılabilir (idempotent).

set search_path = public, extensions;

-- 1) Yeni olanak türleri
alter type mosque_amenity add value if not exists 'headscarf';    -- başörtü
alter type mosque_amenity add value if not exists 'skirt';        -- etek
alter type mosque_amenity add value if not exists 'quran';        -- Kur'an-ı Kerim
alter type mosque_amenity add value if not exists 'ventilation';  -- havalandırma
alter type mosque_amenity add value if not exists 'hot_water';    -- sıcak su

-- 2) submit_mosque: p_amenities parametresi eklendiği için eski imzayı kaldırıp yeniden oluştur.
drop function if exists submit_mosque(
  text, text, text, text, text, text, text, text, double precision, double precision
);

create or replace function submit_mosque(
  p_name text,
  p_place_type text,
  p_venue_type text,
  p_city text,
  p_district text,
  p_street text,
  p_description text,
  p_directions text,
  p_lat double precision,
  p_lng double precision,
  p_amenities text[] default '{}'
)
returns jsonb
language plpgsql
security invoker
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_slug text;
begin
  if v_uid is null then
    raise exception 'Mescid eklemek için oturum açmalısınız.' using errcode = 'P0001';
  end if;

  v_slug := lower(regexp_replace(
    translate(p_name, 'çğıöşüÇĞİÖŞÜ', 'cgiosuCGIOSU'),
    '[^a-zA-Z0-9]+', '-', 'g'
  ));
  v_slug := trim(both '-' from v_slug) || '-' || substr(md5(random()::text), 1, 6);

  insert into mosques (
    slug, name, place_type, venue_type, location, street, district, city,
    description, directions, amenities, created_by, verified
  )
  values (
    v_slug,
    p_name,
    p_place_type::place_type,
    p_venue_type::venue_type,
    ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography,
    p_street,
    p_district,
    coalesce(p_city, ''),
    coalesce(p_description, ''),
    coalesce(p_directions, ''),
    coalesce(p_amenities, '{}')::mosque_amenity[],
    v_uid,
    false
  )
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'name', p_name, 'slug', v_slug);
end;
$$;
