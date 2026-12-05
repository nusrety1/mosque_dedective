-- Mescid Dedektifi - Mekânların bağlı oldukları il müftülüğü (ortak sorumlu kuruluş modeli)
--
-- Amaç: 0016'da kurulan ortak "sorumlu kuruluş" modelini, mekânların bağlı olduğu
--       il müftülüğü bilgisiyle zenginleştirmek.
--
-- Değişiklikler:
--   * mosques.mufti_city: mekânın bağlı olduğu il müftülüğü. Boşsa şehre
--     (mosques.city) göre otomatik eşleşir. Panelden "Müftülük (İl)" ile ayarlanır.
--   * mosque_shape: 'muftiCity' alanını döndürür.
--   * admin_update_mosque: p_patch içindeki 'muftiCity' alanını işler.
--   * outreach_candidates: il bazlı (scope='city') adres eşleşmesi artık
--     mufti_city > city sırasına göre yapılır.
--
-- Not: 0016'daki ortak modelde bir mekânın sorumlu kuruluşu önce mekâna özel
--      (scope='venue') kayıttan, yoksa il bazlı (scope='city') paylaşılan kayıttan
--      çözülür. Bu yüzden örn. AVM içi bir mescit yalnızca kendi AVM'sine özel
--      adresle (org_type='mall') eşleşir; müftülüğe ihtiyaç duymaz.

set search_path = public, extensions;

alter table mosques add column if not exists mufti_city text;

comment on column mosques.mufti_city is
  'Mekânın bağlı olduğu il müftülüğü (il adı). Boşsa city alanına göre otomatik eşleşir.';

-- mosque_shape: muftiCity alanı eklendi.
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
    'muftiCity', m.mufti_city,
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

-- admin_update_mosque: muftiCity alanını kabul edecek şekilde güncellendi.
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
    mufti_city = case
      when p_patch ? 'muftiCity' then nullif(btrim(p_patch->>'muftiCity'), '')
      else m.mufti_city
    end,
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

-- Aday sorgusu: il bazlı (scope='city') adres eşleşmesi mufti_city > city sırasına göre.
create or replace function outreach_candidates(
  p_min_rating numeric default 3.5,
  p_since timestamptz default now() - interval '7 days',
  p_min_reviews integer default 1
)
returns setof jsonb
language sql
stable
security definer
set search_path = public, extensions
as $$
  with weekly as (
    select
      r.mosque_id,
      count(*) as review_count,
      round(avg(r.overall), 2) as avg_overall,
      round(avg(r.cleanliness), 2) as avg_cleanliness,
      round(avg(r.accessibility), 2) as avg_accessibility
    from reviews r
    where r.status = 'published'
      and r.created_at >= coalesce(p_since, now() - interval '7 days')
    group by r.mosque_id
  ),
  comments as (
    select
      rr.mosque_id,
      jsonb_agg(
        jsonb_build_object(
          'comment', rr.comment,
          'overall', rr.overall,
          'createdAt', rr.created_at
        )
        order by rr.overall asc, rr.created_at desc
      ) as items
    from reviews rr
    where rr.status = 'published'
      and rr.created_at >= coalesce(p_since, now() - interval '7 days')
      and btrim(rr.comment) <> ''
    group by rr.mosque_id
  )
  select jsonb_build_object(
    'mosque', mosque_shape(m, null::double precision),
    'weekly', jsonb_build_object(
      'reviewCount', w.review_count,
      'avgOverall', w.avg_overall,
      'avgCleanliness', w.avg_cleanliness,
      'avgAccessibility', w.avg_accessibility,
      'comments', coalesce(c.items, '[]'::jsonb)
    ),
    'contact', (
      select jsonb_build_object(
        'id', oc.id,
        'scope', oc.scope,
        'orgType', oc.org_type,
        'email', oc.email,
        'label', oc.label,
        'city', oc.city,
        'verified', oc.verified
      )
      from outreach_contacts oc
      where oc.active
        and (
          -- Öncelik: mekâna özel sorumlu kuruluş adresi
          (oc.scope = 'venue' and oc.mosque_id = m.id)
          -- Yoksa: il bazlı paylaşılan adres (mekânın bağlı olduğu müftülük iline göre)
          or (
            oc.scope = 'city'
            and lower(oc.city) = lower(coalesce(nullif(m.mufti_city, ''), m.city))
          )
        )
      order by case when oc.scope = 'venue' then 0 else 1 end
      limit 1
    )
  )
  from mosques m
  join weekly w on w.mosque_id = m.id
  left join comments c on c.mosque_id = m.id
  where is_outreach_admin()
    and m.overall > 0
    and m.overall < p_min_rating
    and w.review_count >= greatest(coalesce(p_min_reviews, 1), 1)
  order by m.overall asc, w.review_count desc, m.name asc;
$$;
