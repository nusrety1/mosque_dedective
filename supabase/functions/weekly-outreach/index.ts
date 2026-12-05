/**
 * weekly-outreach — Haftalık düşük puanlı mescit bilgilendirme e-postası.
 *
 * Deploy:
 *   supabase functions deploy weekly-outreach
 *
 * Ortam değişkenleri (Supabase > Edge Functions > Secrets):
 *   RESEND_API_KEY            Resend API anahtarı (zorunlu, kuru çalıştırmada opsiyonel)
 *   OUTREACH_FROM            Gönderen adresi, ör. "Mescid Dedektifi <bilgi@ornek.com>"
 *   OUTREACH_REPLY_TO        (opsiyonel) Yanıt adresi
 *   OUTREACH_SITE_URL        Site kök adresi (bağlantılar için), ör. https://mesciddedektifi.com
 *   OUTREACH_SUBJECT_PREFIX  (opsiyonel) Konu ön eki, ör. [Mescid Dedektifi]
 *   OUTREACH_SECRET          Zamanlayıcının (pg_cron) gönderdiği paylaşılan sır
 *   OUTREACH_MIN_RATING      (opsiyonel) Eşik puan, varsayılan 3.5
 *   OUTREACH_PERIOD_DAYS     (opsiyonel) Değerlendirme penceresi (gün), varsayılan 7
 *   OUTREACH_MIN_REVIEWS     (opsiyonel) Penceredeki asgari yorum sayısı, varsayılan 1
 *
 * SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY / SUPABASE_ANON_KEY otomatik enjekte edilir.
 *
 * Tetikleme: pg_cron haftalık çağırır (0017_outreach_cron.sql) veya admin panelinden
 * "kuru çalıştırma"/"şimdi gönder" ile çağrılır.
 */

import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import {
  renderOutreachEmail,
  type OutreachCandidate,
  type OutreachContact,
} from './template.ts';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-outreach-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface RequestBody {
  dryRun?: boolean;
  minRating?: number;
  periodDays?: number;
  minReviews?: number;
}

interface CandidateGroup {
  contact: OutreachContact;
  candidates: OutreachCandidate[];
}

interface SendParams {
  apiKey: string;
  from: string;
  replyTo: string;
  to: string;
  subject: string;
  html: string;
  text: string;
}

function json(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

function requireEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`${name} ortam değişkeni tanımlı değil.`);
  return value;
}

function endOfPath(url: string): string {
  return url.replace(/\/+$/, '');
}

/** İsteği yapan kişi giriş yapmış bir yönetici mi? */
async function isAdminRequest(
  req: Request,
  supabaseUrl: string,
  anonKey: string,
  serviceRoleKey: string,
): Promise<boolean> {
  const auth = req.headers.get('Authorization') ?? '';
  if (!auth.startsWith('Bearer ')) return false;

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  });
  const { data, error } = await userClient.auth.getUser();
  if (error || !data.user) return false;

  const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });
  const { data: profile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', data.user.id)
    .maybeSingle();

  return profile?.role === 'admin';
}

async function sendWithResend(params: SendParams): Promise<{ id: string }> {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.apiKey}`,
    },
    body: JSON.stringify({
      from: params.from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
      text: params.text,
      ...(params.replyTo ? { reply_to: params.replyTo } : {}),
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Resend ${response.status}: ${detail.slice(0, 300)}`);
  }

  return (await response.json()) as { id: string };
}

interface RecordParams {
  contact: OutreachContact;
  email: string;
  recipientName: string;
  subject: string;
  body: string;
  mosqueIds: string[];
  periodStart: string;
  periodEnd: string;
  status: 'queued' | 'sent' | 'failed' | 'skipped';
  error?: string | null;
}

