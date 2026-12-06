import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { CheckCircle2, Info, Loader2, LocateFixed, MapPin, Plus } from 'lucide-react';
import { submitMosque } from '@/lib/api';
import { forwardGeocode, reverseGeocode } from '@/lib/geocode';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useSeo } from '@/hooks/useSeo';
import { AuthGate } from '@/components/auth/AuthGate';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { AMENITY_ICONS } from '@/components/mosque/AmenityChips';
import { AMENITY_LABELS, PLACE_TYPE_LABELS, VENUE_TYPE_LABELS, cn } from '@/lib/format';
import type { MosqueAmenity, PlaceType, VenueType } from '@/types';

const PLACE_TYPES = Object.keys(PLACE_TYPE_LABELS) as PlaceType[];
const VENUE_TYPES = Object.keys(VENUE_TYPE_LABELS) as VenueType[];
const AMENITIES = Object.keys(AMENITY_LABELS) as MosqueAmenity[];

const PICK_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const PICK_ATTRIBUTION = '&copy; OpenStreetMap katkıcıları';

const PICK_PIN_ICON = L.divIcon({
  className: 'mosque-pin-wrapper',
  html: '<div class="mosque-pin" style="background:#059669"><span><img src="/logo-mark.svg" alt="" style="width:16px;height:16px" /></span></div>',
  iconSize: [34, 34],
  iconAnchor: [17, 34],
});

interface Point {
  lat: number;
  lng: number;
}

