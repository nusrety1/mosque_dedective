-- Mescid Dedektifi - "yol tarifi / nasıl bulunur" alanı
-- mosques tablosuna 'directions' kolonu ekler ve ilgili RPC'leri günceller.
-- Supabase SQL Editor'de tek seferde çalıştırılabilir (idempotent).

set search_path = public, extensions;

alter table mosques add column if not exists directions text not null default '';

-- mosque_shape: directions alanını da döndür.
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

-- submit_mosque: directions parametresi eklendiği için eski imzayı kaldırıp yeniden oluştur.
drop function if exists submit_mosque(
  text, text, text, text, text, text, text, double precision, double precision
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
  p_lng double precision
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
    description, directions, created_by, verified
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
    v_uid,
    false
  )
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'name', p_name, 'slug', v_slug);
end;
$$;
