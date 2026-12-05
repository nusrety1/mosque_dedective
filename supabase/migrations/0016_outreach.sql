-- Mescid Dedektifi - Aksiyon altyapısı: haftalık iletişim (outreach) kampanyaları
--
-- Ortak "sorumlu kuruluş" modeli:
--   Her iletişim adresi bir SORUMLU KURULUŞ'tur ve iki eksende tanımlanır:
--     * scope    : adresin geçerli olduğu kapsam
--                    'venue' -> belirli bir mekâna özel (mosque_id dolu)
--                    'city'  -> il geneli paylaşılan (city dolu)
--     * org_type : kuruluşun türü (bilgilendirme amaçlı etiket)
--                    'mall' | 'mosque' | 'mufti' | 'hospital' | 'university' | 'other'
--
--   Cami, mescid veya AVM içi mescit ayrımı yapılmaksızın her mekân aynı yapı
--   üzerinden bir sorumlu kuruluşa bağlanır. İl müftülüğü de bu kuruluş
--   türlerinden yalnızca biridir (scope='city', org_type='mufti').
--   Eşleşme sırası: önce mekâna özel adres (scope='venue'), yoksa il bazlı
--   paylaşılan adres (scope='city').
--
-- Bu migration yalnızca DDL + seed (idempotent) içerir; e-posta gönderimi ayrı bir
-- Supabase Edge Function ('weekly-outreach') tarafından yapılır. Gönderim kaydı
-- outreach_emails tablosunda tutulur ve mükerrer gönderim bu tablo üzerinden engellenir.
--
-- ÖN KOŞUL: 0001..0015 migration'ları çalıştırılmış olmalı (is_admin() ve mosque_shape()).
-- Supabase SQL Editor'de tek seferde çalıştırılabilir. Tekrar çalıştırmaya dayanıklıdır.

set search_path = public, extensions;

-- --- Enum yardımcısı (tekrar çalıştırmaya dayanıklı, 0001 ile aynı mantık) ---
create or replace function _ensure_enum(p_name text, p_values text[])
returns void
language plpgsql
as $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = p_name
  ) then
    execute format(
      'create type %I as enum (%s)',
      p_name,
      (select string_agg(quote_literal(v), ', ') from unnest(p_values) as v)
    );
  end if;
end;
$$;

select _ensure_enum('outreach_contact_scope', array['venue', 'city']);
select _ensure_enum('outreach_org_type', array['mall', 'mosque', 'mufti', 'hospital', 'university', 'other']);
select _ensure_enum('outreach_email_status', array['queued', 'sent', 'failed', 'skipped']);

drop function _ensure_enum(text, text[]);

/* ------------------------------------------------------------------ */
/* Tablolar                                                            */
/* ------------------------------------------------------------------ */

-- Sorumlu kuruluş iletişim adresleri (ortak model).
--   scope='venue' -> mosque_id dolu : yalnızca o mekâna özel sorumlu kuruluş
--   scope='city'  -> city dolu      : il geneli paylaşılan kuruluş (ör. il müftülüğü)
--   org_type yalnızca kuruluşun ne olduğunu etiketler; eşleşmeyi scope belirler.
create table if not exists outreach_contacts (
  id uuid primary key default gen_random_uuid(),
  scope outreach_contact_scope not null,
  org_type outreach_org_type not null default 'other',
  mosque_id uuid references mosques(id) on delete cascade,
  city text,
  email text not null,
  label text not null default '',
  verified boolean not null default false,
  active boolean not null default true,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint outreach_contacts_target_check check (
    (scope = 'venue' and mosque_id is not null and city is null)
    or (scope = 'city' and city is not null and mosque_id is null)
  )
);

-- Bir mekânın tek bir sorumlu kuruluşu, bir ilin tek bir paylaşılan adresi olur.
create unique index if not exists outreach_contacts_venue_key
  on outreach_contacts (mosque_id) where scope = 'venue' and mosque_id is not null;
create unique index if not exists outreach_contacts_city_key
  on outreach_contacts (lower(city)) where scope = 'city' and city is not null;

create index if not exists outreach_contacts_mosque_idx on outreach_contacts (mosque_id);
create index if not exists outreach_contacts_city_idx on outreach_contacts (lower(city));