function PickHandler({ onPick }: { onPick: (point: Point) => void }) {
  useMapEvents({
    click(event) {
      onPick({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });
  return null;
}

/**
 * Adres alanlarından çözülen konuma haritayı taşır. `MapContainer`'ın `center`
 * değeri reaktif olmadığı için token değişiminde `flyTo` ile güncellenir.
 * Haritaya tıklanarak seçilen noktada harita zaten orada olduğundan token artmaz.
 */
function RecenterOnToken({ point, token }: { point: Point; token: number }) {
  const map = useMap();
  const { lat, lng } = point;
  useEffect(() => {
    if (token === 0) return;
    map.flyTo([lat, lng], Math.max(map.getZoom(), 15), { duration: 0.6 });
    // Yalnızca adres değişimlerinde tetiklenir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, map]);
  return null;
}

/** Konumu yeniden isteyen "konumumu bul" butonu (harita içi kontrol). */
function LocateControl({
  onLocate,
  locating,
}: {
  onLocate?: () => void;
  locating?: boolean;
}) {
  const map = useMap();
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    L.DomEvent.disableClickPropagation(el);
    L.DomEvent.disableScrollPropagation(el);
  }, []);

  return (
    <button
      ref={ref}
      type="button"
      onClick={() => {
        onLocate?.();
        map.closePopup();
      }}
      aria-label="Konumumu bul"
      title="Konumumu bul"
      className="focus-ring absolute right-2 top-2 z-[500] grid h-8 w-8 place-items-center rounded-lg border border-navy-100 bg-white text-navy-700 shadow-soft transition-colors hover:bg-navy-50"
    >
      {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
    </button>
  );
}

function LocationPicker({
  point,
  onPick,
  focusToken,
  onLocate,
  locating,
  className,
}: {
  point: Point;
  onPick: (point: Point) => void;
  focusToken: number;
  onLocate?: () => void;
  locating?: boolean;
  className?: string;
}) {
  return (
    <MapContainer
      center={[point.lat, point.lng]}
      zoom={15}
      scrollWheelZoom
      className={cn(
        'overflow-hidden rounded-2xl border border-navy-200',
        className ?? 'h-64 w-full',
      )}
    >
      <TileLayer url={PICK_TILE_URL} attribution={PICK_ATTRIBUTION} />
      <PickHandler onPick={onPick} />
      <RecenterOnToken point={point} token={focusToken} />
      <LocateControl onLocate={onLocate} locating={locating} />
      <Marker
        position={[point.lat, point.lng]}
        icon={PICK_PIN_ICON}
        draggable
        eventHandlers={{
          dragend: (event) => {
            const next = event.target.getLatLng();
            onPick({ lat: next.lat, lng: next.lng });
          },
        }}
      />
    </MapContainer>
  );
}

type AddressField = 'city' | 'district' | 'street';
type AddressState = Record<AddressField, string>;

const ADDRESS_FALLBACK: AddressState = { city: 'İstanbul', district: '', street: '' };

type AddressStatus = 'idle' | 'locating' | 'searching' | 'ready' | 'notfound';

const ADDRESS_HINTS: Record<AddressStatus, string> = {
  idle: 'Haritaya dokunarak veya adres alanlarını düzenleyerek konumu ayarla.',
  locating: 'Konumundan adres bilgisi alınıyor...',
  searching: 'Harita adrese göre güncelleniyor...',
  ready: 'Adres, haritadaki konumdan otomatik dolduruldu. Gerekirse düzenleyebilirsin.',
  notfound: 'Adres bulunamadı; alanları elle doldurabilirsin.',
};

const ADDRESS_STATUS_TONE: Record<AddressStatus, string> = {
  idle: 'text-navy-500',
  locating: 'text-sky-700',
  searching: 'text-sky-700',
  ready: 'text-brand-700',
  notfound: 'text-amber-700',
};

export function AddMosquePage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [placeType, setPlaceType] = useState<PlaceType>('masjid');
  const [venueType, setVenueType] = useState<VenueType>('mall');
  const [address, setAddress] = useState<AddressState>(ADDRESS_FALLBACK);
  const [description, setDescription] = useState('');
  const [directions, setDirections] = useState('');
  const [amenities, setAmenities] = useState<MosqueAmenity[]>([]);
  const [picked, setPicked] = useState<Point | null>(null);
  const [focusToken, setFocusToken] = useState(0);
  const [addressStatus, setAddressStatus] = useState<AddressStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const { coords, status: locationStatus, locate } = useGeolocation();

  const point: Point = picked ?? { lat: coords.lat, lng: coords.lng };

  // Konum bir kez çözüldükten sonra seçici haritayı açık tut; böylece
  // "konumumu bul" ile yeniden konum alınırken harita kaybolmaz.
  const [pickerReady, setPickerReady] = useState(false);
  useEffect(() => {
    if (locationStatus !== 'idle' && locationStatus !== 'locating') setPickerReady(true);
  }, [locationStatus]);

  const geocodeTimer = useRef<number | null>(null);
  const geocodeSeq = useRef(0);
  const initializedRef = useRef(false);
  const pendingLocate = useRef(false);

  useEffect(() => {
    return () => {
      if (geocodeTimer.current) window.clearTimeout(geocodeTimer.current);
    };
  }, []);

  /** Koordinattan adresi çözer ve alanları doldurur. */
  const applyReverseGeocode = async (target: Point) => {
    const seq = ++geocodeSeq.current;
    setAddressStatus('locating');
    const result = await reverseGeocode(target.lat, target.lng);
    if (seq !== geocodeSeq.current) return;
    if (!result || (!result.city && !result.district && !result.street)) {
      setAddressStatus('notfound');
      return;
    }
    setAddress((prev) => ({
      city: result.city || prev.city,
      district: result.district || prev.district,
      street: result.street || prev.street,
    }));
    setAddressStatus('ready');
  };

  /** Haritada seçilen noktayı kullan ve adresi buradan doldur. */
  const handlePick = (next: Point) => {
    setPicked(next);
    void applyReverseGeocode(next);
  };

  /** Adres alanı değişince haritayı (gecikmeli) adrese göre günceller. */
  const handleAddressChange = (field: AddressField, value: string) => {
    const next = { ...address, [field]: value };
    setAddress(next);
    if (geocodeTimer.current) window.clearTimeout(geocodeTimer.current);
    const query = [next.street, next.district, next.city, 'Türkiye'].filter(Boolean).join(', ');
    if (query.length < 6) {
      setAddressStatus('idle');
      return;
    }
    const seq = ++geocodeSeq.current;
    setAddressStatus('searching');
    geocodeTimer.current = window.setTimeout(async () => {
      const hit = await forwardGeocode(query);
      if (seq !== geocodeSeq.current) return;
      if (hit) {
        setPicked(hit);
        setFocusToken((token) => token + 1);
        setAddressStatus('ready');
      } else {
        setAddressStatus('notfound');
      }
    }, 900);
  };

  // Konum izni verildiğinde adresi kullanıcının konumundan otomatik doldur.
  useEffect(() => {
    if (initializedRef.current) return;
    if (locationStatus !== 'granted') return;
    initializedRef.current = true;
    void applyReverseGeocode({ lat: coords.lat, lng: coords.lng });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationStatus, coords.lat, coords.lng]);

  // "Konumumu bul" butonuna basıldığında güncel konumu nokta olarak uygula.
  useEffect(() => {
    if (!pendingLocate.current) return;
    if (locationStatus !== 'granted') return;
    pendingLocate.current = false;
    const next = { lat: coords.lat, lng: coords.lng };
    setPicked(next);
    void applyReverseGeocode(next);
    setFocusToken((token) => token + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationStatus, coords.lat, coords.lng]);

  const handleLocate = () => {
    pendingLocate.current = true;
    locate();
  };

  const mutation = useMutation({
    mutationFn: submitMosque,
    onSuccess: (result) => setSubmitted(result.name),
  });

  useSeo({
    title: 'Yeni mescid ekle',
    description: 'Bulunduğun konumdan adres bilgilerini otomatik doldurarak yeni bir mescid kaydı oluştur.',
    path: '/mosques/new',
    noindex: true,
  });

  const toggleAmenity = (amenity: MosqueAmenity) => {
    setAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((item) => item !== amenity) : [...prev, amenity],
    );
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 3) return setError('Mescid adı en az 3 karakter olmalı.');
    if (address.district.trim().length < 2) return setError('İlçe bilgisini girin.');
    if (address.street.trim().length < 3) return setError('Cadde / sokak bilgisini girin.');
    setError(null);
    mutation.mutate({
      name,
      placeType,
      venueType,
      city: address.city,
      district: address.district,
      street: address.street,
      description,
      directions,
      amenities,
      lat: point.lat,
      lng: point.lng,
    });
  };

  if (submitted) {
    return (
      <div className="container-app grid min-h-[70vh] place-items-center py-12">
        <div className="card w-full max-w-lg p-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-700">
            <CheckCircle2 className="h-7 w-7" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-navy-950">Talebin alındı</h1>
          <p className="mt-2 text-sm leading-relaxed text-navy-500">
            <strong className="text-navy-800">{submitted}</strong> kaydı incelemeye alındı. Doğrulandığında
            haritada yayınlanacak.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Button block onClick={() => navigate('/mosques')}>
              Mescidlere git
            </Button>
            <Button
              variant="outline"
              block
              onClick={() => {
                setSubmitted(null);
                setName('');
                setAddress(ADDRESS_FALLBACK);
                setDescription('');
                setDirections('');
                setAmenities([]);
                setPicked(null);
                setFocusToken(0);
                void applyReverseGeocode({ lat: coords.lat, lng: coords.lng });
              }}
            >
              Yeni kayıt ekle
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-app py-8">
      <div className="mx-auto w-full max-w-2xl">
        <Link to="/" className="text-sm font-semibold text-navy-500 hover:text-navy-800">
          ← Geri
        </Link>
        <h1 className="mt-3 font-display text-2xl font-extrabold text-navy-950 sm:text-3xl">
          Yeni mescid ekle
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-navy-500">
          Haritada olmayan bir namaz alanı mı gördün? Temel bilgileri gir, topluluk inceleyip doğrulasın.
        </p>

        <div className="mt-6">
          <AuthGate
            title="Mescid eklemek için giriş yap"
            description="Katkıların kaynağını belirtebilmek için kayıtlı olman gerekiyor. Kayıt opsiyoneldir."
          >
            <form onSubmit={handleSubmit} className="card space-y-5 p-5 sm:p-6">
              <Field label="Mescid adı">
                <Input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Örn. Forum İstanbul Mescit"
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Yapı türü">
                  <Select
                    value={placeType}
                    onChange={(event) => setPlaceType(event.target.value as PlaceType)}
                  >
                    {PLACE_TYPES.map((key) => (
                      <option key={key} value={key}>
                        {PLACE_TYPE_LABELS[key]}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Bulunduğu mekan">
                  <Select
                    value={venueType}
                    onChange={(event) => setVenueType(event.target.value as VenueType)}
                  >
                    {VENUE_TYPES.map((key) => (
                      <option key={key} value={key}>
                        {VENUE_TYPE_LABELS[key]}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <div className="space-y-3">
                <span className="block text-sm font-semibold text-navy-800">
                  Konumu haritada işaretle
                </span>
                <div className="grid gap-4 sm:grid-cols-2 sm:items-stretch">
                  <div className="space-y-4">
                    <Field label="Şehir">
                      <Input
                        value={address.city}
                        onChange={(event) => handleAddressChange('city', event.target.value)}
                      />
                    </Field>
                    <Field label="İlçe">
                      <Input
                        value={address.district}
                        onChange={(event) => handleAddressChange('district', event.target.value)}
                        placeholder="Örn. Bayrampaşa"
                      />
                    </Field>
                    <Field label="Cadde / Sokak">
                      <Input
                        value={address.street}
                        onChange={(event) => handleAddressChange('street', event.target.value)}
                        placeholder="Örn. Kocatepe Cd."
                      />
                    </Field>
                  </div>

                  {/* Harita, soldaki üç adres alanının yüksekliğine ve sütun genişliğinin yarısına oturur. */}
                  <div className="relative min-h-[13rem]">
                    {pickerReady ? (
                      <div className="absolute inset-0">
                        <LocationPicker
                          point={point}
                          onPick={handlePick}
                          focusToken={focusToken}
                          onLocate={handleLocate}
                          locating={locationStatus === 'locating'}
                          className="h-full w-full"
                        />
                      </div>
                    ) : (
                      <div className="absolute inset-0 grid place-items-center rounded-2xl border border-dashed border-navy-200 bg-navy-50 text-center text-xs text-navy-500">
                        Konum alınıyor...
                      </div>
                    )}
                    <span className="pointer-events-none absolute bottom-2 left-2 z-[1000] inline-flex items-center gap-1 rounded-md bg-white/90 px-2 py-0.5 font-mono text-[10px] text-navy-600 shadow-soft">
                      <MapPin className="h-3 w-3" />
                      {point.lat.toFixed(5)}, {point.lng.toFixed(5)}
                      {picked ? null : ' (konumunuz)'}
                    </span>
                  </div>
                </div>
                <p
                  className={cn(
                    'flex items-center gap-1.5 text-xs',
                    ADDRESS_STATUS_TONE[addressStatus],
                  )}
                >
                  {addressStatus === 'locating' || addressStatus === 'searching' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <MapPin className="h-3.5 w-3.5" />
                  )}
                  {ADDRESS_HINTS[addressStatus]}
                </p>
              </div>

              <Field
                label="Yol tarifi / nasıl bulunur?"
                hint="İnsanların konumdan çok nereye bakması gerektiğini yazın."
              >
                <Textarea
                  value={directions}
                  onChange={(event) => setDirections(event.target.value)}
                  placeholder="Örn. AVM'nin -1 katında, sinema yanındaki koridorda. Tabela yok; reyonun arkasından girilir."
                />
              </Field>

              <Field label="Açıklama" hint="Mescidin genel durumu hakkında kısa bir not.">
                <Textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Örn. Cemaati yoğun, temizliği iyi; cuma günleri erken doluyor."
                />
              </Field>

              <Field
                label="Olanaklar"
                hint="Mescidde bulunan imkânları işaretle; birden fazla seçebilirsin."
              >
                <div className="flex flex-wrap gap-2">
                  {AMENITIES.map((amenity) => {
                    const Icon = AMENITY_ICONS[amenity];
                    const selected = amenities.includes(amenity);
                    return (
                      <button
                        key={amenity}
                        type="button"
                        onClick={() => toggleAmenity(amenity)}
                        aria-pressed={selected}
                        className={cn(
                          'focus-ring inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
                          selected
                            ? 'border-brand-500 bg-brand-50 text-brand-700'
                            : 'border-navy-200 bg-white text-navy-600 hover:border-navy-300 hover:bg-navy-50',
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {AMENITY_LABELS[amenity]}
                      </button>
                    );
                  })}
                </div>
              </Field>

              {error ? <p className="text-sm font-medium text-rose-600">{error}</p> : null}

              <div className="flex items-start gap-2 rounded-2xl bg-sky-50 px-4 py-3 text-sm text-sky-800">
                <Info className="mt-0.5 h-4 w-4 shrink-0" />
                Eklenen kayıtlar önce inceleme kuyruğuna düşer; doğrulananlar haritada yayınlanır.
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <ButtonLink to="/" variant="ghost">
                  Vazgeç
                </ButtonLink>
                <Button type="submit" disabled={mutation.isPending}>
                  <Plus className="h-4 w-4" />
                  {mutation.isPending ? 'Gönderiliyor...' : 'Kaydı gönder'}
                </Button>
              </div>
            </form>
          </AuthGate>
        </div>
      </div>
    </div>
  );
}
