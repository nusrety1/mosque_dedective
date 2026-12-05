-- Mescid Dedektifi - Haftalık outreach gönderimi için zamanlanmış görev
-- pg_cron + pg_net ile 'weekly-outreach' Edge Function'ı her hafta tetiklenir.
--
-- ÖN KOŞUL:
--   1) 0016_outreach.sql çalıştırılmış olmalı.
--   2) 'weekly-outreach' Edge Function deploy edilmiş olmalı.
--   3) Aşağıdaki gizli değerler Vault'a BİR KEZ eklenmiş olmalı:
--
--        select vault.create_secret('https://<PROJECT_REF>.supabase.co/functions/v1/weekly-outreach', 'outreach_function_url');
--        select vault.create_secret('<RASTGELE_UZUN_SECRET>', 'outreach_secret');
--        select vault.create_secret('<SUPABASE_ANON_KEY>', 'outreach_anon_key');
--
--   (Edge Function tarafında aynı değer OUTREACH_SECRET olarak tanımlanır.)
--
-- NOT: pg_cron / pg_net uzantıları Supabase'de Dashboard > Database > Extensions
--      üzerinden de açılabilir. Aşağıdaki create extension ifadeleri idempotenttir.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Aynı isimde eski bir görev varsa kaldır (idempotent).
select cron.unschedule('weekly-outreach')
where exists (select 1 from cron.job where jobname = 'weekly-outreach');

-- Her Pazartesi 06:00 UTC (Türkiye saatiyle ~09:00).
select cron.schedule(
  'weekly-outreach',
  '0 6 * * 1',
  $cron$
    select net.http_post(
      url := (
        select decrypted_secret from vault.decrypted_secrets
        where name = 'outreach_function_url'
      ),
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (
          select decrypted_secret from vault.decrypted_secrets
          where name = 'outreach_anon_key'
        ),
        'x-outreach-secret', (
          select decrypted_secret from vault.decrypted_secrets
          where name = 'outreach_secret'
        )
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 120000
    ) as request_id;
  $cron$
);

-- Görevi elle çalıştırıp test etmek için:
--   select cron.schedule('weekly-outreach-manual', '* * * * *', $$select net.http_post(...)$$);
-- Ya da doğrudan SQL Editor'de tek seferlik:
--   select net.http_post(
--     url := (select decrypted_secret from vault.decrypted_secrets where name='outreach_function_url'),
--     headers := jsonb_build_object('Content-Type','application/json','x-outreach-secret',(select decrypted_secret from vault.decrypted_secrets where name='outreach_secret')),
--     body := '{"dryRun":true}'::jsonb
--   );
--
-- Son çalıştırma kayıtları:
--   select * from cron.job_run_details where jobname = 'weekly-outreach' order by start_time desc limit 10;
--   select * from net._http_response order by created desc limit 10;
