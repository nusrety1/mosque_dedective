-- Mescid Dedektifi - okuma/yazma RPC fonksiyonları
-- Frontend bu fonksiyonları supabase.rpc('...') ile çağırır;
-- böylece karmaşık sorgular ve agregasyon sunucu tarafında kalır.

set search_path = public, extensions;

-- Bir mescidi frontend'in beklediği JSON biçimine çevirir.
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

-- Konuma göre arama + filtreleme + sıralama.
create or replace function search_mosques(
  p_lat double precision,
  p_lng double precision,
  p_query text default null,
  p_venue text default null,
  p_place text default null,
  p_max_rating numeric default null,
  p_sort text default 'distance_asc',
  p_limit integer default null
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
  limit p_limit;
$$;

create or replace function get_mosque_by_slug(
  p_slug text,
  p_lat double precision,
  p_lng double precision
)
returns setof jsonb
language sql
stable
as $$
  select mosque_shape(
    m,
    ST_Distance(m.location, ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography)
  )
  from mosques m
  where m.slug = p_slug
  limit 1;
$$;

create or replace function get_mosque_reviews(p_mosque_id uuid)
returns setof jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'id', r.id,
    'mosqueId', r.mosque_id,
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
  where r.mosque_id = p_mosque_id
    and (r.status = 'published' or r.author_id = auth.uid())
  order by r.created_at desc;
$$;

create or replace function get_mosque_suggestions(p_mosque_id uuid)
returns setof jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'id', s.id,
    'mosqueId', s.mosque_id,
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
  where s.mosque_id = p_mosque_id
  order by s.created_at desc;
$$;

create or replace function get_latest_reviews(p_limit integer default 6)
returns setof jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'id', r.id,
    'mosqueId', r.mosque_id,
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
  where r.status = 'published'
  order by r.created_at desc
  limit p_limit;
$$;

-- Sıralama tabloları. Puan tabanlı listeler en az bir yorum almış mescidleri içerir.
create or replace function get_leaderboards()
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'worst', coalesce((
      select jsonb_agg(mosque_shape(m, null::double precision) order by m.overall asc, m.name asc)
      from (select * from mosques where review_count > 0 order by overall asc, name asc limit 10) m
    ), '[]'::jsonb),
    'cleanest', coalesce((
      select jsonb_agg(mosque_shape(m, null::double precision) order by m.overall desc, m.name asc)
      from (select * from mosques where review_count > 0 order by overall desc, name asc limit 10) m
    ), '[]'::jsonb),
    'mostReviewed', coalesce((
      select jsonb_agg(mosque_shape(m, null::double precision) order by m.review_count desc, m.name asc)
      from (select * from mosques where review_count > 0 order by review_count desc, name asc limit 10) m
    ), '[]'::jsonb),
    'mostSuggestions', coalesce((
      select jsonb_agg(mosque_shape(m, null::double precision) order by m.suggestion_count desc, m.name asc)
      from (select * from mosques where suggestion_count > 0 order by suggestion_count desc, name asc limit 10) m
    ), '[]'::jsonb)
  );
$$;

create or replace function get_totals()
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'mosques', (select count(*) from mosques),
    'reviews', (select count(*) from reviews where status = 'published'),
    'suggestions', (select count(*) from suggestions),
    'openSuggestions', (select count(*) from suggestions where status = 'open')
  );
$$;

-- --- Yazma işlemleri ---

create or replace function submit_review(
  p_mosque_id uuid,
  p_overall numeric,
  p_cleanliness numeric,
  p_accessibility numeric,
  p_comment text,
  p_photos text[] default '{}'
)
returns jsonb
language plpgsql
security invoker
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Yorum göndermek için oturum açmalısınız.' using errcode = 'P0001';
  end if;

  insert into reviews (mosque_id, author_id, overall, cleanliness, accessibility, comment, photos)
  values (p_mosque_id, v_uid, p_overall, p_cleanliness, p_accessibility, coalesce(p_comment, ''), coalesce(p_photos, '{}'))
  returning id into v_id;

  return (
    select jsonb_build_object(
      'id', r.id,
      'mosqueId', r.mosque_id,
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
    where r.id = v_id
  );
end;
$$;

create or replace function submit_suggestion(
  p_mosque_id uuid,
  p_type text,
  p_title text,
  p_body text
)
returns jsonb
language plpgsql
security invoker
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Öneri göndermek için oturum açmalısınız.' using errcode = 'P0001';
  end if;

  insert into suggestions (mosque_id, author_id, type, title, body)
  values (p_mosque_id, v_uid, p_type::suggestion_type, coalesce(p_title, ''), coalesce(p_body, ''))
  returning id into v_id;

  return (
    select jsonb_build_object(
      'id', s.id,
      'mosqueId', s.mosque_id,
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
    where s.id = v_id
  );
end;
$$;

create or replace function submit_mosque(
  p_name text,
  p_place_type text,
  p_venue_type text,
  p_city text,
  p_district text,
  p_street text,
  p_description text,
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
    slug, name, place_type, venue_type, location, street, district, city, description, created_by, verified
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
    v_uid,
    false
  )
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'name', p_name, 'slug', v_slug);
end;
$$;
