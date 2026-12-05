import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_LOCATION } from '@/data/users';

export interface Coords {
  lat: number;
  lng: number;
  label: string;
}

export type GeolocationStatus = 'idle' | 'locating' | 'granted' | 'denied' | 'unsupported';

/**
 * Tarayıcı konumunu dener, izin verilmezse varsayılan konuma düşer.
 * `locate()` ile konum isteği manuel olarak tekrar tetiklenebilir
 * (haritadaki "konumuma git" butonu bunu kullanır).
 */
export function useGeolocation({ enabled = true }: { enabled?: boolean } = {}) {
  const [coords, setCoords] = useState<Coords>(DEFAULT_LOCATION);
  const [status, setStatus] = useState<GeolocationStatus>('idle');

  const locate = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('unsupported');
      return;
    }
    setStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          label: 'Mevcut konumunuz',
        });
        setStatus('granted');
      },
      () => {
        setCoords(DEFAULT_LOCATION);
        setStatus('denied');
      },
      { timeout: 8000, maximumAge: 300_000 },
    );
  }, []);

  useEffect(() => {
    if (!enabled) return;
    locate();
  }, [enabled, locate]);

  return { coords, status, locate };
}
