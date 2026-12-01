-- Mescid Dedektifi - çekirdek şema (Postgres + PostGIS)
-- Supabase SQL Editor'e tek seferde yapıştırılıp çalıştırılabilir.

set search_path = public, extensions;

create extension if not exists postgis;

-- --- Enum yardımcısı (tekrar çalıştırmaya dayanıklı) ---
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

select _ensure_enum('place_type', array['mosque', 'masjid', 'prayer_room']);
select _ensure_enum('venue_type', array['standalone', 'mall', 'gas_station', 'hospital', 'university', 'airport', 'highway', 'market', 'park']);
select _ensure_enum('mosque_status', array['open', 'closed', 'restricted']);
select _ensure_enum('mosque_amenity', array['wudu', 'womens_section', 'ac', 'heating', 'parking', 'accessible', 'shoe_rack', 'clean_carpet', 'water_cooler', 'library', 'cctv', 'wheelchair']);
select _ensure_enum('suggestion_type', array['cleaning', 'maintenance', 'signage', 'repair', 'logistics', 'other']);
select _ensure_enum('suggestion_status', array['open', 'planned', 'resolved']);
select _ensure_enum('review_status', array['published', 'pending']);
select _ensure_enum('user_role', array['guest', 'member', 'contributor', 'moderator']);

drop function _ensure_enum(text, text[]);

-- --- Tablolar ---

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text,
  role user_role not null default 'member',
  city text not null default '',
  points integer not null default 0,
  review_count integer not null default 0,
  suggestion_count integer not null default 0,
  joined_at timestamptz not null default now()
);

create table if not exists mosques (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  place_type place_type not null default 'mosque',
  venue_type venue_type not null default 'standalone',
  status mosque_status not null default 'open',
  location geography(point, 4326) not null,
  street text not null default '',
  district text not null default '',
  city text not null default 'İstanbul',
  description text not null default '',
  photos text[] not null default '{}',
  amenities mosque_amenity[] not null default '{}',
  capacity integer not null default 0,
  verified boolean not null default false,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  -- okumayı hızlandıran denormalize özet alanları (tetikleyicilerle güncel tutulur)
  overall numeric(3, 2) not null default 0,
  cleanliness numeric(3, 2) not null default 0,
  accessibility numeric(3, 2) not null default 0,
  review_count integer not null default 0,
  suggestion_count integer not null default 0,
  trend numeric(4, 2) not null default 0
);

create index if not exists mosques_location_idx on mosques using gist (location);
create index if not exists mosques_overall_idx on mosques (overall);
create index if not exists mosques_review_count_idx on mosques (review_count desc);

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  mosque_id uuid not null references mosques(id) on delete cascade,
  author_id uuid not null references profiles(id) on delete cascade,
  overall numeric(3, 2) not null,
  cleanliness numeric(3, 2) not null,
  accessibility numeric(3, 2) not null,
  comment text not null default '',
  photos text[] not null default '{}',
  visited_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  helpful_count integer not null default 0,
  status review_status not null default 'published'
);

create index if not exists reviews_mosque_idx on reviews (mosque_id, created_at desc);
create index if not exists reviews_author_idx on reviews (author_id);

create table if not exists suggestions (
  id uuid primary key default gen_random_uuid(),
  mosque_id uuid not null references mosques(id) on delete cascade,
  author_id uuid not null references profiles(id) on delete cascade,
  type suggestion_type not null default 'other',
  title text not null,
  body text not null default '',
  status suggestion_status not null default 'open',
  votes integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists suggestions_mosque_idx on suggestions (mosque_id, created_at desc);
create index if not exists suggestions_author_idx on suggestions (author_id);

-- --- Özet (agregasyon) bakım fonksiyonları ---

-- Ortalama puanlar ve sayaçlar yalnızca yayınlanmış yorumlardan hesaplanır.
create or replace function recompute_mosque_stats(p_mosque_id uuid)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  update mosques m set
    overall = coalesce(s.avg_overall, 0),
    cleanliness = coalesce(s.avg_cleanliness, 0),
    accessibility = coalesce(s.avg_accessibility, 0),
    review_count = coalesce(s.review_count, 0),
    suggestion_count = (
      select count(*) from suggestions sg where sg.mosque_id = p_mosque_id
    )
  from (
    select
      avg(overall) as avg_overall,
      avg(cleanliness) as avg_cleanliness,
      avg(accessibility) as avg_accessibility,
      count(*) as review_count
    from reviews r
    where r.mosque_id = p_mosque_id and r.status = 'published'
  ) s
  where m.id = p_mosque_id;
end;
$$;

-- Kullanıcı katkı sayaçları ve puanı.
create or replace function refresh_profile_counts(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_reviews integer;
  v_suggestions integer;
begin
  select count(*) into v_reviews from reviews r where r.author_id = p_user_id;
  select count(*) into v_suggestions from suggestions s where s.author_id = p_user_id;

  update profiles p set
    review_count = v_reviews,
    suggestion_count = v_suggestions,
    points = v_reviews * 10 + v_suggestions * 15
  where p.id = p_user_id;
end;
$$;

create or replace function trg_reviews_refresh()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mosque uuid := coalesce(new.mosque_id, old.mosque_id);
  v_author uuid := coalesce(new.author_id, old.author_id);
begin
  if v_mosque is not null then perform recompute_mosque_stats(v_mosque); end if;
  if v_author is not null then perform refresh_profile_counts(v_author); end if;
  return null;
end;
$$;

create or replace function trg_suggestions_refresh()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_mosque uuid := coalesce(new.mosque_id, old.mosque_id);
  v_author uuid := coalesce(new.author_id, old.author_id);
begin
  if v_mosque is not null then perform recompute_mosque_stats(v_mosque); end if;
  if v_author is not null then perform refresh_profile_counts(v_author); end if;
  return null;
end;
$$;

drop trigger if exists reviews_refresh on reviews;
create trigger reviews_refresh
after insert or update or delete on reviews
for each row execute function trg_reviews_refresh();

drop trigger if exists suggestions_refresh on suggestions;
create trigger suggestions_refresh
after insert or update or delete on suggestions
for each row execute function trg_suggestions_refresh();

-- --- Yeni kullanıcı -> profil ---
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  insert into profiles (id, name, email, city, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.email,
    coalesce(new.raw_user_meta_data ->> 'city', ''),
    'member'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function handle_new_user();

-- --- Erişim izinleri ---
grant usage on schema public to anon, authenticated;
grant select on profiles, mosques, reviews, suggestions to anon;
grant select, insert, update, delete on profiles, mosques, reviews, suggestions to authenticated;
