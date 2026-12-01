import { IMAGES } from '@/data/images';
import { MOSQUES } from '@/data/mosques';
import { USERS } from '@/data/users';
import type { Review } from '@/types';

const BASE_TIME = Date.parse('2026-12-01T12:00:00.000Z');

function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const round1 = (value: number) => Math.round(value * 10) / 10;
const halfStep = (value: number) => clamp(Math.round(value * 2) / 2, 1, 5);

const POSITIVE_COMMENTS = [
  'Temizlik konusunda gerçekten özenli bir yer. Abdesthane bakımlı, halılar temizdi.',
  'Gün içinde sakin ve huzurlu. Havalandırma çalışıyor, girişte yönlendirme tabelası var.',
  'Engelli erişimi düşünülmüş, rampa mevcut. Ulaşım açısından hiç sorun yaşamadım.',
  'Cemaat yoğun olsa da düzen korunuyor. Temizlik görevlisi sürekli sahada.',
  'Otopark yakınında, kısa süreliğine uğramak için ideal. Genel olarak memnun kaldım.',
  'Kadın bölümü ayrı ve temiz. Bu konuda hassasiyet gösterilmesi çok iyi.',
  'Abdesthanede sıcak su ve sabun vardı. Bu detay büyük fark yaratıyor.',
];

const NEUTRAL_COMMENTS = [
  'Fena değil ama yoğun saatlerde temizlik yetersiz kalıyor.',
  'Konum olarak iyi ancak yönlendirme tabelaları eksik.',
  'Abdest alanı var fakat sıra bekledim. Orta seviye bir yer.',
  'İdare eder. Halılar eski ama temizdi.',
  'Personel ilgili ancak fiziki kapasite yetersiz kalıyor.',
  'Genel olarak kullanılabilir fakat bakımın düzenli yapılması gerekiyor.',
];

const NEGATIVE_COMMENTS = [
  'Halılar yıpranmış ve leke içindeydi. Temizlik ciddi şekilde yetersiz.',
  'Giriş kapısı kilitliydi, saat bilgisini hiçbir yerde bulamadım.',
  'Abdesthane bakımsız, su sızıntısı vardı. Bu şekilde bırakılmamalı.',
  'Kokudan dolayı zorlandım. Yetkililerin artık el atması gerekiyor.',
  'Ulaşım çok zor, tabela yok, otopark ayrılmamış. Yönetim ilgilenmiyor.',
  'Çöp kovası taşmıştı ve havalandırma çalışmıyordu. Fotoğrafladım.',
  'Halıda büyük bir yırtık var, aylardır düzeltilmedi.',
];

const REVIEW_PHOTOS = [
  IMAGES.wornCarpet,
  IMAGES.wuduNeglected,
  IMAGES.interiorSimple,
  IMAGES.mallPrayerBad,
  IMAGES.entranceSign,
];

function pick<T>(rng: () => number, list: readonly T[]): T {
  return list[Math.floor(rng() * list.length)] as T;
}

function generateForMosque(mosqueId: string, cleanliness: number, accessibility: number, count: number): Review[] {
  const rng = mulberry32(hashSeed(mosqueId));
  const reviews: Review[] = [];

  for (let i = 0; i < count; i += 1) {
    const author = USERS[Math.floor(rng() * USERS.length)] as (typeof USERS)[number];
    const cleanlinessScore = halfStep(cleanliness + (rng() - 0.5) * 1.4);
    const accessibilityScore = halfStep(accessibility + (rng() - 0.5) * 1.4);
    const overall = round1(cleanlinessScore * 0.6 + accessibilityScore * 0.4);

    const tone = overall >= 3.8 ? 'positive' : overall >= 2.8 ? 'neutral' : 'negative';
    const comment =
      tone === 'positive'
        ? pick(rng, POSITIVE_COMMENTS)
        : tone === 'neutral'
          ? pick(rng, NEUTRAL_COMMENTS)
          : pick(rng, NEGATIVE_COMMENTS);

    const daysAgo = Math.floor(rng() * 150) + i;
    const createdAt = new Date(BASE_TIME - daysAgo * 86_400_000).toISOString();
    const visitedAt = new Date(BASE_TIME - (daysAgo + Math.floor(rng() * 3)) * 86_400_000).toISOString();

    const withPhotos = tone === 'negative' ? rng() < 0.7 : rng() < 0.25;
    const photos = withPhotos ? [pick(rng, REVIEW_PHOTOS)] : [];

    reviews.push({
      id: `${mosqueId}-r${String(i + 1).padStart(3, '0')}`,
      mosqueId,
      authorId: author.id,
      authorName: author.name,
      authorRole: author.role,
      ratings: { overall, cleanliness: cleanlinessScore, accessibility: accessibilityScore },
      comment,
      photos,
      visitedAt,
      createdAt,
      helpfulCount: Math.floor(rng() * 42),
      status: rng() < 0.05 ? 'pending' : 'published',
    });
  }

  return reviews;
}

export const REVIEWS: Review[] = MOSQUES.flatMap((mosque) =>
  generateForMosque(
    mosque.id,
    mosque.ratings.cleanliness,
    mosque.ratings.accessibility,
    mosque.reviewCount,
  ),
).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

export function getReviewsByMosque(mosqueId: string): Review[] {
  return REVIEWS.filter((review) => review.mosqueId === mosqueId);
}

export function getLatestReviews(limit: number): Review[] {
  return REVIEWS.filter((review) => review.status === 'published').slice(0, limit);
}
