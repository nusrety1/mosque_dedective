import { useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { List, MapPin, X } from 'lucide-react';
import { fetchMosquesPage, type MosqueFilters as Filters } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { MosqueMap } from '@/components/mosque/MosqueMap';
import { MosqueFilters } from '@/components/mosque/MosqueFilters';
import { MosqueListItem } from '@/components/mosque/MosqueListItem';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { MosqueCard } from '@/components/mosque/MosqueCard';
import { ButtonLink } from '@/components/ui/Button';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useSeo } from '@/hooks/useSeo';
import { formatDistance } from '@/lib/format';

const PAGE_SIZE = 12;

export function MapPage() {
  const [filters, setFilters] = useState<Filters>({ sort: 'distance_asc' });
  const [page, setPage] = useState(1);
  const [activeId, setActiveId] = useState<string | null>(null);
  const { coords, status } = useGeolocation();
  const userLocation = status === 'granted' ? coords : null;

  // Filtre değişince ilk sayfaya dön.
  useEffect(() => {
    setPage(1);
  }, [filters.query, filters.sort, filters.venueType, filters.placeType, filters.maxRating]);

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.mosques({ ...filters, page } as Record<string, unknown>),
    queryFn: () => fetchMosquesPage(filters, page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const active = useMemo(
    () => items.find((mosque) => mosque.id === activeId) ?? null,
    [items, activeId],
  );

  useSeo({
    title: 'Mescid haritası',
    description:
      'Yakınındaki mescidleri harita üzerinde gör; konum, adres ve topluluk puanlarına tek ekrandan ulaş.',
    path: '/map',
  });

  return (
    <div className="container-app py-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950">Harita</h1>
          <p className="mt-1 text-sm text-navy-500">
            {data ? `${total} mescid` : 'Mescidler yükleniyor'} · konum: {coords.label}
          </p>
        </div>
        <ButtonLink to="/mosques" variant="outline" size="sm">
          <List className="h-4 w-4" />
          Liste görünümü
        </ButtonLink>
      </div>

      <div className="grid gap-5 lg:grid-cols-[380px_1fr]">
        {/* Sol panel */}
        <div className="order-2 space-y-4 lg:order-1">
          <MosqueFilters value={filters} onChange={setFilters} />

          {active ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setActiveId(null)}
                aria-label="Seçimi kapat"
                className="focus-ring absolute right-2 top-2 z-10 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-navy-600 shadow-soft"
              >
                <X className="h-4 w-4" />
              </button>
              <MosqueCard mosque={active} />
            </div>
          ) : null}

          <div className="lg:max-h-[560px] lg:overflow-y-auto lg:pr-1">
            {isLoading ? (
              <div className="space-y-3">
                <CardSkeleton />
                <CardSkeleton />
              </div>
            ) : items.length === 0 ? (
              <EmptyState
                icon={MapPin}
                title="Sonuç bulunamadı"
                description="Filtreleri değiştirerek tekrar deneyin."
              />
            ) : (
              <ul className="space-y-2.5">
                {items.map((mosque) => (
                  <li key={mosque.id}>
                    <button
                      type="button"
                      onClick={() => setActiveId(mosque.id)}
                      className="focus-ring w-full rounded-2xl text-left"
                    >
                      <div
                        className={
                          activeId === mosque.id ? 'rounded-2xl ring-2 ring-brand-500/60' : 'rounded-2xl'
                        }
                      >
                        <MosqueListItem mosque={mosque} />
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Pagination page={page} pageCount={pageCount} onChange={setPage} />
        </div>

        {/* Harita */}
        <div className="order-1 lg:order-2 lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)]">
          <MosqueMap
            mosques={items}
            center={coords}
            userLocation={userLocation}
            zoom={11}
            activeId={activeId}
            onMarkerClick={setActiveId}
            fitBounds={!activeId && items.length > 0}
            className="h-[420px] w-full lg:h-full"
          />
          {active ? (
            <p className="mt-3 text-sm text-navy-500">
              <MapPin className="mr-1 inline h-3.5 w-3.5" />
              {active.name} · {formatDistance(active.distance)} uzaklıkta
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
