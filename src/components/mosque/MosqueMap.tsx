import L from 'leaflet';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, LocateFixed } from 'lucide-react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents, CircleMarker } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { cn, formatRating, PLACE_TYPE_LABELS, scoreTone, TONE_BG } from '@/lib/format';
import type { MapViewport } from '@/lib/api';
import type { PlaceType } from '@/types';
import type { MosqueCardData } from '@/components/mosque/MosqueCard';

// Anahtar gerektirmeyen OpenStreetMap standart döşemeleri.
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkıcıları';

/**
 * Yer tipine göre pin içi simge. Cami (minareli), Mescid (kubbe) ve
 * Namaz Odası (kemer) birbirinden ayırt edilecek biçimde tasarlandı.
 */
const PLACE_GLYPH: Record<PlaceType, string> = {
  mosque:
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="1.6" y="8.6" width="2.6" height="10.4" rx="1.3"/><rect x="19.8" y="8.6" width="2.6" height="10.4" rx="1.3"/><path d="M12 3.2c2.2 1.9 3.4 3.5 3.4 5.4 0 .6-.2 1.1-.5 1.6H9.1c-.3-.5-.5-1-.5-1.6 0-1.9 1.2-3.5 3.4-5.4Z"/><path d="M5.2 19V13a4.2 4.2 0 0 1 4.2-4.2h5.2A4.2 4.2 0 0 1 18.8 13v6Z"/></svg>',
  masjid:
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3.4c2.6 2.2 4 4.1 4 6.3 0 .7-.2 1.3-.5 1.9h-7c-.3-.6-.5-1.2-.5-1.9 0-2.2 1.4-4.1 4-6.3Z"/><path d="M4.5 19v-4.6A5.4 5.4 0 0 1 9.9 9h4.2a5.4 5.4 0 0 1 5.4 5.4V19Z"/></svg>',
  prayer_room:
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 21V8.5a6 6 0 0 1 12 0V21h-3.2v-3.6a2.8 2.8 0 0 0-5.6 0V21Z"/><rect x="3.6" y="20" width="16.8" height="1.6" rx="0.8"/></svg>',
};

const TONE_COLOR = {
  good: '#059669',
  mid: '#d97706',
  bad: '#e11d48',
} as const;

