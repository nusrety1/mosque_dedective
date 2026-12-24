import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { loadEnv } from 'vite';

/**
 * Build sonrası çalışır (bkz. package.json "build").
 * Supabase'deki mescidlerden sitemap.xml, ayrıca robots.txt üretir.
 *
 * Yayın adresi şu sırayla belirlenir: VITE_SITE_URL > CF_PAGES_URL.
 * Hiçbiri tanımlı değilse sitemap üretilmez (yerel build'de beklenen davranış).
 */

const OUT_DIR = 'dist';

const STATIC_ROUTES = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/mosques', changefreq: 'daily', priority: '0.9' },
  { path: '/map', changefreq: 'weekly', priority: '0.7' },
  { path: '/leaderboard', changefreq: 'weekly', priority: '0.6' },
  { path: '/about', changefreq: 'monthly', priority: '0.5' },
  { path: '/delete-account', changefreq: 'yearly', priority: '0.3' },
];

const env = loadEnv('production', process.cwd(), 'VITE_');
const supabaseUrl = (process.env.VITE_SUPABASE_URL ?? env.VITE_SUPABASE_URL ?? '').trim();
const anonKey = (process.env.VITE_SUPABASE_ANON_KEY ?? env.VITE_SUPABASE_ANON_KEY ?? '').trim();
const origin = (process.env.VITE_SITE_URL ?? env.VITE_SITE_URL ?? process.env.CF_PAGES_URL ?? '')
  .trim()
  .replace(/\/+$/, '');

function escapeXml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function fetchMosqueSlugs() {
  if (!supabaseUrl || !anonKey) {
    throw new Error('VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY tanımlı değil.');
  }

  const query = new URLSearchParams({
    select: 'slug,created_at',
    status: 'neq.closed',
    order: 'created_at.desc',
  });

  const response = await fetch(`${supabaseUrl}/rest/v1/mosques?${query}`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
  });

  if (!response.ok) {
    throw new Error(`mosques sorgusu başarısız: ${response.status} ${await response.text()}`);
  }

  return response.json();
}

function buildSitemap(entries) {
  const urls = entries
    .map((entry) => {
      const lines = [`    <loc>${escapeXml(entry.loc)}</loc>`];
      if (entry.lastmod) lines.push(`    <lastmod>${entry.lastmod}</lastmod>`);
      if (entry.changefreq) lines.push(`    <changefreq>${entry.changefreq}</changefreq>`);
      if (entry.priority) lines.push(`    <priority>${entry.priority}</priority>`);
      return `  <url>\n${lines.join('\n')}\n  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function buildRobots(withSitemap) {
  const lines = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /profile',
    'Disallow: /login',
    'Disallow: /register',
    'Disallow: /mosques/new',
    '',
  ];
  if (withSitemap) lines.push(`Sitemap: ${origin}/sitemap.xml`, '');
  return lines.join('\n');
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(join(OUT_DIR, 'robots.txt'), buildRobots(Boolean(origin)), 'utf8');

  if (!origin) {
    console.warn(
      '[seo] VITE_SITE_URL tanımlı olmadığı için sitemap.xml üretilmedi ve robots.txt sitemap satırı eklenmedi.',
    );
    return;
  }

  const entries = STATIC_ROUTES.map((route) => ({ ...route, loc: `${origin}${route.path}` }));

  try {
    const mosques = await fetchMosqueSlugs();
    for (const mosque of mosques) {
      entries.push({
        loc: `${origin}/mosques/${encodeURIComponent(mosque.slug)}`,
        lastmod: mosque.created_at ? mosque.created_at.slice(0, 10) : undefined,
        changefreq: 'weekly',
        priority: '0.8',
      });
    }
  } catch (error) {
    console.warn(`[seo] Mescid listesi alınamadı, sitemap yalnızca statik sayfaları içerecek: ${error.message}`);
  }

  await writeFile(join(OUT_DIR, 'sitemap.xml'), buildSitemap(entries), 'utf8');
  console.log(`[seo] sitemap.xml yazıldı (${entries.length} URL) — ${origin}`);
}

await main();
