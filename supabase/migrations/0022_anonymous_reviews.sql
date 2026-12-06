-- Mescid Dedektifi - Anonim mescid değerlendirmesi
-- Amaç: Hiç kayıt olmamış (giriş yapmamış) kullanıcılar da mescid/cami
--       değerlendirmesi (puan + yorum) yapabilir. Bu yorumlar tamamen anonimdir:
--       reviews.author_id NULL olur ve herkese "Anonim" olarak gösterilir.
--
-- Kapsam:
--   * Yalnızca DEĞERLENDİRME (reviews) anonimleşir.
--   * Öneri (suggestions) ve "yeni mescid ekle" akışları oturum gerektirmeye devam eder.
--   * Fotoğraf yükleme yalnızca oturum açan kullanıcıya açıktır (Storage politikası korunur);
--     anonim yorumlar puan + metin olarak gönderilir.
--
-- ÖN KOŞUL: 0020_name_privacy.sql (mask_name, can_see_author) çalıştırılmış olmalı.
-- Tekrar çalıştırmaya dayanıklıdır.

set search_path = public, extensions;

-- 1) Anonim kayıtlar için author_id serbest bırakılır (mevcut kayıtlar etkilenmez).
alter table reviews alter column author_id drop not null;

-- 2) İzinler ve RLS: anon rolü yalnızca author_id NULL olan yorum ekleyebilir.
grant insert on reviews to anon;

drop policy if exists reviews_insert_anon on reviews;
create policy reviews_insert_anon on reviews
  for insert to anon with check (author_id is null);

-- 3) Yazma işlemi: oturum yoksa anonim (author_id NULL) yorum olarak kaydedilir.
drop function if exists submit_review(uuid, numeric, numeric, numeric, text, text[], boolean);

create or replace function submit_review(
  p_mosque_id uuid,
  p_overall numeric,
  p_cleanliness numeric,
  p_accessibility numeric,
  p_comment text,
  p_photos text[] default '{}',
  p_show_name boolean default false
)
returns jsonb
language plpgsql
security invoker
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_overall numeric(3, 2);
begin
  -- Genel puan = temizlik ve ulaşım puanlarının ortalaması.
  v_overall := round((coalesce(p_cleanliness, 0) + coalesce(p_accessibility, 0)) / 2.0, 2);

  -- v_uid NULL ise (kayıt olmamış kullanıcı) yorum anonimdir.
  insert into reviews (mosque_id, author_id, overall, cleanliness, accessibility, comment, photos, show_name)
  values (
    p_mosque_id, v_uid, v_overall, p_cleanliness, p_accessibility,
    coalesce(p_comment, ''), coalesce(p_photos, '{}'),
    case when v_uid is null then false else coalesce(p_show_name, false) end
  )
  returning id into v_id;

  return (
    select jsonb_build_object(
      'id', r.id,
      'mosqueId', r.mosque_id,
      'authorId', r.author_id,
      'authorName', case
                      when r.author_id is null then 'Anonim'
                      when can_see_author(r.show_name, r.author_id) then coalesce(pr.name, 'Misafir')
                      else mask_name(pr.name) end,
      'authorRole', case
                      when r.author_id is null then 'member'
                      when can_see_author(r.show_name, r.author_id) then coalesce(pr.role::text, 'member')
                      else 'member' end,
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

-- 4) Okuma işlemleri: anonim (author_id NULL) kayıtlar "Anonim" gösterilir.

create or replace function get_mosque_reviews(p_mosque_id uuid)
returns setof jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'id', r.id,
    'mosqueId', r.mosque_id,
    'authorId', r.author_id,
    'authorName', case
                    when r.author_id is null then 'Anonim'
                    when can_see_author(r.show_name, r.author_id) then coalesce(pr.name, 'Misafir')
                    else mask_name(pr.name) end,
    'authorRole', case
                    when r.author_id is null then 'member'
                    when can_see_author(r.show_name, r.author_id) then coalesce(pr.role::text, 'member')
                    else 'member' end,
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

create or replace function get_latest_reviews(p_limit integer default 6)
returns setof jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'id', r.id,
    'mosqueId', r.mosque_id,
    'authorId', r.author_id,
    'authorName', case
                    when r.author_id is null then 'Anonim'
                    when can_see_author(r.show_name, r.author_id) then coalesce(pr.name, 'Misafir')
                    else mask_name(pr.name) end,
    'authorRole', case
                    when r.author_id is null then 'member'
                    when can_see_author(r.show_name, r.author_id) then coalesce(pr.role::text, 'member')
                    else 'member' end,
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

-- Yönetim listesi (moderasyon): anonim kayıtlar "Anonim" gösterilir.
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
    'authorName', case
                    when r.author_id is null then 'Anonim'
                    else coalesce(pr.name, 'Misafir') end,
    'authorRole', case
                    when r.author_id is null then 'member'
                    else coalesce(pr.role, 'member') end,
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
