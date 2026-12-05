-- Mescid Dedektifi - Outreach e-posta servisi anahtarı (panelden aç/kapat)
--
-- Amaç: Haftalık OTOMATİK (pg_cron) gönderimi tek yerden açıp kapatabilmek.
--   * Anahtar veritabanında tek satır olarak tutulur; hem Edge Function (zamanlanmış)
--     hem de admin paneli bu değeri okur.
--   * Anahtar kapalıyken OTOMATİK gönderim yapılmaz. Yöneticinin panelden yaptığı
--     manuel "Şimdi gönder" işlemi anahtardan bağımsız çalışır.
--
-- ÖN KOŞUL: 0016_outreach.sql (is_admin()) çalıştırılmış olmalı. İdempotenttir.

set search_path = public, extensions;

create table if not exists outreach_settings (
  id integer primary key default 1,
  email_enabled boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint outreach_settings_singleton check (id = 1)
);

-- Tek satır (singleton) seed. Varsayılan: servis KAPALI.
insert into outreach_settings (id, email_enabled)
values (1, false)
on conflict (id) do nothing;

alter table outreach_settings enable row level security;

drop policy if exists outreach_settings_admin_all on outreach_settings;
create policy outreach_settings_admin_all on outreach_settings
  for all to authenticated using (is_admin()) with check (is_admin());

grant select, insert, update on outreach_settings to authenticated;
-- Edge Function service_role ile RLS'i baypas eder; yine de açıkça yetki verilir.
grant select, update on outreach_settings to service_role;

/* ------------------------------------------------------------------ */
/* RPC'ler                                                             */
/* ------------------------------------------------------------------ */

-- Ayarları okur (yalnızca yönetici).
create or replace function admin_get_outreach_settings()
returns jsonb
language sql
stable
security definer
set search_path = public, extensions
as $$
  select case when is_admin() then jsonb_build_object(
    'emailEnabled', s.email_enabled,
    'updatedAt', s.updated_at
  ) else null end
  from outreach_settings s
  where s.id = 1;
$$;

-- Servis anahtarını günceller ve yeni değeri döner.
create or replace function admin_set_outreach_settings(p_email_enabled boolean)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_row outreach_settings;
begin
  if not is_admin() then
    raise exception 'Bu işlem için yönetici yetkisi gerekir.' using errcode = 'P0001';
  end if;

  update outreach_settings
  set email_enabled = coalesce(p_email_enabled, email_enabled),
      updated_at = now()
  where id = 1
  returning * into v_row;

  return jsonb_build_object(
    'emailEnabled', v_row.email_enabled,
    'updatedAt', v_row.updated_at
  );
end;
$$;
