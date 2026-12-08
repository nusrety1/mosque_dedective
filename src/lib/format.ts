import type {
  Mosque,
  MosqueAmenity,
  PlaceType,
  SuggestionStatus,
  SuggestionType,
  UserRole,
  VenueType,
} from '@/types';

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

/** Kart/vitrin için kapak görseli: önce cover_photo, yoksa ilk mescid fotoğrafı. */
export function mosqueCover(mosque: Pick<Mosque, 'coverPhoto' | 'photos'>): string | undefined {
  return mosque.coverPhoto ?? mosque.photos[0];
}

export const AMENITY_LABELS: Record<MosqueAmenity, string> = {
  wudu: 'Abdesthane',
  womens_section: 'Kadın Bölümü',
  headscarf: 'Başörtü',
  skirt: 'Etek',
  quran: "Kur'an-ı Kerim",
  ac: 'Klimalı',
  heating: 'Isıtma',
  ventilation: 'Havalandırma',
  hot_water: 'Sıcak Su',
  parking: 'Otopark',
  accessible: 'Engelli Erişimi',
  shoe_rack: 'Ayakkabılık',
  clean_carpet: 'Temiz Halı',
  water_cooler: 'Su Sebili',
  library: 'Kitaplık',
  cctv: 'Güvenlik Kamerası',
  wheelchair: 'Tekerlekli Sandalye',
};

export const PLACE_TYPE_LABELS: Record<PlaceType, string> = {
  mosque: 'Cami',
  masjid: 'Mescid',
  prayer_room: 'Namaz Odası',
};

export const VENUE_TYPE_LABELS: Record<VenueType, string> = {
  standalone: 'Müstakil',
  mall: 'AVM İçi',
  gas_station: 'Akaryakıt İstasyonu',
  hospital: 'Hastane',
  university: 'Üniversite',
  airport: 'Havalimanı',
  highway: 'Şehirlerarası Yol',
  market: 'Pazar / Market',
  park: 'Park / Meydan',
};

export const SUGGESTION_TYPE_LABELS: Record<SuggestionType, string> = {
  cleaning: 'Temizlik',
  maintenance: 'Bakım',
  signage: 'Tabela / Yönlendirme',
  repair: 'Onarım',
  logistics: 'Malzeme İhtiyacı',
  other: 'Diğer',
};

export const SUGGESTION_STATUS_LABELS: Record<SuggestionStatus, string> = {
  open: 'Beklemede',
  planned: 'Planlandı',
  resolved: 'Çözüldü',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  guest: 'Misafir',
  member: 'Üye',
  contributor: 'Katkıcı',
  moderator: 'Moderatör',
  admin: 'Yönetici',
};

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('tr-TR').format(value);
}

export function formatRating(value: number): string {
  return value.toFixed(1).replace('.', ',');
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(iso));
}

export function formatRelativeDate(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86_400_000);
  if (days <= 0) return 'Bugün';
  if (days === 1) return 'Dün';
  if (days < 7) return `${days} gün önce`;
  if (days < 30) return `${Math.floor(days / 7)} hafta önce`;
  if (days < 365) return `${Math.floor(days / 30)} ay önce`;
  return `${Math.floor(days / 365)} yıl önce`;
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase('tr-TR') ?? '')
    .join('');
}

const AVATAR_COLORS = [
  'bg-brand-600',
  'bg-navy-700',
  'bg-amber-600',
  'bg-rose-600',
  'bg-sky-700',
  'bg-violet-700',
];

export function avatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) % 9973;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

/** Metrekare cinsinden mesafeyi okunabilir biçime çevirir. */
export function formatDistance(meters: number): string {
  if (meters < 950) return `${Math.round(meters / 10) * 10} m`;
  return `${(meters / 1000).toFixed(1).replace('.', ',')} km`;
}

export function distanceBetween(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export type ScoreTone = 'good' | 'mid' | 'bad';

export function scoreTone(score: number): ScoreTone {
  if (score >= 4) return 'good';
  if (score >= 2.8) return 'mid';
  return 'bad';
}

export const TONE_TEXT: Record<ScoreTone, string> = {
  good: 'text-brand-700',
  mid: 'text-amber-600',
  bad: 'text-rose-600',
};

export const TONE_BG: Record<ScoreTone, string> = {
  good: 'bg-brand-600',
  mid: 'bg-amber-500',
  bad: 'bg-rose-600',
};

export const TONE_SOFT_BG: Record<ScoreTone, string> = {
  good: 'bg-brand-50 text-brand-700 border-brand-100',
  mid: 'bg-amber-50 text-amber-700 border-amber-100',
  bad: 'bg-rose-50 text-rose-700 border-rose-100',
};

export const TONE_LABEL: Record<ScoreTone, string> = {
  good: 'İyi',
  mid: 'Orta',
  bad: 'Yetersiz',
};
