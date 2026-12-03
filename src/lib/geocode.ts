/**
 * Adres <-> koordinat dönüşümleri.
 *
 * API anahtarı gerektirmeyen OpenStreetMap Nominatim servisi kullanılır.
 * Kullanım politikası gereği istekler seyrek tutulmalı (saniyede 1 istek).
 */

const NOMINATIM = 'https://nominatim.openstreetmap.org';

export interface GeocodeAddress {
  city: string;
  district: string;
  street: string;
}

export interface GeocodePoint {
  lat: number;
  lng: number;
}

interface NominatimAddress {
  province?: string;
  city?: string;
  state?: string;
  town?: string;
  county?: string;
  city_district?: string;
  district?: string;
  suburb?: string;
  neighbourhood?: string;
  road?: string;
  pedestrian?: string;
}

function pick(...values: Array<string | undefined>): string {
  for (const value of values) {
    if (value && value.trim().length > 0) return value.trim();
  }
  return '';
}

/** Koordinattan il / ilçe / cadde bilgisini çözer. Çözülemezse null döner. */
export async function reverseGeocode(lat: number, lng: number): Promise<GeocodeAddress | null> {
  try {
    const url = `${NOMINATIM}/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=tr`;
    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!response.ok) return null;
    const data = (await response.json()) as { address?: NominatimAddress };
    const address = data.address;
    if (!address) return null;
    return {
      city: pick(address.province, address.city, address.state, address.town),
      district: pick(
        address.county,
        address.city_district,
        address.district,
        address.suburb,
        address.town,
      ),
      street: pick(address.road, address.pedestrian, address.neighbourhood),
    };
  } catch {
    return null;
  }
}

/** Adres metnini koordinata çözer. Sonuç bulunamazsa null döner. */
export async function forwardGeocode(query: string): Promise<GeocodePoint | null> {
  const trimmed = query.trim();
  if (trimmed.length < 5) return null;
  try {
    const url = `${NOMINATIM}/search?format=jsonv2&limit=1&countrycodes=tr&accept-language=tr&q=${encodeURIComponent(trimmed)}`;
    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!response.ok) return null;
    const hits = (await response.json()) as Array<{ lat: string; lon: string }>;
    const hit = hits[0];
    if (!hit) return null;
    const lat = Number(hit.lat);
    const lng = Number(hit.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng };
  } catch {
    return null;
  }
}
