import { VENUE_TYPE_LABELS } from '@/lib/format';
import type { Mosque } from '@/types';

export const SITE_NAME = 'Mescid Dedektifi';
export const SITE_DESCRIPTION =
  'Yakınındaki mescidleri keşfet; adres, yol tarifi ve konum bilgilerine ulaş, temizlik ve ulaşım durumunu puanla, iyileştirilmesi için öneri sun.';

/** Arama sonuçları için kullanılan yol (SearchAction şemasında kullanılır). */
const SEARCH_PATH = '/mosques';

type JsonLdNode = Record<string, unknown>;

export interface SeoOptions {
  title: string;
  description?: string;
  /** Sitenin köküne göre yol; canonical ve og:url için kullanılır. */
  path?: string;
  noindex?: boolean;
  image?: string;
  jsonLd?: JsonLdNode[];
}

/**
 * Yapılandırılan yayın adresi. Tanımlı değilse ziyaret edilen alan adı kullanılır;
 * böylece canonical ve og:url her zaman gerçek adresi gösterir.
 */
function configuredOrigin(): string | null {
  const value = import.meta.env.VITE_SITE_URL?.trim();
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

export function siteOrigin(): string {
  const configured = configuredOrigin();
  if (configured) return configured;
  return typeof window === 'undefined' ? '' : window.location.origin;
}

export function absoluteUrl(path = '/'): string {
  return `${siteOrigin()}${path.startsWith('/') ? path : `/${path}`}`;
}

function upsertMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function upsertCanonical(url: string) {
  let element = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!element) {
    element = document.createElement('link');
    element.rel = 'canonical';
    document.head.appendChild(element);
  }
  element.href = url;
}

function truncate(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}

function setJsonLd(nodes: JsonLdNode[]) {
  const id = 'seo-jsonld';
  document.getElementById(id)?.remove();
  if (nodes.length === 0) return;
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.id = id;
  script.textContent = JSON.stringify(nodes.length === 1 ? nodes[0] : nodes);
  document.head.appendChild(script);
}

/** Site geneli yapılandırılmış veri: WebSite (arama eylemi) + Organization. */
function siteJsonLd(): JsonLdNode[] {
  const origin = siteOrigin();
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url: `${origin}/`,
      inLanguage: 'tr-TR',
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${origin}${SEARCH_PATH}?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: SITE_NAME,
      url: `${origin}/`,
      logo: `${origin}/favicon.svg`,
      description: SITE_DESCRIPTION,
    },
  ];
}

/**
 * Sayfa bazlı meta etiketlerini (title, description, canonical, og/twitter, JSON-LD) yazar.
 * Her sayfa kendi etiketlerini uyguladığı için robots meta'sı her zaman açıkça ayarlanır.
 */
export function applySeo({
  title,
  description = SITE_DESCRIPTION,
  path,
  noindex = false,
  image,
  jsonLd = [],
}: SeoOptions) {
  if (typeof document === 'undefined') return;

  const currentPath = typeof window === 'undefined' ? '/' : window.location.pathname;
  const fullTitle = title === SITE_NAME ? SITE_NAME : `${title} | ${SITE_NAME}`;
  const url = absoluteUrl(path ?? currentPath);
  const summary = truncate(description, 160);

  document.title = fullTitle;
  upsertMeta('name', 'description', summary);
  upsertMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
  upsertMeta('property', 'og:site_name', SITE_NAME);
  upsertMeta('property', 'og:locale', 'tr_TR');
  upsertMeta('property', 'og:type', 'website');
  upsertMeta('property', 'og:title', fullTitle);
  upsertMeta('property', 'og:description', summary);
  upsertMeta('property', 'og:url', url);
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', fullTitle);
  upsertMeta('name', 'twitter:description', summary);
  if (image) {
    upsertMeta('property', 'og:image', image);
    upsertMeta('name', 'twitter:image', image);
  }
  upsertCanonical(url);

  setJsonLd([...siteJsonLd(), ...jsonLd]);
}

/** Mescid detayı için PlaceOfWorship şeması (adres, konum, puan özeti). */
export function buildMosqueJsonLd(mosque: Mosque): JsonLdNode {
  const node: JsonLdNode = {
    '@context': 'https://schema.org',
    '@type': 'PlaceOfWorship',
    name: mosque.name,
    url: absoluteUrl(`/mosques/${mosque.slug}`),
    address: {
      '@type': 'PostalAddress',
      streetAddress: mosque.address.street,
      addressLocality: mosque.address.district,
      addressRegion: mosque.address.city,
      addressCountry: 'TR',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: mosque.point.lat,
      longitude: mosque.point.lng,
    },
  };

  const summary = mosque.description || mosque.directions;
  if (summary) node.description = summary;
  if (mosque.photos.length > 0) node.image = mosque.photos;

  if (mosque.reviewCount > 0) {
    node.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: mosque.ratings.overall,
      bestRating: 5,
      worstRating: 1,
      ratingCount: mosque.reviewCount,
    };
  }

  return node;
}

export function buildBreadcrumbJsonLd(items: { name: string; path: string }[]): JsonLdNode {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** Mescid detay sayfası için arama sonuçlarında hedeflenen başlık. */
export function mosqueTitle(mosque: Mosque): string {
  const place = [mosque.address.district, mosque.address.city].filter(Boolean).join(', ');
  const venue = VENUE_TYPE_LABELS[mosque.venueType];
  return place ? `${mosque.name} (${venue}) — ${place}` : `${mosque.name} (${venue})`;
}
