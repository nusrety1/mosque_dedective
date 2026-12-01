import { useEffect, useState } from 'react';
import { DEFAULT_LOCATION } from '@/data/users';

export interface Coords {
  lat: number;
  lng: number;
  label: string;
}

export type GeolocationStatus = 'idle' | 'locating' | 'granted' | 'denied' | 'unsupported';

/**
 * Tarayıcı konumunu dener, başarısız olursa varsayılan konuma düşer.
 * Gerçek konum izni senaryosu için hazır bir yapı; mock akışta varsayılan konum kullanılır.
 */
export function useGeolocation({ enabled = true }: { enabled?: boolean } = {}) {
  const [coords, setCoords] = useState<Coords>(DEFAULT_LOCATION);
  const [status, setStatus] = useState<GeolocationStatus>('idle');

  useEffect(() => {
    if (!enabled) return;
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
      { timeout: 5000, maximumAge: 300_000 },
    );
  }, []);

  return { coords, status };
}
