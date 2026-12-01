export type ImageSize =
  | 'square_hd'
  | 'square'
  | 'portrait_4_3'
  | 'portrait_16_9'
  | 'landscape_4_3'
  | 'landscape_16_9';

/**
 * Metinden görsel üreten servis için URL oluşturur.
 * Backend'e geçildiğinde bu katman gerçek medya CDN'i ile değiştirilecek.
 */
export function photo(prompt: string, size: ImageSize = 'landscape_4_3'): string {
  const encoded = encodeURIComponent(prompt);
  return `https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=${encoded}&image_size=${size}`;
}

export const IMAGES = {
  hero: photo(
    'istanbul skyline at dusk with historic mosque silhouettes and minarets, warm golden light, cinematic wide architectural photograph, ultra realistic',
    'landscape_16_9',
  ),
  exteriorHistoric: photo(
    'exterior of a historic ottoman mosque with stone facade and single minaret, clear sky, daytime, realistic architectural photography',
  ),
  exteriorModern: photo(
    'exterior of a modern minimalist neighborhood mosque, concrete and wood facade, glass entrance, daylight, realistic architecture photo',
  ),
  interiorPrayer: photo(
    'interior of a mosque prayer hall with clean green carpet and rows, marble columns, soft natural light, ultra realistic wide photo',
  ),
  interiorSimple: photo(
    'simple prayer room interior with plain carpet and plain walls, modest furniture, fluorescent lighting, realistic documentary photograph',
  ),
  wuduClean: photo(
    'clean marble ablution area with row of taps in a mosque, bright tiled interior, realistic photograph',
  ),
  wuduNeglected: photo(
    'neglected dirty ablution room with stained tiles and leaking tap, dim lighting, realistic documentary photograph',
  ),
  mallPrayerGood: photo(
    'tidy modern prayer room inside a shopping mall, minimalist design, clean carpet, soft lighting, realistic interior photograph',
  ),
  mallPrayerBad: photo(
    'small neglected prayer room inside a shopping mall, worn carpet, boxes in corner, harsh lighting, realistic documentary photograph',
  ),
  highwayMasjid: photo(
    'roadside rest stop mosque with small dome next to a parking area, daytime, realistic photograph',
  ),
  hospitalMasjid: photo(
    'small hospital prayer room with simple seating and clean floor, neutral color palette, realistic interior photograph',
  ),
  universityMasjid: photo(
    'university campus prayer hall with wooden panels and contemporary design, daylight from tall windows, realistic photograph',
  ),
  entranceSign: photo(
    'entrance door of a small prayer room with an informational sign, urban street context, daytime, realistic photograph',
  ),
  wornCarpet: photo(
    'close up of worn stained mosque carpet with visible tear, realistic documentary photograph',
  ),
} as const;
