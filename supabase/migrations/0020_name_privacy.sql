-- Mescid Dedektifi - Yorum/öneri sahibi isim gizliliği
-- Kullanıcılar yorum/öneri girerken isimlerinin görünüp görünmeyeceğini seçebilir.
-- Varsayılan: GİZLİ (kısmen maskeli, ör. "N**** Y****").
-- İsmi gerçek haliyle yalnızca: kaydın sahibi, admin ve "ismim görünsün" seçen kullanıcı görür.
--
-- ÖN KOŞUL: 0009_admin.sql (is_admin) ve 0010_review_overall_derived.sql çalıştırılmış olmalı.
-- Tekrar çalıştırmaya dayanıklıdır.

set search_path = public, extensions;

-- 1) Kolon ekle. MEVCUT kayıtlar görünür kalır (show_name = true); yeni kayıtlar maskeli (false).
--    Yalnızca kolon ilk kez eklenirken backfill yapılır (tekrar çalıştırmada veriyi bozmaz).
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'reviews' and column_name = 'show_name'
  ) then
    alter table reviews add column show_name boolean not null default false;
    update reviews set show_name = true;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'suggestions' and column_name = 'show_name'
  ) then
    alter table suggestions add column show_name boolean not null default false;
    update suggestions set show_name = true;
  end if;
end $$;

-- 2) Yardımcı fonksiyonlar -------------------------------------------------

-- "Nusret Yıldız" -> "N**** Y****" ; boş isim -> "Anonim"
create or replace function mask_name(p_name text)
returns text
language sql
immutable
set search_path = public, extensions
as $$
  select coalesce(
    string_agg(left(w, 1) || '****', ' ' order by ord),
    'Anonim'
  )
  from unnest(regexp_split_to_array(btrim(coalesce(p_name, '')), '\s+')) with ordinality as t(w, ord)
  where w <> '';
$$;

-- İsim gerçek haliyle görülebilir mi?
--   kayıt sahibi "ismim görünsün" seçtiyse veya isteyen kişi admin ise -> görünür.
--   Aksi halde herkes (kaydın sahibi dahil) maskeli görür.
create or replace function can_see_author(p_show_name boolean, p_author_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = public, extensions
as $$
  select coalesce(p_show_name, false) or is_admin();
$$;

-- 3) Yazma işlemleri -------------------------------------------------------

-- İmza değiştiği için eski sürümü düşür (overload birikmesini önler).
drop function if exists submit_review(uuid, numeric, numeric, numeric, text, text[]);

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
  if v_uid is null then
    raise exception 'Yorum göndermek için oturum açmalısınız.' using errcode = 'P0001';
  end if;

  -- Genel puan = temizlik ve ulaşım puanlarının ortalaması.
  v_overall := round((coalesce(p_cleanliness, 0) + coalesce(p_accessibility, 0)) / 2.0, 2);

  insert into reviews (mosque_id, author_id, overall, cleanliness, accessibility, comment, photos, show_name)
  values (
    p_mosque_id, v_uid, v_overall, p_cleanliness, p_accessibility,
    coalesce(p_comment, ''), coalesce(p_photos, '{}'), coalesce(p_show_name, false)
  )
  returning id into v_id;

  return (
    select jsonb_build_object(
      'id', r.id,
      'mosqueId', r.mosque_id,
      'authorId', r.author_id,
      'authorName', case when can_see_author(r.show_name, r.author_id)
                         then coalesce(pr.name, 'Misafir')
                         else mask_name(pr.name) end,
      'authorRole', case when can_see_author(r.show_name, r.author_id)
                         then coalesce(pr.role::text, 'member')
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

drop function if exists submit_suggestion(uuid, text, text, text);

create or replace function submit_suggestion(
  p_mosque_id uuid,
  p_type text,
  p_title text,
  p_body text,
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
begin
  if v_uid is null then
    raise exception 'Öneri göndermek için oturum açmalısınız.' using errcode = 'P0001';
  end if;

  insert into suggestions (mosque_id, author_id, type, title, body, show_name)
  values (
    p_mosque_id, v_uid, p_type::suggestion_type,
    coalesce(p_title, ''), coalesce(p_body, ''), coalesce(p_show_name, false)
  )
  returning id into v_id;

  return (
    select jsonb_build_object(
      'id', s.id,
      'mosqueId', s.mosque_id,
      'authorId', s.author_id,
      'authorName', case when can_see_author(s.show_name, s.author_id)
                         then coalesce(pr.name, 'Misafir')
                         else mask_name(pr.name) end,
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

-- 4) Okuma işlemleri (herkese açık) ---------------------------------------

create or replace function get_mosque_reviews(p_mosque_id uuid)
returns setof jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'id', r.id,
    'mosqueId', r.mosque_id,
    'authorId', r.author_id,
    'authorName', case when can_see_author(r.show_name, r.author_id)
                       then coalesce(pr.name, 'Misafir')
                       else mask_name(pr.name) end,
    'authorRole', case when can_see_author(r.show_name, r.author_id)
                       then coalesce(pr.role::text, 'member')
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
    'authorName', case when can_see_author(r.show_name, r.author_id)
                       then coalesce(pr.name, 'Misafir')
                       else mask_name(pr.name) end,
    'authorRole', case when can_see_author(r.show_name, r.author_id)
                       then coalesce(pr.role::text, 'member')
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

create or replace function get_mosque_suggestions(p_mosque_id uuid)
returns setof jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'id', s.id,
    'mosqueId', s.mosque_id,
    'authorId', s.author_id,
    'authorName', case when can_see_author(s.show_name, s.author_id)
                       then coalesce(pr.name, 'Misafir')
                       else mask_name(pr.name) end,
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
