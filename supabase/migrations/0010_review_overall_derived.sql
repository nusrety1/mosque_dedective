-- Genel puan artık kullanıcıdan istenmez.
-- Yorumun genel puanı, alt kriterlerin (temizlik + ulaşım) ortalamasıdır.
-- Bu migration sunucu tarafını bu kurala göre günceller ve mevcut veriyi düzeltir.

set search_path = public, extensions;

-- 1) Mevcut yorumların genel puanını alt kriterlerin ortalamasına göre düzelt.
update reviews
set overall = round((cleanliness + accessibility) / 2.0, 2)
where overall <> round((cleanliness + accessibility) / 2.0, 2);

-- 2) Yorumu olan mescidlerin özet puanlarını yeniden hesapla.
update mosques m
set
  overall = coalesce(s.avg_overall, 0),
  cleanliness = coalesce(s.avg_cleanliness, 0),
  accessibility = coalesce(s.avg_accessibility, 0),
  review_count = coalesce(s.review_count, 0)
from (
  select
    mosque_id,
    round(avg(overall), 2) as avg_overall,
    round(avg(cleanliness), 2) as avg_cleanliness,
    round(avg(accessibility), 2) as avg_accessibility,
    count(*) as review_count
  from reviews
  where status = 'published'
  group by mosque_id
) s
where m.id = s.mosque_id;

-- 3) Yayınlanmış yorumu olmayan mescidlerin özetini sıfırla.
update mosques m
set overall = 0, cleanliness = 0, accessibility = 0, review_count = 0
where not exists (
  select 1 from reviews r where r.mosque_id = m.id and r.status = 'published'
);

-- 4) submit_review: genel puanı sunucu tarafında alt kriterlerden hesapla.
--    p_overall parametresi geriye dönük uyumluluk için korunur, ancak yok sayılır.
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
  v_overall numeric(3, 2);
begin
  if v_uid is null then
    raise exception 'Yorum göndermek için oturum açmalısınız.' using errcode = 'P0001';
  end if;

  -- Genel puan = temizlik ve ulaşım puanlarının ortalaması.
  v_overall := round((coalesce(p_cleanliness, 0) + coalesce(p_accessibility, 0)) / 2.0, 2);

  insert into reviews (mosque_id, author_id, overall, cleanliness, accessibility, comment, photos)
  values (p_mosque_id, v_uid, v_overall, p_cleanliness, p_accessibility, coalesce(p_comment, ''), coalesce(p_photos, '{}'))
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