function createPin(placeType: PlaceType, color: string, active: boolean): L.DivIcon {
  const scale = active ? 1.15 : 1;
  return L.divIcon({
    className: 'mosque-pin-wrapper',
    html: `<div class="mosque-pin" style="background:${color};transform:rotate(45deg) scale(${scale})"><span>${PLACE_GLYPH[placeType]}</span></div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
    popupAnchor: [4, -32],
  });
}

function createClusterIcon(count: number): L.DivIcon {
  const size = count < 10 ? 36 : count < 100 ? 44 : 52;
  return L.divIcon({
    className: 'mosque-cluster-wrapper',
    html: `<div class="mosque-cluster" style="width:${size}px;height:${size}px;font-size:${
      count < 100 ? 13 : 12
    }px">${count}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function MosquePopup({ mosque }: { mosque: MosqueCardData }) {
  return (
    <div className="min-w-52 max-w-64">
      <p className="text-sm font-bold text-navy-950">{mosque.name}</p>
      <p className="mt-0.5 text-xs text-navy-500">
        {PLACE_TYPE_LABELS[mosque.placeType]} · {mosque.address.district} ·{' '}
        {formatRating(mosque.ratings.overall)} / 5
      </p>
      {mosque.directions ? (
        <p className="mt-2 rounded-lg bg-navy-50 px-2 py-1.5 text-xs leading-snug text-navy-600">
          <span className="font-semibold text-navy-800">Nasıl bulunur: </span>
          {mosque.directions}
        </p>
      ) : null}
      <Link
        to={`/mosques/${mosque.slug}`}
        className="mt-2 inline-block rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white"
      >
        Detayı gör
      </Link>
    </div>
  );
}

interface ClusterItem {
  key: string;
  lat: number;
  lng: number;
  items: MosqueCardData[];
}

/**
 * Görünürdeki pin sayısını azaltmak için kayıtları geçerli yakınlaştırma
 * seviyesinde piksel tabanlı bir ızgaraya göre gruplar. Aynı hücreye düşen
 * mescidler tek bir küme işaretçisi olarak gösterilir.
 */
function buildClusters(
  mosques: MosqueCardData[],
  zoom: number,
  map: L.Map,
): ClusterItem[] {
  const CELL = 68;
  const groups = new Map<string, MosqueCardData[]>();
  for (const mosque of mosques) {
    const point = map.project([mosque.point.lat, mosque.point.lng], zoom);
    const key = `${Math.round(point.x / CELL)}:${Math.round(point.y / CELL)}`;
    const bucket = groups.get(key);
    if (bucket) bucket.push(mosque);
    else groups.set(key, [mosque]);
  }

  const clusters: ClusterItem[] = [];
  for (const [key, items] of groups) {
    if (items.length === 1) {
      clusters.push({ key, lat: items[0].point.lat, lng: items[0].point.lng, items });
      continue;
    }
    const lat = items.reduce((sum, m) => sum + m.point.lat, 0) / items.length;
    const lng = items.reduce((sum, m) => sum + m.point.lng, 0) / items.length;
    clusters.push({ key, lat, lng, items });
  }
  return clusters;
}

/**
 * Kümeleme + görünüm penceresi (viewport) kırpması uygulanmış işaretçi katmanı.
 * Etkin (seçili) mescid her zaman tekil pin olarak gösterilir ki listeden
 * seçildiğinde kümeye gizlenmesin.
 */
function ClusteredMarkers({
  mosques,
  activeId,
  onMarkerClick,
}: {
  mosques: MosqueCardData[];
  activeId?: string | null;
  onMarkerClick?: (id: string) => void;
}) {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  const [bounds, setBounds] = useState(() => map.getBounds());

  useMapEvents({
    zoomend: () => {
      setZoom(map.getZoom());
      setBounds(map.getBounds());
    },
    moveend: () => setBounds(map.getBounds()),
  });

  const clusters = useMemo(() => buildClusters(mosques, zoom, map), [mosques, zoom, map]);

  const visible = useMemo(() => {
    const padded = bounds.pad(0.25);
    return clusters.filter(
      (cluster) =>
        padded.contains([cluster.lat, cluster.lng]) ||
        cluster.items.some((mosque) => mosque.id === activeId),
    );
  }, [clusters, bounds, activeId]);

  return (
    <>
      {visible.map((cluster) => {
        if (cluster.items.length === 1) {
          const mosque = cluster.items[0];
          return (
            <Marker
              key={cluster.key}
              position={[mosque.point.lat, mosque.point.lng]}
              icon={createPin(
                mosque.placeType,
                TONE_COLOR[scoreTone(mosque.ratings.overall)],
                activeId === mosque.id,
              )}
              eventHandlers={{ click: () => onMarkerClick?.(mosque.id) }}
            >
              <Popup>
                <MosquePopup mosque={mosque} />
              </Popup>
            </Marker>
          );
        }
        return (
          <Marker
            key={cluster.key}
            position={[cluster.lat, cluster.lng]}
            icon={createClusterIcon(cluster.items.length)}
            eventHandlers={{
              click: () => map.flyTo([cluster.lat, cluster.lng], Math.min(zoom + 2, 18)),
            }}
          >
            <Popup>
              <div className="text-xs font-semibold text-navy-700">
                {cluster.items.length} mescid — yakınlaştırmak için tıkla
              </div>
            </Popup>
          </Marker>
        );
      })}
    </>
  );
}

function BoundsFitter({ points }: { points: Array<{ lat: number; lng: number }> }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) return;
    const bounds = L.latLngBounds(points.map((point) => [point.lat, point.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
  }, [map, points]);
  return null;
}

/** Sunucu tarafı küme özeti (map_mosques RPC'sinden gelir). */
interface ServerCluster {
  lat: number;
  lng: number;
  count: number;
}

/**
 * Sunucudan gelen işaretçileri çizer: tekil mescidler pin, kümeler yuvarlak
 * sayaç rozeti olarak gösterilir. Küme tıklanınca yakınlaştırılır; yeni
 * görünür alan `map_mosques` tarafından tekrar sorgulanır.
 */
function ServerMarkers({
  mosques,
  clusters,
  activeId,
  onMarkerClick,
}: {
  mosques: MosqueCardData[];
  clusters: ServerCluster[];
  activeId?: string | null;
  onMarkerClick?: (id: string) => void;
}) {
  const map = useMap();
  return (
    <>
      {clusters.map((cluster, index) => (
        <Marker
          key={`cluster-${index}`}
          position={[cluster.lat, cluster.lng]}
          icon={createClusterIcon(cluster.count)}
          eventHandlers={{
            click: () => map.flyTo([cluster.lat, cluster.lng], Math.min(map.getZoom() + 2, 18)),
          }}
        >
          <Popup>
            <div className="text-xs font-semibold text-navy-700">
              {cluster.count} mescid — yakınlaştırmak için tıkla
            </div>
          </Popup>
        </Marker>
      ))}
      {mosques.map((mosque) => (
        <Marker
          key={mosque.id}
          position={[mosque.point.lat, mosque.point.lng]}
          icon={createPin(
            mosque.placeType,
            TONE_COLOR[scoreTone(mosque.ratings.overall)],
            activeId === mosque.id,
          )}
          eventHandlers={{ click: () => onMarkerClick?.(mosque.id) }}
        >
          <Popup>
            <MosquePopup mosque={mosque} />
          </Popup>
        </Marker>
      ))}
    </>
  );
}

/**
 * Harita hareket ettiğinde görünür alanı (bbox) ve yakınlaştırma seviyesini
 * yukarı bildirir; böylece yalnızca ekrandaki kayıtlar sorgulanır.
 */
function ViewportReporter({ onChange }: { onChange: (viewport: MapViewport) => void }) {
  const map = useMap();
  useEffect(() => {
    const emit = () => {
      const bounds = map.getBounds();
      onChange({
        minLat: bounds.getSouth(),
        minLng: bounds.getWest(),
        maxLat: bounds.getNorth(),
        maxLng: bounds.getEast(),
        zoom: map.getZoom(),
      });
    };
    emit();
    map.on('moveend', emit);
    map.on('zoomend', emit);
    return () => {
      map.off('moveend', emit);
      map.off('zoomend', emit);
    };
  }, [map, onChange]);
  return null;
}

function FocusOnActive({
  mosques,
  activeId,
}: {
  mosques: MosqueCardData[];
  activeId?: string | null;
}) {
  const map = useMap();
  useEffect(() => {
    if (!activeId) return;
    const target = mosques.find((mosque) => mosque.id === activeId);
    if (!target) return;
    map.flyTo([target.point.lat, target.point.lng], Math.max(map.getZoom(), 15), { duration: 0.6 });
  }, [activeId, mosques, map]);
  return null;
}

/**
 * Konum çözüldüğünde haritayı kullanıcının konumuna taşır. MapContainer'ın
 * `center` değeri yalnızca ilk render'da uygulandığı için bu geçiş ayrı bir
 * bileşende ele alınır. `auto` false iken yalnızca kullanıcı "konumumu bul"
 * butonuna bastığında (`track` değişimi) odaklanır.
 */
function RecenterOnUser({
  location,
  track,
  auto,
}: {
  location: { lat: number; lng: number } | null;
  track: number;
  auto: boolean;
}) {
  const map = useMap();
  const lat = location?.lat;
  const lng = location?.lng;
  const autoDone = useRef(false);
  useEffect(() => {
    if (lat == null || lng == null) return;
    const manual = track > 0;
    if (manual) {
      // Butona basıldığında her zaman odaklan.
    } else if (auto && !autoDone.current) {
      autoDone.current = true;
    } else {
      return;
    }
    map.flyTo([lat, lng], Math.max(map.getZoom(), 14), { duration: 0.8 });
  }, [lat, lng, track, auto, map]);
  return null;
}

/** Konumu yeniden isteyip haritayı kullanıcıya odaklayan buton. */
function LocateButton({
  center,
  onLocate,
  locating = false,
}: {
  center: { lat: number; lng: number };
  onLocate?: () => void;
  locating?: boolean;
}) {
  const map = useMap();
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Butona yapılan tıklama/kaydırmanın haritaya yayılmasını engelle.
    L.DomEvent.disableClickPropagation(el);
    L.DomEvent.disableScrollPropagation(el);
  }, []);

  return (
    <button
      ref={ref}
      type="button"
      onClick={() => {
        onLocate?.();
        map.flyTo([center.lat, center.lng], Math.max(map.getZoom(), 15), { duration: 0.8 });
      }}
      aria-label="Konumumu bul"
      title="Konumumu bul"
      className="focus-ring absolute right-3 top-3 z-[500] grid h-10 w-10 place-items-center rounded-xl border border-navy-100 bg-white text-navy-700 shadow-soft transition-colors hover:bg-navy-50"
    >
      {locating ? (
        <Loader2 className="h-5 w-5 animate-spin" />
      ) : (
        <LocateFixed className="h-5 w-5" />
      )}
    </button>
  );
}

