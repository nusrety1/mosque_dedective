-- Mescid Dedektifi - Liste sayfalaması (pagination) desteği
-- search_mosques / admin_list_mosques fonksiyonlarına offset ekler ve
-- filtrelere uyan toplam kayıt sayısını döndüren sayaç fonksiyonlarını tanımlar.
--
-- ÖN KOŞUL: 0001..0011 migration'ları çalıştırılmış olmalı.
-- Supabase SQL Editor'de tek seferde çalıştırılabilir (idempotent).

set search_path = public, extensions;

-- 1) search_mosques: p_offset parametresi eklenir.
--    İmza değiştiği için eski fonksiyon önce düşürülür (aksi halde aşırı yükleme olur).
drop function if exists search_mosques(
  double precision, double precision, text, text, text, numeric, text, integer
);

create or replace function search_mosques(
  p_lat double precision,
  p_lng double precision,
  p_query text default null,
  p_venue text default null,
  p_place text default null,
  p_max_rating numeric default null,
  p_sort text default 'distance_asc',
  p_limit integer default null,
  p_offset integer default 0
)
returns setof jsonb
language sql
stable
as $$
  with origin as (
    select ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography as g
  )
  select mosque_shape(m, ST_Distance(m.location, origin.g))
  from mosques m, origin
  where (p_venue is null or m.venue_type::text = p_venue)
    and (p_place is null or m.place_type::text = p_place)
    and (p_max_rating is null or m.overall <= p_max_rating)
    and (
      p_query is null or p_query = ''
      or m.name ilike '%' || p_query || '%'
      or m.district ilike '%' || p_query || '%'
      or m.street ilike '%' || p_query || '%'
    )
  order by
    (case when p_sort = 'distance_asc' then ST_Distance(m.location, origin.g) end) asc nulls last,
    (case when p_sort = 'rating_desc' then m.overall end) desc nulls last,
    (case when p_sort = 'rating_asc' then m.overall end) asc nulls last,
    (case when p_sort = 'reviews_desc' then m.review_count end) desc nulls last,
    (case when p_sort = 'name_asc' then m.name end) asc nulls last,
    m.name asc
  limit p_limit
  offset greatest(coalesce(p_offset, 0), 0);
$$;

-- 2) Filtreye uyan toplam kayıt sayısı (search_mosques ile aynı filtreler).
create or replace function count_mosques(
  p_query text default null,
  p_venue text default null,
  p_place text default null,
  p_max_rating numeric default null
)
returns integer
language sql
stable
as $$
  select count(*)::integer
  from mosques m
  where (p_venue is null or m.venue_type::text = p_venue)
    and (p_place is null or m.place_type::text = p_place)
    and (p_max_rating is null or m.overall <= p_max_rating)
    and (
      p_query is null or p_query = ''
      or m.name ilike '%' || p_query || '%'
      or m.district ilike '%' || p_query || '%'
      or m.street ilike '%' || p_query || '%'
    );
$$;

-- 3) admin_list_mosques: p_limit / p_offset eklenir (eski imza düşürülür).
drop function if exists admin_list_mosques(text);

create or replace function admin_list_mosques(
  p_query text default null,
  p_limit integer default null,
  p_offset integer default 0
)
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
  order by m.created_at desc
  limit p_limit
  offset greatest(coalesce(p_offset, 0), 0);
$$;

-- 4) Admin mescid listesi için toplam kayıt sayısı.
create or replace function admin_count_mosques(p_query text default null)
returns integer
language sql
stable
security definer
set search_path = public, extensions
as $$
  select count(*)::integer
  from mosques m
  where is_admin()
    and (
      p_query is null or p_query = ''
      or m.name ilike '%' || p_query || '%'
      or m.district ilike '%' || p_query || '%'
      or m.city ilike '%' || p_query || '%'
    );
$$;
