import { useCallback, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useGeolocation } from '@/hooks/useGeolocation';
import { queryKeys } from '@/lib/queryKeys';
import { fetchPrayerTimes, fetchPrayerTimesByCity, type PrayerTimesData } from '@/lib/prayerTimes';

const CITY_STORAGE_KEY = 'mescid-dedektifi:prayer-city';

function readStoredCity(): string | null {
  try {
    return window.localStorage.getItem(CITY_STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Namaz vakitleri: varsayılan olarak cihaz konumu, kullanıcı isterse kaydedilmiş şehir.
 * İzin verilmezse varsayılan konum (İstanbul) kullanılır; şehir seçimi her zaman mümkündür.
 */
export function usePrayerTimes() {
  const [city, setCityState] = useState<string | null>(() => readStoredCity());
  const { coords, status } = useGeolocation({ enabled: !city });

  const setCity = useCallback((value: string | null) => {
    setCityState(value);
    try {
      if (value) window.localStorage.setItem(CITY_STORAGE_KEY, value);
      else window.localStorage.removeItem(CITY_STORAGE_KEY);
    } catch {
      /* yoksay */
    }
  }, []);

  const canFetch =
    Boolean(city) || status === 'granted' || status === 'denied' || status === 'unsupported';

  const query = useQuery<PrayerTimesData>({
    queryKey: queryKeys.prayerTimes(city ?? 'device', city ?? `${coords.lat},${coords.lng}`),
    queryFn: () => (city ? fetchPrayerTimesByCity(city) : fetchPrayerTimes(coords.lat, coords.lng)),
    enabled: canFetch,
    staleTime: 60 * 60 * 1000,
    refetchInterval: 60 * 60 * 1000,
  });

  const locationLabel = city ?? (status === 'granted' ? 'Konumum' : 'İstanbul');

  return {
    data: query.data ?? null,
    isLoading: !query.data && !query.error,
    isError: Boolean(query.error),
    city,
    setCity,
    locationLabel,
  };
}