function MapLegend() {
  return (
    <div className="pointer-events-none absolute bottom-3 left-3 z-[400] space-y-1.5 rounded-xl border border-navy-100 bg-white/95 px-3 py-2 text-[11px] font-medium text-navy-600 shadow-soft">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {(['mosque', 'masjid', 'prayer_room'] as PlaceType[]).map((placeType) => (
          <span key={placeType} className="inline-flex items-center gap-1">
            <span
              className="inline-block h-3.5 w-3.5 text-navy-700 [&>svg]:h-3.5 [&>svg]:w-3.5"
              // eslint-disable-next-line react/no-danger
              dangerouslySetInnerHTML={{ __html: PLACE_GLYPH[placeType] }}
            />
            {PLACE_TYPE_LABELS[placeType]}
          </span>
        ))}
      </div>
      <div className="flex items-center gap-2 text-navy-500">
        <span className="inline-flex items-center gap-1">
          <span className={cn('h-2.5 w-2.5 rounded-full', TONE_BG.good)} /> İyi
        </span>
        <span className="inline-flex items-center gap-1">
          <span className={cn('h-2.5 w-2.5 rounded-full', TONE_BG.mid)} /> Orta
        </span>
        <span className="inline-flex items-center gap-1">
          <span className={cn('h-2.5 w-2.5 rounded-full', TONE_BG.bad)} /> Yetersiz
        </span>
        <span className="text-navy-400">(renk = puan)</span>
      </div>
    </div>
  );
}

