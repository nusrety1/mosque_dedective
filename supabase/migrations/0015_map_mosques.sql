-- Mescid Dedektifi - Harita için görünür alan (bbox) + ızgara kümeleme RPC'si
--
-- Sorun: search_mosques tüm ülkeyi mesafeye göre sıralayıp döndürdüğü için
-- PostgREST'in max-rows = 1000 limitine takılıyordu; harita yalnızca en yakın
-- 1000 kaydı (İstanbul'u) gösteriyordu.
--
-- Çözüm: Harita yalnızca ekranda görünen dikdörtgen alandaki (bbox) kayıtları
-- çeker. Kayıtlar yakınlaştırma seviyesine göre bir ızgaraya oturtulur (snap):
--   * hücrede tek mescid varsa  -> { type: 'mosque', mosque: {...} }
--   * hücrede birden fazla varsa -> { type: 'cluster', lat, lng, count }
-- Böylece ülke ölçeğinde bile en fazla birkaç yüz satır döner ve 1000 satır
-- limiti sorun olmaz.
--
-- ÖN KOŞUL: 0001..0014 migration'ları çalıştırılmış olmalı.
-- Supabase SQL Editor'de tek seferde çalıştırılabilir (idempotent).

set search_path = public, extensions;

create or replace function map_mosques(
  p_min_lat double precision,
  p_min_lng double precision,
  p_max_lat double precision,
  p_max_lng double precision,
  p_lat double precision,
  p_lng double precision,
  p_zoom integer,
  p_query text default null,
  p_venue text default null,
  p_place text default null,
  p_max_rating numeric default null
)
returns setof jsonb
language sql
stable
as $$
  with params as (
    select
      ST_MakeEnvelope(p_min_lng, p_min_lat, p_max_lng, p_max_lat, 4326)::geography as env,
      ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography as origin,
      -- Web mercator'da ~64px'lik küme hücresi: 360 / 2^(zoom + 2) derece.
      (360.0 / power(2, greatest(least(coalesce(p_zoom, 12), 19), 1) + 2))::double precision as cell
  ),
  filtered as (
    select
      m.id,
      m.location,
      -- Küresel, sabit ızgara hücresi (kaydırma sırasında kümeler zıplamaz).
      floor(ST_X(m.location::geometry) / p.cell) as gx,
      floor(ST_Y(m.location::geometry) / p.cell) as gy
    from mosques m, params p
    where m.location && p.env
      and (p_venue is null or m.venue_type::text = p_venue)
      and (p_place is null or m.place_type::text = p_place)
      and (p_max_rating is null or m.overall <= p_max_rating)
      and (
        p_query is null or p_query = ''
        or m.name ilike '%' || p_query || '%'
        or m.district ilike '%' || p_query || '%'
        or m.street ilike '%' || p_query || '%'
      )
  ),
  grouped as (
    select
      gx,
      gy,
      count(*) as cnt,
      (array_agg(id))[1] as single_id,
      avg(ST_Y(location::geometry)) as lat,
      avg(ST_X(location::geometry)) as lng
    from filtered
    group by gx, gy
  )
  select jsonb_build_object(
    'type', 'cluster',
    'lat', g.lat,
    'lng', g.lng,
    'count', g.cnt
  )
  from grouped g
  where g.cnt > 1

  union all

  select jsonb_build_object(
    'type', 'mosque',
    'mosque', mosque_shape(m, ST_Distance(m.location, p.origin))
  )
  from grouped g
  cross join params p
  join mosques m on m.id = g.single_id
  where g.cnt = 1

  limit 1000;
$$;

grant execute on function map_mosques(
  double precision, double precision, double precision, double precision,
  double precision, double precision, integer, text, text, text, numeric
) to anon, authenticated;
