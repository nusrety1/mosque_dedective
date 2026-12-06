/**
 * weekly-outreach — Supabase Dashboard'a yapıştırmak için TEK DOSYALIK sürüm.
 *
 * NEDEN VAR: Supabase Dashboard'daki Edge Functions editörü yalnızca tek dosya
 * destekler; bu yüzden ./template.ts içeriği buraya gömülmüştür. Kaynak
 * doğruluk (single source of truth) hâlâ index.ts + template.ts'tir.
 *
 * KULLANIM: Dashboard > Edge Functions > "Deploy a new function" > "Via Editor"
 *   Ad: weekly-outreach  →  bu dosyanın TAMAMINI editöre yapıştır →
 *   "Deploy function". Deploy tamamlandıktan sonra bu dosyayı silebilirsin.
 */

import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

/* ------------------------------------------------------------------ */
/* template.ts (gömülü)                                                */
/* ------------------------------------------------------------------ */

export interface WeeklyComment {
  comment: string;
  overall: number;
  createdAt: string;
}

export interface WeeklyStats {
  reviewCount: number;
  avgOverall: number;
  avgCleanliness: number;
  avgAccessibility: number;
  comments: WeeklyComment[];
}

export interface CandidateMosque {
  id: string;
  slug: string;
  name: string;
  address: { street: string; district: string; city: string };
  ratings: { overall: number; cleanliness: number; accessibility: number };
  reviewCount: number;
}

export interface OutreachContact {
  id: string;
  scope: 'venue' | 'city';
  orgType: 'mall' | 'mosque' | 'mufti' | 'hospital' | 'university' | 'other';
  email: string;
  label: string;
  city: string | null;
  verified: boolean;
}