-- Gönderilen e-postaların kaydı (mükerrer gönderimi engellemek ve geçmiş tutmak için).
create table if not exists outreach_emails (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid references outreach_contacts(id) on delete set null,
  contact_scope outreach_contact_scope not null,
  contact_org_type outreach_org_type not null default 'other',
  recipient_email text not null,
  recipient_name text not null default '',
  city text,
  subject text not null,
  body text not null,
  mosque_ids uuid[] not null default '{}',
  mosque_count integer not null default 0,
  period_start timestamptz not null,
  period_end timestamptz not null,
  status outreach_email_status not null default 'queued',
  provider text not null default 'resend',
  provider_message_id text,
  error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create index if not exists outreach_emails_recipient_idx
  on outreach_emails (lower(recipient_email), period_end desc);
create index if not exists outreach_emails_status_idx
  on outreach_emails (status, created_at desc);
create index if not exists outreach_emails_created_idx
  on outreach_emails (created_at desc);

-- updated_at takibi
create or replace function outreach_contacts_touch()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists outreach_contacts_touch on outreach_contacts;
create trigger outreach_contacts_touch
before update on outreach_contacts
for each row execute function outreach_contacts_touch();

/* ------------------------------------------------------------------ */
/* RLS ve izinler                                                      */
/* ------------------------------------------------------------------ */

alter table outreach_contacts enable row level security;
alter table outreach_emails enable row level security;

-- İletişim adresleri gizlidir; yalnızca yönetici erişebilir (Edge Function service_role
-- anahtarıyla RLS'i zaten baypas eder).
drop policy if exists outreach_contacts_admin_all on outreach_contacts;
create policy outreach_contacts_admin_all on outreach_contacts
  for all to authenticated using (is_admin()) with check (is_admin());

drop policy if exists outreach_emails_admin_select on outreach_emails;
create policy outreach_emails_admin_select on outreach_emails
  for select to authenticated using (is_admin());

grant select, insert, update, delete on outreach_contacts to authenticated;
grant select on outreach_emails to authenticated;

/* ------------------------------------------------------------------ */
/* Yetki yardımcısı: yönetici VEYA service_role (Edge Function)        */
/* ------------------------------------------------------------------ */

create or replace function is_outreach_admin()
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $$
  select is_admin()
    or coalesce(
         nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
         ''
       ) = 'service_role';
$$;

/* ------------------------------------------------------------------ */
/* Aday sorgusu                                                        */
/* ------------------------------------------------------------------ */

-- Haftalık gönderim için aday mekânlar.
--   * Genel puanı p_min_rating'ten KÜÇÜK olanlar (varsayılan 3,5),
--   * Genel puanı 0'dan BÜYÜK olanlar (hiç puanlanmamış/0 puanlı mekânlar hariç),
--   * p_since'ten bu yana en az p_min_reviews adet yayınlanmış yorumu olanlar.
-- Her satır; mekân özeti, haftalık istatistikler ve (varsa) atanmış sorumlu kuruluşu döner.
-- Sorumlu kuruluş seçimi: önce mekâna özel (scope='venue'), yoksa il bazlı (scope='city').
-- NOT: Bu sürüm m.city kullanır; 0018 migration'ı mosques.mufti_city alanını ekleyip
--      eşleşmeyi mufti_city > city sırasına göre yeniden tanımlar.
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
          -- Yoksa: il bazlı paylaşılan adres
          or (oc.scope = 'city' and lower(oc.city) = lower(m.city))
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

/* ------------------------------------------------------------------ */
/* Yönetim RPC'leri                                                    */
/* ------------------------------------------------------------------ */

-- İletişim adresi listesi (mekâna özel kayıtlarda mekân adı da döner).
create or replace function admin_list_outreach_contacts()
returns setof jsonb
language sql
stable
security definer
set search_path = public, extensions
as $$
  select jsonb_build_object(
    'id', oc.id,
    'scope', oc.scope,
    'orgType', oc.org_type,
    'mosqueId', oc.mosque_id,
    'mosqueName', m.name,
    'city', oc.city,
    'email', oc.email,
    'label', oc.label,
    'verified', oc.verified,
    'active', oc.active,
    'note', oc.note,
    'createdAt', oc.created_at,
    'updatedAt', oc.updated_at
  )
  from outreach_contacts oc
  left join mosques m on m.id = oc.mosque_id
  where is_admin()
  order by oc.scope, oc.org_type, coalesce(m.name, oc.city), oc.email;
$$;

-- Sorumlu kuruluş adresi ekle/güncelle (p_id null ise ekler).
--   scope='venue' -> p_mosque_id zorunlu
--   scope='city'  -> p_city zorunlu
create or replace function admin_upsert_outreach_contact(
  p_scope text,
  p_email text,
  p_id uuid default null,
  p_org_type text default 'other',
  p_mosque_id uuid default null,
  p_city text default null,
  p_label text default '',
  p_verified boolean default false,
  p_active boolean default true,
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_id uuid;
  v_row outreach_contacts;
begin
  if not is_admin() then
    raise exception 'Bu işlem için yönetici yetkisi gerekir.' using errcode = 'P0001';
  end if;

  if p_scope not in ('venue', 'city') then
    raise exception 'Geçersiz kapsam: %', p_scope using errcode = 'P0001';
  end if;

  if btrim(coalesce(p_email, '')) = '' then
    raise exception 'E-posta adresi zorunludur.' using errcode = 'P0001';
  end if;

  if p_scope = 'venue' and p_mosque_id is null then
    raise exception 'Mekâna özel kayıt için bir mekân seçilmelidir.' using errcode = 'P0001';
  end if;

  if p_scope = 'city' and btrim(coalesce(p_city, '')) = '' then
    raise exception 'İl bazlı kayıt için il girilmelidir.' using errcode = 'P0001';
  end if;

  if p_id is null then
    insert into outreach_contacts (scope, org_type, mosque_id, city, email, label, verified, active, note)
    values (
      p_scope::outreach_contact_scope,
      coalesce(nullif(btrim(p_org_type), ''), 'other')::outreach_org_type,
      case when p_scope = 'venue' then p_mosque_id else null end,
      case when p_scope = 'city' then btrim(p_city) else null end,
      lower(btrim(p_email)),
      coalesce(p_label, ''),
      coalesce(p_verified, false),
      coalesce(p_active, true),
      coalesce(p_note, '')
    )
    returning id into v_id;
  else
    update outreach_contacts oc set
      scope = p_scope::outreach_contact_scope,
      org_type = coalesce(nullif(btrim(p_org_type), ''), 'other')::outreach_org_type,
      mosque_id = case when p_scope = 'venue' then p_mosque_id else null end,
      city = case when p_scope = 'city' then btrim(p_city) else null end,
      email = lower(btrim(p_email)),
      label = coalesce(p_label, oc.label),
      verified = coalesce(p_verified, oc.verified),
      active = coalesce(p_active, oc.active),
      note = coalesce(p_note, oc.note)
    where oc.id = p_id;

    if not found then
      raise exception 'İletişim kaydı bulunamadı.' using errcode = 'P0001';
    end if;

    v_id := p_id;
  end if;

  select * into v_row from outreach_contacts where id = v_id;

  return jsonb_build_object(
    'id', v_row.id,
    'scope', v_row.scope,
    'orgType', v_row.org_type,
    'mosqueId', v_row.mosque_id,
    'city', v_row.city,
    'email', v_row.email,
    'label', v_row.label,
    'verified', v_row.verified,
    'active', v_row.active,
    'note', v_row.note
  );
end;
$$;

create or replace function admin_delete_outreach_contact(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not is_admin() then
    raise exception 'Bu işlem için yönetici yetkisi gerekir.' using errcode = 'P0001';
  end if;
  delete from outreach_contacts where id = p_id;
end;
$$;

-- Gönderim geçmişi.
create or replace function outreach_recent_sends(p_limit integer default 50)
returns setof jsonb
language sql
stable
security definer
set search_path = public, extensions
as $$
  select jsonb_build_object(
    'id', e.id,
    'contactScope', e.contact_scope,
    'contactOrgType', e.contact_org_type,
    'recipientEmail', e.recipient_email,
    'recipientName', e.recipient_name,
    'city', e.city,
    'subject', e.subject,
    'mosqueCount', e.mosque_count,
    'periodStart', e.period_start,
    'periodEnd', e.period_end,
    'status', e.status,
    'provider', e.provider,
    'providerMessageId', e.provider_message_id,
    'error', e.error,
    'createdAt', e.created_at,
    'sentAt', e.sent_at
  )
  from outreach_emails e
  where is_admin()
  order by e.created_at desc
  limit greatest(coalesce(p_limit, 50), 1);
$$;

-- Panel özet sayaçları.
create or replace function admin_outreach_stats()
returns jsonb
language sql
stable
security definer
set search_path = public, extensions
as $$
  select case when is_admin() then jsonb_build_object(
    'contacts', (select count(*) from outreach_contacts),
    'activeContacts', (select count(*) from outreach_contacts where active),
    'venueContacts', (select count(*) from outreach_contacts where scope = 'venue'),
    'cityContacts', (select count(*) from outreach_contacts where scope = 'city'),
    'candidates', (select count(*) from outreach_candidates()),
    'sentLast7Days', (
      select count(*) from outreach_emails
      where status = 'sent' and sent_at >= now() - interval '7 days'
    ),
    'failedLast7Days', (
      select count(*) from outreach_emails
      where status = 'failed' and created_at >= now() - interval '7 days'
    )
  ) else '{}'::jsonb end;
$$;

/* ------------------------------------------------------------------ */
/* 81 il müftülüğü seed'i (scope='city', org_type='mufti')             */
/* ------------------------------------------------------------------ */

-- Diyanet il müftülüğü e-posta formatı: <il>@diyanet.gov.tr (ör. giresun@diyanet.gov.tr).
-- Not: bu adresler format varsayımıyla üretilmiştir; verified=false olarak işaretlenir
-- ve panelden resmi kaynakla doğrulanıp güncellenebilir.
insert into outreach_contacts (scope, org_type, city, email, label, verified, note)
select
  'city',
  'mufti',
  v.city,
  v.slug || '@diyanet.gov.tr',
  v.city || ' İl Müftülüğü',
  false,
  'Diyanet e-posta formatı (il@diyanet.gov.tr) varsayımıyla oluşturuldu; resmi kaynakla doğrulanmalı.'
from (values
  ('Adana', 'adana'),
  ('Adıyaman', 'adiyaman'),
  ('Afyonkarahisar', 'afyonkarahisar'),
  ('Ağrı', 'agri'),
  ('Aksaray', 'aksaray'),
  ('Amasya', 'amasya'),
  ('Ankara', 'ankara'),
  ('Antalya', 'antalya'),
  ('Ardahan', 'ardahan'),
  ('Artvin', 'artvin'),
  ('Aydın', 'aydin'),
  ('Balıkesir', 'balikesir'),
  ('Bartın', 'bartin'),
  ('Batman', 'batman'),
  ('Bayburt', 'bayburt'),
  ('Bilecik', 'bilecik'),
  ('Bingöl', 'bingol'),
  ('Bitlis', 'bitlis'),
  ('Bolu', 'bolu'),
  ('Burdur', 'burdur'),
  ('Bursa', 'bursa'),
  ('Çanakkale', 'canakkale'),
  ('Çankırı', 'cankiri'),
  ('Çorum', 'corum'),
  ('Denizli', 'denizli'),
  ('Diyarbakır', 'diyarbakir'),
  ('Düzce', 'duzce'),
  ('Edirne', 'edirne'),
  ('Elazığ', 'elazig'),
  ('Erzincan', 'erzincan'),
  ('Erzurum', 'erzurum'),
  ('Eskişehir', 'eskisehir'),
  ('Gaziantep', 'gaziantep'),
  ('Giresun', 'giresun'),
  ('Gümüşhane', 'gumushane'),
  ('Hakkâri', 'hakkari'),
  ('Hatay', 'hatay'),
  ('Iğdır', 'igdir'),
  ('Isparta', 'isparta'),
  ('İstanbul', 'istanbul'),
  ('İzmir', 'izmir'),
  ('Kahramanmaraş', 'kahramanmaras'),
  ('Karabük', 'karabuk'),
  ('Karaman', 'karaman'),
  ('Kars', 'kars'),
  ('Kastamonu', 'kastamonu'),
  ('Kayseri', 'kayseri'),
  ('Kırıkkale', 'kirikkale'),
  ('Kırklareli', 'kirklareli'),
  ('Kırşehir', 'kirsehir'),
  ('Kilis', 'kilis'),
  ('Kocaeli', 'kocaeli'),
  ('Konya', 'konya'),
  ('Kütahya', 'kutahya'),
  ('Malatya', 'malatya'),
  ('Manisa', 'manisa'),
  ('Mardin', 'mardin'),
  ('Mersin', 'mersin'),
  ('Muğla', 'mugla'),
  ('Muş', 'mus'),
  ('Nevşehir', 'nevsehir'),
  ('Niğde', 'nigde'),
  ('Ordu', 'ordu'),
  ('Osmaniye', 'osmaniye'),
  ('Rize', 'rize'),
  ('Sakarya', 'sakarya'),
  ('Samsun', 'samsun'),
  ('Siirt', 'siirt'),
  ('Sinop', 'sinop'),
  ('Sivas', 'sivas'),
  ('Şanlıurfa', 'sanliurfa'),
  ('Şırnak', 'sirnak'),
  ('Tekirdağ', 'tekirdag'),
  ('Tokat', 'tokat'),
  ('Trabzon', 'trabzon'),
  ('Tunceli', 'tunceli'),
  ('Uşak', 'usak'),
  ('Van', 'van'),
  ('Yalova', 'yalova'),
  ('Yozgat', 'yozgat'),
  ('Zonguldak', 'zonguldak')
) as v(city, slug)
on conflict do nothing;