async function recordEmail(admin: SupabaseClient, params: RecordParams): Promise<string | null> {
  const { data, error } = await admin
    .from('outreach_emails')
    .insert({
      contact_id: params.contact.id,
      contact_scope: params.contact.scope,
      contact_org_type: params.contact.orgType,
      recipient_email: params.email,
      recipient_name: params.recipientName,
      city: params.contact.city,
      subject: params.subject,
      body: params.body,
      mosque_ids: params.mosqueIds,
      mosque_count: params.mosqueIds.length,
      period_start: params.periodStart,
      period_end: params.periodEnd,
      status: params.status,
      error: params.error ?? null,
    })
    .select('id')
    .single();

  if (error) return null;
  return (data as { id: string }).id;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });
  if (req.method !== 'POST') return json({ error: 'Yalnızca POST desteklenir.' }, 405);

  try {
    const supabaseUrl = requireEnv('SUPABASE_URL');
    const serviceRoleKey = requireEnv('SUPABASE_SERVICE_ROLE_KEY');
    const anonKey = requireEnv('SUPABASE_ANON_KEY');

    const resendKey = Deno.env.get('RESEND_API_KEY') ?? '';
    const expectedSecret = Deno.env.get('OUTREACH_SECRET') ?? '';
    const fromAddress = Deno.env.get('OUTREACH_FROM') ?? 'Mescid Dedektifi <onboarding@resend.dev>';
    const replyTo = Deno.env.get('OUTREACH_REPLY_TO') ?? '';
    const siteUrl = endOfPath(Deno.env.get('OUTREACH_SITE_URL') ?? 'https://mesciddedektifi.com');
    const subjectPrefix = Deno.env.get('OUTREACH_SUBJECT_PREFIX') ?? '[Mescid Dedektifi]';
    const defaultMinRating = Number(Deno.env.get('OUTREACH_MIN_RATING') ?? '3.5');
    const defaultPeriodDays = Number(Deno.env.get('OUTREACH_PERIOD_DAYS') ?? '7');
    const defaultMinReviews = Number(Deno.env.get('OUTREACH_MIN_REVIEWS') ?? '1');

    // --- Yetkilendirme: paylaşılan sır VEYA yönetici oturumu ---
    const secretHeader = req.headers.get('x-outreach-secret');
    const authorizedBySecret = expectedSecret.length > 0 && secretHeader === expectedSecret;
    if (!authorizedBySecret) {
      const adminOk = await isAdminRequest(req, supabaseUrl, anonKey, serviceRoleKey);
      if (!adminOk) return json({ error: 'Yetkisiz istek.' }, 401);
    }

    let body: RequestBody = {};
    try {
      body = (await req.json()) as RequestBody;
    } catch {
      body = {};
    }

    const minRating = Number.isFinite(body.minRating) ? Number(body.minRating) : defaultMinRating;
    const periodDays = Number.isFinite(body.periodDays) ? Number(body.periodDays) : defaultPeriodDays;
    const minReviews = Number.isFinite(body.minReviews) ? Number(body.minReviews) : defaultMinReviews;
    const dryRun = body.dryRun === true;

    if (!dryRun && !resendKey) {
      return json({ error: 'RESEND_API_KEY tanımlı değil; gönderim yapılamaz.' }, 500);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });

    // Panelden yönetilen servis anahtarı: OTOMATİK (zamanlanmış) gönderimi açar/kapatır.
    const { data: settingsRow } = await admin
      .from('outreach_settings')
      .select('email_enabled')
      .eq('id', 1)
      .maybeSingle();
    const serviceEnabled = (settingsRow as { email_enabled: boolean } | null)?.email_enabled ?? false;

    // Zamanlayıcı (pg_cron) tetiklediğinde servis kapalıysa hiç gönderim yapılmaz.
    // Yönetici oturumuyla yapılan manuel tetikleme anahtardan bağımsız çalışır.
    if (!serviceEnabled && authorizedBySecret) {
      return json({
        skippedBySetting: true,
        serviceEnabled,
        message: 'E-posta servisi kapalı; otomatik gönderim atlandı.',
      });
    }

    const periodEnd = new Date();
    const periodStart = new Date(periodEnd.getTime() - periodDays * 86_400_000);
    const periodStartIso = periodStart.toISOString();
    const periodEndIso = periodEnd.toISOString();

    const { data: candidateData, error: candidateError } = await admin.rpc('outreach_candidates', {
      p_min_rating: minRating,
      p_since: periodStartIso,
      p_min_reviews: minReviews,
    });

    if (candidateError) return json({ error: candidateError.message }, 500);

    const candidates = (candidateData ?? []) as OutreachCandidate[];

    // --- Alıcı (e-posta) bazında grupla ---
    const groups = new Map<string, CandidateGroup>();
    const withoutContact: string[] = [];

    for (const candidate of candidates) {
      const contact = candidate.contact;
      if (!contact?.email) {
        withoutContact.push(candidate.mosque.name);
        continue;
      }
      const key = contact.email.toLowerCase();
      const group = groups.get(key) ?? { contact, candidates: [] };
      group.candidates.push(candidate);
      groups.set(key, group);
    }

    // --- Aynı dönemde zaten gönderilmiş adresleri bul ---
    const recipientEmails = [...groups.keys()];
    const recentlySent = new Set<string>();
    if (recipientEmails.length > 0) {
      const { data: sentRows } = await admin
        .from('outreach_emails')
        .select('recipient_email')
        .eq('status', 'sent')
        .gte('created_at', periodStartIso)
        .in('recipient_email', recipientEmails);

      for (const row of (sentRows ?? []) as { recipient_email: string }[]) {
        recentlySent.add(row.recipient_email.toLowerCase());
      }
    }

    let sentCount = 0;
    let failedCount = 0;
    let skippedCount = 0;
    const results: Record<string, unknown>[] = [];

    for (const [email, group] of groups) {
      const recipientLabel =
        group.contact.label?.trim() ||
        (group.contact.orgType === 'mufti' && group.contact.city
          ? `${group.contact.city} İl Müftülüğü`
          : email);

      const rendered = renderOutreachEmail({
        recipientLabel,
        candidates: group.candidates,
        periodStart: periodStartIso,
        periodEnd: periodEndIso,
        siteUrl,
        subjectPrefix,
      });

      const mosqueIds = group.candidates.map((candidate) => candidate.mosque.id);
      const base = {
        contact: group.contact,
        email,
        recipientName: recipientLabel,
        subject: rendered.subject,
        body: rendered.text,
        mosqueIds,
        periodStart: periodStartIso,
        periodEnd: periodEndIso,
      };

      if (dryRun) {
        results.push({
          email,
          status: 'dry_run',
          mosqueCount: mosqueIds.length,
          subject: rendered.subject,
          text: rendered.text,
        });
        continue;
      }

      if (recentlySent.has(email)) {
        skippedCount += 1;
        await recordEmail(admin, {
          ...base,
          status: 'skipped',
          error: 'Bu dönemde bu adrese zaten e-posta gönderildi.',
        });
        results.push({ email, status: 'skipped', mosqueCount: mosqueIds.length });
        continue;
      }

      const queuedId = await recordEmail(admin, { ...base, status: 'queued' });

      try {
        const response = await sendWithResend({
          apiKey: resendKey,
          from: fromAddress,
          replyTo,
          to: email,
          subject: rendered.subject,
          html: rendered.html,
          text: rendered.text,
        });

        sentCount += 1;
        if (queuedId) {
          await admin
            .from('outreach_emails')
            .update({
              status: 'sent',
              sent_at: new Date().toISOString(),
              provider_message_id: response.id,
              error: null,
            })
            .eq('id', queuedId);
        }
        results.push({ email, status: 'sent', mosqueCount: mosqueIds.length, messageId: response.id });
      } catch (sendError) {
        failedCount += 1;
        const message = sendError instanceof Error ? sendError.message : String(sendError);
        if (queuedId) {
          await admin
            .from('outreach_emails')
            .update({ status: 'failed', error: message })
            .eq('id', queuedId);
        }
        results.push({ email, status: 'failed', mosqueCount: mosqueIds.length, error: message });
      }
    }

    return json({
      dryRun,
      serviceEnabled,
      periodStart: periodStartIso,
      periodEnd: periodEndIso,
      minRating,
      periodDays,
      minReviews,
      candidateMosques: candidates.length,
      recipients: groups.size,
      sent: sentCount,
      failed: failedCount,
      skipped: skippedCount,
      withoutContact,
      results,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return json({ error: message }, 500);
  }
});
