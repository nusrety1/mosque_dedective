/**
 * Namaz vakitleri — AlAdhan API (method=13, Diyanet İşleri Başkanlığı).
 * https://aladhan.com/prayer-times-api
 *
 * Vakitler hedef konumun saat diliminde döner. Cihaz farklı saat diliminde olsa bile
 * karşılaştırmalar hedef saat dilimine göre "günün saniyesi" üzerinden yapılır.
 */

export type PrayerKey = 'imsak' | 'gunes' | 'ogle' | 'ikindi' | 'aksam' | 'yatsi';

export const PRAYER_LABELS: Record<PrayerKey, string> = {
  imsak: 'İmsak',
  gunes: 'Güneş',
  ogle: 'Öğle',
  ikindi: 'İkindi',
  aksam: 'Akşam',
  yatsi: 'Yatsı',
};

/** Panelde gösterilen tüm satırlar (Güneş namaz vakti olmasa da ufuk bilgisi olarak gösterilir). */
const DISPLAY_ORDER: PrayerKey[] = ['imsak', 'gunes', 'ogle', 'ikindi', 'aksam', 'yatsi'];

/** Namaz vakti olarak sayılan ana vakitler (Güneş hariç). */
const PRAYER_KEYS: PrayerKey[] = ['imsak', 'ogle', 'ikindi', 'aksam', 'yatsi'];

/** AlAdhan timings anahtarları (Fajr yerine Diyanet uyumlu İmsak kullanılır). */
const TIMING_KEYS: Record<PrayerKey, string> = {
  imsak: 'Imsak',
  gunes: 'Sunrise',
  ogle: 'Dhuhr',
  ikindi: 'Asr',
  aksam: 'Maghrib',
  yatsi: 'Isha',
};

export interface PrayerEntry {
  key: PrayerKey;
  label: string;
  /** "HH:MM" biçiminde gösterim saati. */
  display: string;
}

export interface PrayerTimesData {
  timezone: string;
  yesterday: PrayerEntry[];
  today: PrayerEntry[];
  tomorrow: PrayerEntry[];
}

export interface PrayerMoment extends PrayerEntry {
  /** İlgili güne göre normalleştirilmiş "günün saniyesi" (dün negatif, yarın +86400). */
  secondsOfDay: number;
}

export interface PrayerState {
  current: PrayerMoment | null;
  next: PrayerMoment;
  secondsLeft: number;
}

interface AladhanResponse {
  code: number;
  status: string;
  data: {
    timings: Record<string, string>;
    date: { gregorian: { date: string } };
    meta: { timezone: string };
  };
}

const BASE_URL = 'https://api.aladhan.com/v1';
const DAY_SECONDS = 86_400;

async function requestTimings(
  endpoint: 'timings' | 'timingsByCity',
  params: Record<string, string>,
  date?: string,
): Promise<AladhanResponse['data']> {
  const query = new URLSearchParams(params).toString();
  const path = date ? `${BASE_URL}/${endpoint}/${date}` : `${BASE_URL}/${endpoint}`;
  const response = await fetch(`${path}?${query}`);
  if (!response.ok) {
    throw new Error(`Namaz vakitleri alınamadı (${response.status})`);
  }
  const json = (await response.json()) as AladhanResponse;
  if (json.code !== 200) {
    throw new Error('Namaz vakitleri alınamadı');
  }
  return json.data;
}

function parseTimings(timings: Record<string, string>): PrayerEntry[] {
  return DISPLAY_ORDER.map((key) => {
    const raw = timings[TIMING_KEYS[key]] ?? '--:--';
    // "05:23 (EET)" gibi saat dilimi soneklerini temizle.
    const display = raw.trim().split(/\s+/)[0];
    return { key, label: PRAYER_LABELS[key], display };
  });
}

/** "DD-MM-YYYY" biçimindeki tarihi gün farkı kadar kaydırır. */
function shiftDate(date: string, deltaDays: number): string {
  const [day, month, year] = date.split('-').map(Number);
  const value = new Date(Date.UTC(year, month - 1, day));
  value.setUTCDate(value.getUTCDate() + deltaDays);
  const dd = String(value.getUTCDate()).padStart(2, '0');
  const mm = String(value.getUTCMonth() + 1).padStart(2, '0');
  return `${dd}-${mm}-${value.getUTCFullYear()}`;
}

async function loadTimings(
  endpoint: 'timings' | 'timingsByCity',
  params: Record<string, string>,
): Promise<PrayerTimesData> {
  const today = await requestTimings(endpoint, params);
  const todayDate = today.date.gregorian.date;
  const [yesterday, tomorrow] = await Promise.all([
    requestTimings(endpoint, params, shiftDate(todayDate, -1)),
    requestTimings(endpoint, params, shiftDate(todayDate, 1)),
  ]);
  return {
    timezone: today.meta.timezone,
    yesterday: parseTimings(yesterday.timings),
    today: parseTimings(today.timings),
    tomorrow: parseTimings(tomorrow.timings),
  };
}

/** Cihaz konumuna göre namaz vakitlerini getirir. */
export function fetchPrayerTimes(lat: number, lng: number): Promise<PrayerTimesData> {
  return loadTimings('timings', {
    latitude: String(lat),
    longitude: String(lng),
    method: '13',
  });
}

/** Şehir adına göre namaz vakitlerini getirir (Türkiye). */
export function fetchPrayerTimesByCity(city: string): Promise<PrayerTimesData> {
  return loadTimings('timingsByCity', {
    city,
    country: 'Turkey',
    method: '13',
  });
}

/** Verilen saat dilimindeki "günün saniyesi" değerini döndürür. */
function secondsInTimeZone(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? '0');
  return read('hour') * 3600 + read('minute') * 60 + read('second');
}

function toSeconds(display: string): number {
  const [hour, minute] = display.split(':').map(Number);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return -1;
  return hour * 3600 + minute * 60;
}

/** Girilen/çıkan vakit ile sıradaki vakte kalan süreyi hesaplar. */
export function resolvePrayerState(data: PrayerTimesData, now: Date): PrayerState {
  const nowSeconds = secondsInTimeZone(now, data.timezone);

  const moments: PrayerMoment[] = [];
  const days: Array<{ entries: PrayerEntry[]; offset: number }> = [
    { entries: data.yesterday, offset: -DAY_SECONDS },
    { entries: data.today, offset: 0 },
    { entries: data.tomorrow, offset: DAY_SECONDS },
  ];
  for (const { entries, offset } of days) {
    for (const entry of entries) {
      if (!PRAYER_KEYS.includes(entry.key)) continue;
      const seconds = toSeconds(entry.display);
      if (seconds < 0) continue;
      moments.push({ ...entry, secondsOfDay: seconds + offset });
    }
  }
  moments.sort((a, b) => a.secondsOfDay - b.secondsOfDay);

  const next = moments.find((moment) => moment.secondsOfDay > nowSeconds) ?? moments[moments.length - 1];
  let current: PrayerMoment | null = null;
  for (const moment of moments) {
    if (moment.secondsOfDay <= nowSeconds) current = moment;
    else break;
  }

  return {
    current,
    next,
    secondsLeft: Math.max(0, next.secondsOfDay - nowSeconds),
  };
}

/** Kalan süreyi "2 sa 15 dk" / "15 dk 8 sn" / "8 sn" biçimine çevirir. */
export function formatCountdown(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remaining = seconds % 60;
  if (hours > 0) return `${hours} sa ${minutes} dk`;
  if (minutes > 0) return `${minutes} dk ${remaining} sn`;
  return `${remaining} sn`;
}
