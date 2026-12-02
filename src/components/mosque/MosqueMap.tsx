import L from 'leaflet';
import { useEffect, useMemo, useRef } from 'react';
import { LocateFixed } from 'lucide-react';
import { MapContainer, Marker, Popup, TileLayer, useMap, CircleMarker } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { cn, formatRating, scoreTone, TONE_BG } from '@/lib/format';
import type { MosqueCardData } from '@/components/mosque/MosqueCard';

// Anahtar gerektirmeyen OpenStreetMap standart döşemeleri.
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkıcıları';

function createPin(color: string, active: boolean): L.DivIcon {
  const scale = active ? 1.15 : 1;
  return L.divIcon({
    className: 'mosque-pin-wrapper',
    html: `<div class="mosque-pin" style="background:${color};transform:rotate(45deg) scale(${scale})"><span>🕌</span></div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
    popupAnchor: [4, -32],
  });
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
 * Konum izni verilip gerçek konum çözüldüğünde haritayı kullanıcının
 * konumuna taşır. MapContainer'ın `center` değeri yalnızca ilk render'da
 * uygulandığı için bu geçiş ayrı bir bileşende ele alınır.
 */
function RecenterOnUser({ location }: { location: { lat: number; lng: number } | null }) {
  const map = useMap();
  const lat = location?.lat;
  const lng = location?.lng;
  useEffect(() => {
    if (lat == null || lng == null) return;
    map.flyTo([lat, lng], 15, { duration: 0.8 });
  }, [lat, lng, map]);
  return null;
}

/** Haritayı kullanıcının konumuna ölçekleyen buton. */
function LocateButton({ center }: { center: { lat: number; lng: number } }) {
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
      onClick={() => map.flyTo([center.lat, center.lng], 15, { duration: 0.8 })}
      aria-label="Konumuma git"
      title="Konumuma git"
      className="focus-ring absolute right-3 top-3 z-[500] grid h-10 w-10 place-items-center rounded-xl border border-navy-100 bg-white text-navy-700 shadow-soft transition-colors hover:bg-navy-50"
    >
      <LocateFixed className="h-5 w-5" />
    </button>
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
  className,
}: MosqueMapProps) {
  const points = useMemo(() => mosques.map((mosque) => mosque.point), [mosques]);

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
        <RecenterOnUser location={userLocation} />
        <FocusOnActive mosques={mosques} activeId={activeId} />
        <LocateButton center={userLocation ?? center} />
        {userLocation ? (
          <CircleMarker
            center={[userLocation.lat, userLocation.lng]}
            radius={8}
            pathOptions={{ color: '#1d4ed8', fillColor: '#3b82f6', fillOpacity: 0.45, weight: 2 }}
          >
            <Popup>Mevcut konumunuz</Popup>
          </CircleMarker>
        ) : null}
        {mosques.map((mosque) => (
          <Marker
            key={mosque.id}
            position={[mosque.point.lat, mosque.point.lng]}
            icon={createPin(
              {
                good: '#059669',
                mid: '#d97706',
                bad: '#e11d48',
              }[scoreTone(mosque.ratings.overall)],
              activeId === mosque.id,
            )}
            eventHandlers={{ click: () => onMarkerClick?.(mosque.id) }}
          >
            <Popup>
              <div className="min-w-52 max-w-64">
                <p className="text-sm font-bold text-navy-950">{mosque.name}</p>
                <p className="mt-0.5 text-xs text-navy-500">
                  {mosque.address.district} · {formatRating(mosque.ratings.overall)} / 5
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
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] rounded-xl border border-navy-100 bg-white/95 px-3 py-2 text-[11px] font-medium text-navy-600 shadow-soft">
        <span className="mr-2 inline-flex items-center gap-1">
          <span className={cn('h-2.5 w-2.5 rounded-full', TONE_BG.good)} /> İyi
        </span>
        <span className="mr-2 inline-flex items-center gap-1">
          <span className={cn('h-2.5 w-2.5 rounded-full', TONE_BG.mid)} /> Orta
        </span>
        <span className="inline-flex items-center gap-1">
          <span className={cn('h-2.5 w-2.5 rounded-full', TONE_BG.bad)} /> Yetersiz
        </span>
      </div>
    </div>
  );
}
