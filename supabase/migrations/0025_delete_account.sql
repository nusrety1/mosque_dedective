-- Mescid Dedektifi - Kullanıcının kendi hesabını silmesi
-- Amaç: /delete-account sayfasından çağrılır. auth.users kaydını siler; profil,
--       yorumlar ve öneriler "on delete cascade" ile birlikte silinir. Eklenen
--       mescidler kalır, yalnızca kullanıcıyla bağı kopar (created_by = null).
--
-- GÜVENLİK: Şifre doğrulaması yalnızca istemciye bırakılmaz. Oturumun son 10 dakika
--      içinde ŞİFREYLE açılmış olması JWT'deki "amr" bilgisinden kontrol edilir;
--      token yenilemek bu zamanı değiştirmez.
--
-- NOT: Depolamadaki yorum fotoğrafları SQL ile silinemez (storage.protect_delete);
--      istemci bu fonksiyondan ÖNCE Storage API ile siler. Fotoğraflar boşuna
--      silinmesin diye istemci önce p_check_only = true ile ön kontrol yapar.
--      Bu yüzden bu dosya, arayüz yayınlanmadan ÖNCE çalıştırılmalıdır.
--
-- 0023 (cover_photo) uygulanmış olsa da olmasa da çalışır. Tekrar çalıştırılabilir.

set search_path = public, extensions;

-- Haftalık e-posta arşivindeki (outreach_emails.body) bir satır bu yorumu mu alıntılıyor?
-- Satır biçimi weekly-outreach fonksiyonundan gelir:      - "yorum" (2,5/5)
-- Uzun yorumlar orada "…" ile kısaltılır; boşluk farkları karşılaştırmada yok sayılır.
create or replace function outreach_line_quotes(p_line text, p_comment text)
returns boolean
language plpgsql
immutable
set search_path = public, extensions
as $$
declare
  c_space constant text := '[\s\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+';
  v_quote text := substring(p_line from '^     - "(.*)" \([^()]*/5\)$');
  v_comment text := regexp_replace(coalesce(p_comment, ''), c_space, '', 'g');
begin
  if v_quote is null or v_comment = '' then
    return false;
  end if;
  v_quote := regexp_replace(v_quote, c_space, '', 'g');
  if v_quote = v_comment then
    return true;
  end if;
  -- Kısaltma bir emojiyi bölmüşse sonda U+FFFD kalabilir.
  return v_quote ~ '…$'
    and length(v_quote) > 20
    and starts_with(v_comment, regexp_replace(v_quote, '\ufffd?…$', ''));
end;
$$;

revoke execute on function outreach_line_quotes(text, text) from public, anon, authenticated;

-- Parametresiz ilk sürüm çalıştırıldıysa kaldır (şifre kontrolü içermiyordu).
drop function if exists delete_my_account();

create or replace function delete_my_account(p_check_only boolean default false)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_covers uuid[] := '{}';
  v_mosque uuid;
  v_has_cover boolean;
  v_amr jsonb := auth.jwt() -> 'amr';
  v_password_at double precision;
begin
  if v_uid is null then
    raise exception 'Hesabını silmek için giriş yapmalısın.' using errcode = 'P0001';
  end if;

  if jsonb_typeof(v_amr) = 'array' then
    select max((item ->> 'timestamp')::double precision) into v_password_at
    from jsonb_array_elements(v_amr) as item
    where item ->> 'method' = 'password';
  end if;

  if v_password_at is null or to_timestamp(v_password_at) < now() - interval '10 minutes' then
    raise exception 'Hesabını silmek için şifreni yeniden doğrulamalısın.' using errcode = 'P0001';
  end if;

  if p_check_only then
    return;
  end if;

  -- Gönderilmiş haftalık e-postaların arşivinde bu kullanıcının yorum alıntılarını temizle.
  if to_regclass('public.outreach_emails') is not null then
    update outreach_emails e
    set body = (
      select string_agg(
        case when exists (
          select 1 from reviews r
          where r.author_id = v_uid
            and r.mosque_id = any (e.mosque_ids)
            and outreach_line_quotes(l.line, r.comment)
        ) then '     - [Hesabı silinen kullanıcının yorumu kaldırıldı]' else l.line end,
        E'\n' order by l.ord
      )
      from unnest(string_to_array(e.body, E'\n')) with ordinality as l(line, ord)
    )
    where e.body <> ''
      and exists (
        select 1 from reviews r
        where r.author_id = v_uid and r.mosque_id = any (e.mosque_ids) and r.comment <> ''
      );
  end if;

  select exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'mosques' and column_name = 'cover_photo'
  ) into v_has_cover;

  -- Kullanıcının fotoğrafını kapak olarak kullanan mescidlerin kapağını kaldır.
  if v_has_cover then
    execute $q$
      with cleared as (
        update mosques set cover_photo = null
        where cover_photo like '%/review-photos/' || $1::text || '/%'
        returning id
      )
      select coalesce(array_agg(id), '{}') from cleared
    $q$ into v_covers using v_uid;
  end if;

  delete from auth.users where id = v_uid;

  -- Kapağı kalkan mescidlere, kalan yorum fotoğraflarından yeni kapak ata.
  foreach v_mosque in array v_covers loop
    perform assign_random_cover(v_mosque);
  end loop;
end;
$$;

revoke execute on function delete_my_account(boolean) from public, anon;
grant execute on function delete_my_account(boolean) to authenticated;
