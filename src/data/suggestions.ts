import { MOSQUES } from '@/data/mosques';
import { USERS } from '@/data/users';
import type { Suggestion, SuggestionStatus, SuggestionType } from '@/types';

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

interface SuggestionTemplate {
  type: SuggestionType;
  title: string;
  body: string;
}

const TEMPLATES: SuggestionTemplate[] = [
  {
    type: 'cleaning',
    title: 'Temizlik sıklığı artırılsın',
    body: 'Yoğun saatlerde temizlik yapılmıyor. Öğle ve akşam vakitleri için ek personel talep ediyoruz.',
  },
  {
    type: 'cleaning',
    title: 'Halı yenilenmeli',
    body: 'Halılarda yırtık ve leke var. Namaz kılmak için uygun değil, değiştirilmesini talep ediyoruz.',
  },
  {
    type: 'maintenance',
    title: 'Havalandırma çalışmıyor',
    body: 'Klima ve havalandırma sistemi aylardır devre dışı. Yaz aylarında içeride durulmuyor.',
  },
  {
    type: 'maintenance',
    title: 'Abdesthane onarımı',
    body: 'Musluklardan biri akıyor ve zemin sürekli ıslak. Acil onarım gerekiyor.',
  },
  {
    type: 'signage',
    title: 'Yönlendirme tabelası eklenmeli',
    body: 'AVM içinde mescide giden yolda hiç tabela yok. Ziyaretçiler bulmakta zorlanıyor.',
  },
  {
    type: 'signage',
    title: 'Namaz vakitleri panosu',
    body: 'Girişte vakit bilgisi ve cemaat saati paylaşılmıyor. Bilgilendirme panosu talep ediyoruz.',
  },
  {
    type: 'repair',
    title: 'Kapı ve kilit tamiri',
    body: 'Giriş kapısı sürtüyor ve kilit zaman zaman çalışmıyor. Bakım gerekiyor.',
  },
  {
    type: 'logistics',
    title: 'Ayakkabı poşeti ve seccade',
    body: 'Yoğun günlerde seccade ve poşet yetmiyor. Stok takviyesi yapılmalı.',
  },
  {
    type: 'logistics',
    title: 'Kadın bölümü kapasitesi artırılsın',
    body: 'Kadın mescid bölümü çok küçük. Yoğun saatlerde yer bulunamıyor.',
  },
  {
    type: 'other',
    title: 'Kamera sistemi kurulmalı',
    body: 'Hırsızlık şikayetleri var. Güvenlik kamerası kurulmasını talep ediyoruz.',
  },
];

const STATUS_POOL: SuggestionStatus[] = ['open', 'open', 'open', 'planned', 'resolved'];

function generateForMosque(mosqueId: string, count: number): Suggestion[] {
  const rng = mulberry32(hashSeed(`${mosqueId}-sug`));
  const suggestions: Suggestion[] = [];

  for (let i = 0; i < count; i += 1) {
    const template = TEMPLATES[Math.floor(rng() * TEMPLATES.length)] as SuggestionTemplate;
    const author = USERS[Math.floor(rng() * USERS.length)] as (typeof USERS)[number];
    const daysAgo = Math.floor(rng() * 120) + i * 3;

    suggestions.push({
      id: `${mosqueId}-s${String(i + 1).padStart(2, '0')}`,
      mosqueId,
      authorId: author.id,
      authorName: author.name,
      type: template.type,
      title: template.title,
      body: template.body,
      status: STATUS_POOL[Math.floor(rng() * STATUS_POOL.length)] as SuggestionStatus,
      votes: Math.floor(rng() * 180) + 4,
      createdAt: new Date(BASE_TIME - daysAgo * 86_400_000).toISOString(),
    });
  }

  return suggestions;
}

export const SUGGESTIONS: Suggestion[] = MOSQUES.flatMap((mosque) =>
  generateForMosque(mosque.id, mosque.suggestionCount),
).sort((a, b) => b.votes - a.votes);

export function getSuggestionsByMosque(mosqueId: string): Suggestion[] {
  return SUGGESTIONS.filter((suggestion) => suggestion.mosqueId === mosqueId).sort(
    (a, b) => b.votes - a.votes,
  );
}
