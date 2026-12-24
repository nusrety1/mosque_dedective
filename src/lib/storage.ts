import { supabase } from '@/lib/supabase';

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

/**
 * Yorum fotoğrafını Supabase Storage'a yükler ve herkese açık URL'ini döndürür.
 */
export async function uploadReviewPhoto(file: File, userId: string): Promise<string> {
  const extension = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const path = `${userId}/${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage.from(REVIEW_PHOTO_BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type || undefined,
  });
  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from(REVIEW_PHOTO_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/** Kullanıcının yüklediği tüm yorum fotoğraflarını siler (hesap silme akışı). */
export async function deleteUserReviewPhotos(userId: string): Promise<void> {
  const bucket = supabase.storage.from(REVIEW_PHOTO_BUCKET);
  const failure = 'Fotoğrafların silinemedi. Lütfen tekrar dene.';

  // Silinenler listeden düştüğü için her turda ilk sayfa yeniden okunur.
  for (;;) {
    const { data: files, error: listError } = await bucket.list(userId, { limit: 100 });
    if (listError) throw new Error(failure);
    if (files.length === 0) return;

    const { data: removed, error } = await bucket.remove(files.map((file) => `${userId}/${file.name}`));
    if (error || removed.length === 0) throw new Error(failure);
  }
}

/**
 * Mescid fotoğrafını Supabase Storage'a yükler ve herkese açık URL'ini döndürür.
 * Yalnızca yönetici yükleyebilir (RLS).
 */
export async function uploadMosquePhoto(file: File): Promise<string> {
  const extension = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const path = `mosques/${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage.from(MOSQUE_PHOTO_BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type || undefined,
  });
  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from(MOSQUE_PHOTO_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
