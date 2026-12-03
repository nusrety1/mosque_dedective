import { useEffect } from 'react';
import { applySeo, type SeoOptions } from '@/lib/seo';

/**
 * Sayfa bazlı meta etiketlerini (title, description, canonical, og/twitter, JSON-LD) uygular.
 * `deps` verilirse, sayfa verisi değiştiğinde etiketler yeniden yazılır (ör. mescid detayı).
 */
export function useSeo(options: SeoOptions, deps: unknown[] = []) {
  useEffect(() => {
    applySeo(options);
  }, deps);
}
