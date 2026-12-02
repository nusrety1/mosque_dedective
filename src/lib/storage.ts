import { isSupabaseConfigured, requireSupabase } from '@/lib/supabase';

/** Yorum fotoğraflarının tutulduğu Supabase Storage kovası. */
export const REVIEW_PHOTO_BUCKET = 'review-photos';
/** Mescid fotoğraflarının tutulduğu Supabase Storage kovası (yalnızca yönetici yazar). */
export const MOSQUE_PHOTO_BUCKET = 'mosque-photos';
/** Tek bir fotoğraf için üst sınır: 5 MB. */
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
/** Bir yoruma eklenebilecek en fazla fotoğraf sayısı. */
export const MAX_REVIEW_PHOTOS = 4;

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

/** Dosyanın kabul edilen bir görsel türü olup olmadığını döndürür. */
export function isAcceptedPhotoType(file: File): boolean {
  if (file.type) return ACCEPTED_TYPES.includes(file.type.toLowerCase());
  // Bazı tarayıcılar HEIC için type boş bırakır; uzantıdan kontrol et.
  return /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name);
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Fotoğraf okunamadı.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Yorum fotoğrafını Supabase Storage'a yükler ve herkese açık URL'ini döndürür.
 * Supabase yapılandırılmadığında (demo modu) dosyayı data URL olarak döndürür,
 * böylece yükleme olmadan da önizleme çalışır.
 */
export async function uploadReviewPhoto(file: File, userId: string): Promise<string> {
  if (!isSupabaseConfigured) {
    return readAsDataUrl(file);
  }

  const sb = requireSupabase();
  const extension = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const path = `${userId}/${crypto.randomUUID()}.${extension}`;

  const { error } = await sb.storage.from(REVIEW_PHOTO_BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type || undefined,
  });
  if (error) throw new Error(error.message);

  const { data } = sb.storage.from(REVIEW_PHOTO_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/**
 * Mescid fotoğrafını Supabase Storage'a yükler ve herkese açık URL'ini döndürür.
 * Yalnızca yönetici yükleyebilir (RLS). Demo modunda dosyayı data URL olarak döndürür.
 */
export async function uploadMosquePhoto(file: File): Promise<string> {
  if (!isSupabaseConfigured) {
    return readAsDataUrl(file);
  }

  const sb = requireSupabase();
  const extension = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const path = `mosques/${crypto.randomUUID()}.${extension}`;

  const { error } = await sb.storage.from(MOSQUE_PHOTO_BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type || undefined,
  });
  if (error) throw new Error(error.message);

  const { data } = sb.storage.from(MOSQUE_PHOTO_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
