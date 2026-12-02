import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';
import '@/index.css';
import { AuthProvider } from '@/context/AuthContext';
import { router } from '@/router';

const CHUNK_RELOAD_KEY = 'mescid-dedektifi:chunk-reload';

/**
 * Sayfalar lazy (dinamik import) yüklenir. Yeni bir sürüm yayınlandığında, açık kalan
 * eski sayfa artık var olmayan chunk dosyalarını ister. Cloudflare Pages bu isteklere
 * 200 + index.html döndürdüğü için tarayıcı "Failed to fetch dynamically imported module"
 * hatası verir. Böyle bir durumda sayfayı bir kez yenileyip yeni sürüme geçiriyoruz.
 */
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) ?? 0);
  if (Date.now() - last < 10_000) return; // sonsuz yenileme döngüsünü engelle
  sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
  window.location.reload();
});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const container = document.getElementById('root');
if (!container) throw new Error('Kök eleman (#root) bulunamadı.');

createRoot(container).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
);
