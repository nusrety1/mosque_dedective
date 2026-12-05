/**
 * Haftalık outreach e-postasının Türkçe şablonu.
 * Hem düz metin (text) hem HTML gövdesi üretir. Edge Function ve olası bir
 * önizleme ekranı aynı şablonu kullansın diye tek modülde tutulur.
 */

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
