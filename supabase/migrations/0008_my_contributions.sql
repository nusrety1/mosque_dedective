-- Mescid Dedektifi - Profil katkıları
-- Kullanıcının KENDİ yorumları ve önerileri (profil sayfası için).
-- Uydurma veri üretmez; yalnızca oturum açan kullanıcının gerçek kayıtlarını döner.
--
-- ÖN KOŞUL: 0003_api.sql çalıştırılmış olmalı (reviews, suggestions, mosque_shape vb.).
-- Supabase SQL Editor'de tek seferde çalıştırılabilir. Tekrar çalıştırmaya dayanıklıdır.

set search_path = public, extensions;

create or replace function get_my_reviews()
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
  where r.author_id = auth.uid()
  order by r.created_at desc;
$$;

create or replace function get_my_suggestions()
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
  where s.author_id = auth.uid()
  order by s.created_at desc;
$$;