interface MosqueMapProps {
  mosques: MosqueCardData[];
  center: { lat: number; lng: number };
  /** Kullanıcının gerçek konumu. Yalnızca konum izni verildiğinde dolu olur. */
  userLocation?: { lat: number; lng: number } | null;
  zoom?: number;
  activeId?: string | null;
  onMarkerClick?: (id: string) => void;
  fitBounds?: boolean;
  /** "Konumumu bul" butonuna basıldığında tetiklenir (konum yeniden istenir). */
  onLocate?: () => void;
  /** Konum isteği sürerken buton üzerinde yükleniyor durumu gösterilir. */
  locating?: boolean;
  /**
   * true ise kullanıcı konumu ilk çözüldüğünde harita otomatik olarak ona
   * odaklanır. Detay gibi haritanın odağının değişmemesi gereken sayfalarda
   * false verilir; buton yine çalışır.
   */
  autoRecenter?: boolean;
  /**
   * Sunucu tarafında hesaplanan kümeler. Verildiğinde istemci tarafı kümeleme
   * devre dışı kalır ve `mosques` doğrudan tekil pin olarak çizilir.
   */
  clusters?: ServerCluster[];
  /** Harita hareket ettiğinde görünür alan (bbox) + zoom bildirilir. */
  onViewportChange?: (viewport: MapViewport) => void;
  className?: string;
}

export function MosqueMap({
  mosques,
  center,
  userLocation = null,
  zoom = 12,
  activeId,
  onMarkerClick,
  fitBounds = false,
  onLocate,
  locating = false,
  autoRecenter = true,
  clusters,
  onViewportChange,
  className,
}: MosqueMapProps) {
  const [locateTrack, setLocateTrack] = useState(0);
  const points = useMemo(() => mosques.map((mosque) => mosque.point), [mosques]);

  // Etkin mescid, kümeleme dışında tutulur ve her zaman tekil pin gösterilir.
  const clusterInput = useMemo(
    () => (activeId ? mosques.filter((mosque) => mosque.id !== activeId) : mosques),
    [mosques, activeId],
  );
  const activeMosque = useMemo(
    () => mosques.find((mosque) => mosque.id === activeId) ?? null,
    [mosques, activeId],
  );

  return (
    <div className={cn('relative overflow-hidden rounded-2xl border border-navy-100', className)}>
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={zoom}
        scrollWheelZoom
        className="h-full w-full"
        style={{ minHeight: '100%' }}
      >
        <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
        {/* Kullanıcı konumu çözüldüyse ona odaklan; aksi halde tüm mescidlere sığdır. */}
        {fitBounds && !userLocation && !activeId ? <BoundsFitter points={points} /> : null}
        <RecenterOnUser location={userLocation} track={locateTrack} auto={autoRecenter} />
        <FocusOnActive mosques={mosques} activeId={activeId} />
        {onViewportChange ? <ViewportReporter onChange={onViewportChange} /> : null}
        <LocateButton
          center={userLocation ?? center}
          onLocate={() => {
            setLocateTrack((track) => track + 1);
            onLocate?.();
          }}
          locating={locating}
        />

        {clusters !== undefined ? (
          <ServerMarkers
            mosques={clusterInput}
            clusters={clusters}
            activeId={activeId}
            onMarkerClick={onMarkerClick}
          />
        ) : (
          <ClusteredMarkers
            mosques={clusterInput}
            activeId={activeId}
            onMarkerClick={onMarkerClick}
          />
        )}

        {activeMosque ? (
          <Marker
            position={[activeMosque.point.lat, activeMosque.point.lng]}
            icon={createPin(
              activeMosque.placeType,
              TONE_COLOR[scoreTone(activeMosque.ratings.overall)],
              true,
            )}
            zIndexOffset={1000}
            eventHandlers={{ click: () => onMarkerClick?.(activeMosque.id) }}
          >
            <Popup>
              <MosquePopup mosque={activeMosque} />
            </Popup>
          </Marker>
        ) : null}

        {userLocation ? (
          <CircleMarker
            center={[userLocation.lat, userLocation.lng]}
            radius={8}
            pathOptions={{ color: '#1d4ed8', fillColor: '#3b82f6', fillOpacity: 0.45, weight: 2 }}
          >
            <Popup>Mevcut konumunuz</Popup>
          </CircleMarker>
        ) : null}
      </MapContainer>

      <MapLegend />
    </div>
  );
}