export interface OutreachCandidate {
  mosque: CandidateMosque;
  weekly: WeeklyStats;
  contact: OutreachContact | null;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export interface RenderOptions {
  recipientLabel: string;
  candidates: OutreachCandidate[];
  periodStart: string;
  periodEnd: string;
  siteUrl: string;
  subjectPrefix?: string;
}

const MAX_COMMENTS_PER_MOSQUE = 3;
const MAX_COMMENT_LENGTH = 240;

function formatScore(value: number): string {
  return Number.isFinite(value) ? value.toFixed(1).replace('.', ',') : '—';
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(iso),
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncate(value: string, length = MAX_COMMENT_LENGTH): string {
  const clean = value.replace(/\s+/g, ' ').trim();
  return clean.length > length ? `${clean.slice(0, length - 1)}…` : clean;
}

function mosqueLocation(mosque: CandidateMosque): string {
  return [mosque.address.district, mosque.address.city].filter(Boolean).join(', ');
}

function leadingComments(candidate: OutreachCandidate): WeeklyComment[] {
  return candidate.weekly.comments
    .filter((item) => item.comment.trim().length > 0)
    .slice(0, MAX_COMMENTS_PER_MOSQUE);
}

function buildSubject(options: RenderOptions): string {
  const prefix = options.subjectPrefix?.trim() || '[Mescid Dedektifi]';
  const count = options.candidates.length;
  return `${prefix} ${count} mescid için haftalık ziyaretçi değerlendirmesi`;
}

function buildText(options: RenderOptions): string {
  const { recipientLabel, candidates, siteUrl } = options;
  const period = `${formatDate(options.periodStart)} – ${formatDate(options.periodEnd)}`;

  const lines: string[] = [];
  lines.push(`Sayın ${recipientLabel},`);
  lines.push('');
  lines.push(
    'Mescid Dedektifi topluluğu olarak, ziyaretçilerimizin aşağıdaki mescid(ler)de son dönemde paylaştığı değerlendirmeleri sizinle paylaşmak istiyoruz.',
  );
  lines.push(`Değerlendirme dönemi: ${period}`);
  lines.push('');

  candidates.forEach((candidate, index) => {
    const { mosque, weekly } = candidate;
    lines.push(`${index + 1}) ${mosque.name}`);
    const location = mosqueLocation(mosque);
    if (location) lines.push(`   Konum: ${location}`);
    lines.push(`   Bu dönemdeki değerlendirme sayısı: ${weekly.reviewCount}`);
    lines.push(
      `   Ortalama puan: ${formatScore(weekly.avgOverall)} / 5  (Temizlik ${formatScore(
        weekly.avgCleanliness,
      )}, Ulaşım ${formatScore(weekly.avgAccessibility)})`,
    );

    const comments = leadingComments(candidate);
    if (comments.length > 0) {
      lines.push('   Öne çıkan geri bildirimler:');
      comments.forEach((comment) => {
        lines.push(`     - "${truncate(comment.comment)}" (${formatScore(comment.overall)}/5)`);
      });
    }

    if (slug(mosque)) lines.push(`   Detay: ${siteUrl}/mosques/${mosque.slug}`);
    lines.push('');
  });

  lines.push(
    'Ziyaretçilerimizin dile getirdiği eksikliklerin giderilmesini, topluluğumuz adına sizden rica ederiz. Yapılacak iyileştirmeleri memnuniyetle takip edeceğiz.',
  );
  lines.push('');
  lines.push('Saygılarımızla,');
  lines.push('Mescid Dedektifi Ekibi');
  lines.push(siteUrl);
  lines.push('');
  lines.push(
    'Bu e-posta, Mescid Dedektifi veri tabanındaki kamuya açık ziyaretçi değerlendirmelerine dayanmaktadır.',
  );

  return lines.join('\n');
}

function slug(mosque: CandidateMosque): boolean {
  return Boolean(mosque.slug);
}

function buildHtml(options: RenderOptions): string {
  const { recipientLabel, candidates, siteUrl } = options;
  const period = `${formatDate(options.periodStart)} – ${formatDate(options.periodEnd)}`;

  const cards = candidates
    .map((candidate) => {
      const { mosque, weekly } = candidate;
      const location = mosqueLocation(mosque);
      const comments = leadingComments(candidate);

      const commentItems = comments
        .map(
          (comment) =>
            `<li style="margin:0 0 6px;color:#334155;">“${escapeHtml(
              truncate(comment.comment),
            )}” <span style="color:#64748b;">(${formatScore(comment.overall)}/5)</span></li>`,
        )
        .join('');

      return `
        <div style="border:1px solid #e2e8f0;border-radius:14px;padding:16px;margin:0 0 14px;background:#fff;">
          <h3 style="margin:0 0 4px;font-size:16px;color:#0f172a;">${escapeHtml(mosque.name)}</h3>
          ${location ? `<p style="margin:0 0 10px;font-size:13px;color:#64748b;">${escapeHtml(location)}</p>` : ''}
          <table role="presentation" style="border-collapse:collapse;margin:0 0 10px;">
            <tr>
              <td style="padding:6px 12px;background:#f1f5f9;border-radius:10px 0 0 10px;font-size:13px;color:#334155;">
                Bu dönem: <strong>${weekly.reviewCount}</strong> değerlendirme
              </td>
              <td style="padding:6px 12px;background:#fee2e2;border-radius:0 10px 10px 0;font-size:13px;color:#b91c1c;">
                Ortalama: <strong>${formatScore(weekly.avgOverall)}</strong> / 5
              </td>
            </tr>
          </table>
          <p style="margin:0 0 8px;font-size:13px;color:#475569;">
            Temizlik: <strong>${formatScore(weekly.avgCleanliness)}</strong> · Ulaşım:
            <strong>${formatScore(weekly.avgAccessibility)}</strong>
          </p>
          ${
            commentItems
              ? `<p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#0f172a;">Öne çıkan geri bildirimler</p><ul style="margin:0 0 10px;padding-left:18px;font-size:13px;">${commentItems}</ul>`
              : ''
          }
          <a href="${siteUrl}/mosques/${mosque.slug}" style="font-size:13px;color:#047857;text-decoration:none;">Mescid detayını görüntüle →</a>
        </div>`;
    })
    .join('');

  return `<!doctype html>
<html lang="tr">
  <body style="margin:0;padding:0;background:#f8fafc;font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
    <div style="max-width:600px;margin:0 auto;padding:24px 16px;">
      <div style="background:linear-gradient(135deg,#10b981,#047857);border-radius:16px;padding:20px 22px;color:#fff;">
        <p style="margin:0;font-size:13px;opacity:.9;">Mescid Dedektifi</p>
        <h1 style="margin:4px 0 0;font-size:20px;">Haftalık ziyaretçi değerlendirmesi</h1>
      </div>
      <div style="padding:20px 4px;">
        <p style="margin:0 0 10px;font-size:15px;color:#0f172a;">Sayın ${escapeHtml(recipientLabel)},</p>
        <p style="margin:0 0 6px;font-size:14px;line-height:1.6;color:#334155;">
          Mescid Dedektifi topluluğu olarak, aşağıdaki mescid(ler)de ziyaretçilerimizin son dönemde
          paylaştığı değerlendirmeleri sizinle paylaşmak istiyoruz.
        </p>
        <p style="margin:0 0 18px;font-size:13px;color:#64748b;">Değerlendirme dönemi: ${period}</p>
        ${cards}
        <p style="margin:8px 0 6px;font-size:14px;line-height:1.6;color:#334155;">
          Ziyaretçilerimizin dile getirdiği eksikliklerin giderilmesini, topluluğumuz adına sizden rica ederiz.
          Yapılacak iyileştirmeleri memnuniyetle takip edeceğiz.
        </p>
        <p style="margin:16px 0 2px;font-size:14px;color:#0f172a;font-weight:600;">Mescid Dedektifi Ekibi</p>
        <p style="margin:0 0 18px;font-size:13px;"><a href="${siteUrl}" style="color:#047857;text-decoration:none;">${siteUrl}</a></p>
        <p style="margin:0;font-size:12px;color:#94a3b8;line-height:1.5;">
          Bu e-posta, Mescid Dedektifi veri tabanındaki kamuya açık ziyaretçi değerlendirmelerine dayanmaktadır.
        </p>
      </div>
    </div>
  </body>
</html>`;
}

export function renderOutreachEmail(options: RenderOptions): RenderedEmail {
  return {
    subject: buildSubject(options),
    html: buildHtml(options),
    text: buildText(options),
  };
}

/* ------------------------------------------------------------------ */
/* index.ts                                                            */
/* ------------------------------------------------------------------ */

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
    const siteUrl = endOfPath(Deno.env.get('OUTREACH_SITE_URL') ?? 'https://mesciddedektifi.app');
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
