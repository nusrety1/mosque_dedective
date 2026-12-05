import { useCallback, useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { List, MapPin, X } from 'lucide-react';
import {
  fetchMapMosques,
  fetchMosques,
  type MapCluster,
  type MapMosqueMarker,
  type MapViewport,
  type MosqueFilters as Filters,
} from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { MosqueMap } from '@/components/mosque/MosqueMap';
import { MosqueFilters } from '@/components/mosque/MosqueFilters';
import { MosqueListItem } from '@/components/mosque/MosqueListItem';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { MosqueCard } from '@/components/mosque/MosqueCard';
import { ButtonLink } from '@/components/ui/Button';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useSeo } from '@/hooks/useSeo';
import { formatDistance, formatNumber } from '@/lib/format';

/** Kenar listesinde kullanıcıya en yakın N kayıt gösterilir. */
const LIST_LIMIT = 40;

export function MapPage() {
  const [filters, setFilters] = useState<Filters>({ sort: 'distance_asc' });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [viewport, setViewport] = useState<MapViewport | null>(null);
  const { coords, status, locate } = useGeolocation();
  const userLocation = status === 'granted' ? coords : null;

  // Kenar listesi: kullanıcıya en yakın kayıtlar (harita konumundan bağımsız).
  const { data: listData, isLoading: listLoading } = useQuery({
    queryKey: queryKeys.mosques({
      ...filters,
      lat: coords.lat,
      lng: coords.lng,
    } as Record<string, unknown>),
    queryFn: () => fetchMosques(filters, coords),
    placeholderData: keepPreviousData,
  });
  const listItems = useMemo(() => (listData ?? []).slice(0, LIST_LIMIT), [listData]);

  // Harita: yalnızca görünür alan (bbox) + zoom'a göre sorgulanır; kümeleme sunucuda.
  const { data: markers } = useQuery({
    queryKey: queryKeys.mapMosques(viewport, filters as Record<string, unknown>),
    queryFn: () => fetchMapMosques(viewport as MapViewport, filters, coords),
    enabled: viewport !== null,
    placeholderData: keepPreviousData,
  });

  const mapMosques = useMemo(
    () =>
      (markers ?? [])
        .filter((marker): marker is MapMosqueMarker => marker.type === 'mosque')
        .map((marker) => marker.mosque),
    [markers],
  );
  const mapClusters = useMemo(
    () =>
      (markers ?? [])
        .filter((marker): marker is MapCluster => marker.type === 'cluster')
        .map(({ lat, lng, count }) => ({ lat, lng, count })),
    [markers],
  );
  const totalInView = useMemo(
    () => mapMosques.length + mapClusters.reduce((sum, cluster) => sum + cluster.count, 0),
    [mapMosques, mapClusters],
  );

  const active = useMemo(() => {
    if (!activeId) return null;
    return (
      listItems.find((mosque) => mosque.id === activeId) ??
      mapMosques.find((mosque) => mosque.id === activeId) ??
      null
    );
  }, [activeId, listItems, mapMosques]);

  // Etkin mescid harita görünümünde yoksa (örn. listeden seçildi) haritaya eklenir.
  const mapMosquesWithActive = useMemo(() => {
    if (!active || mapMosques.some((mosque) => mosque.id === active.id)) return mapMosques;
    return [active, ...mapMosques];
  }, [mapMosques, active]);

  const handleViewportChange = useCallback((next: MapViewport) => setViewport(next), []);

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
            {markers ? `${formatNumber(totalInView)} mescid haritada` : 'Mescidler yükleniyor'} ·
            konum: {coords.label}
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
            {listLoading ? (
              <div className="space-y-3">
                <CardSkeleton />
                <CardSkeleton />
              </div>
            ) : listItems.length === 0 ? (
              <EmptyState
                icon={MapPin}
                title="Sonuç bulunamadı"
                description="Filtreleri değiştirerek tekrar deneyin."
              />
            ) : (
              <>
                <ul className="space-y-2.5">
                  {listItems.map((mosque) => (
                    <li key={mosque.id}>
                      <button
                        type="button"
                        onClick={() => setActiveId(mosque.id)}
                        className="focus-ring w-full rounded-2xl text-left"
                      >
                        <div
                          className={
                            activeId === mosque.id
                              ? 'rounded-2xl ring-2 ring-brand-500/60'
                              : 'rounded-2xl'
                          }
                        >
                          <MosqueListItem mosque={mosque} />
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
                {(listData?.length ?? 0) > listItems.length ? (
                  <p className="mt-3 text-center text-xs text-navy-500">
                    En yakın {formatNumber(listItems.length)} mescid gösteriliyor · haritada{' '}
                    {formatNumber(totalInView)} mescid var.
                  </p>
                ) : null}
              </>
            )}
          </div>
        </div>

        {/* Harita */}
        <div className="order-1 lg:order-2 lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)]">
          <MosqueMap
            mosques={mapMosquesWithActive}
            clusters={mapClusters}
            center={coords}
            userLocation={userLocation}
            zoom={12}
            activeId={activeId}
            onMarkerClick={setActiveId}
            onLocate={locate}
            locating={status === 'locating'}
            onViewportChange={handleViewportChange}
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
