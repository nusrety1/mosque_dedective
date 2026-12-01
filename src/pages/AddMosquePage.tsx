import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet';
import { CheckCircle2, Info, MapPin, Plus } from 'lucide-react';
import { submitMosque } from '@/lib/api';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useGeolocation } from '@/hooks/useGeolocation';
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
  html: '<div class="mosque-pin" style="background:#059669"><span>🕌</span></div>',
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

function LocationPicker({ point, onPick }: { point: Point; onPick: (point: Point) => void }) {
  return (
    <MapContainer
      center={[point.lat, point.lng]}
      zoom={15}
      scrollWheelZoom
      className="h-64 w-full overflow-hidden rounded-2xl border border-navy-200"
    >
      <TileLayer url={PICK_TILE_URL} attribution={PICK_ATTRIBUTION} />
      <PickHandler onPick={onPick} />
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

export function AddMosquePage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [placeType, setPlaceType] = useState<PlaceType>('masjid');
  const [venueType, setVenueType] = useState<VenueType>('mall');
  const [city, setCity] = useState('İstanbul');
  const [district, setDistrict] = useState('');
  const [street, setStreet] = useState('');
  const [description, setDescription] = useState('');
  const [directions, setDirections] = useState('');
  const [amenities, setAmenities] = useState<MosqueAmenity[]>([]);
  const [picked, setPicked] = useState<Point | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const { coords, status: locationStatus } = useGeolocation();

  const point: Point = picked ?? { lat: coords.lat, lng: coords.lng };
  const locationReady = locationStatus !== 'idle' && locationStatus !== 'locating';

  const mutation = useMutation({
    mutationFn: submitMosque,
    onSuccess: (result) => setSubmitted(result.name),
  });

  const toggleAmenity = (amenity: MosqueAmenity) => {
    setAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((item) => item !== amenity) : [...prev, amenity],
    );
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 3) return setError('Mescid adı en az 3 karakter olmalı.');
    if (district.trim().length < 2) return setError('İlçe bilgisini girin.');
    if (street.trim().length < 3) return setError('Cadde / sokak bilgisini girin.');
    setError(null);
    mutation.mutate({
      name,
      placeType,
      venueType,
      city,
      district,
      street,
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
            <strong className="text-navy-800">{submitted}</strong> kaydı incelemeye alındı.
            {isSupabaseConfigured
              ? ' Doğrulandığında haritada yayınlanacak.'
              : ' (Demo sürümünde kalıcı kayıt yapılmaz.)'}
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
                setDistrict('');
                setStreet('');
                setDescription('');
                setDirections('');
                setAmenities([]);
                setPicked(null);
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

              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Şehir">
                  <Input value={city} onChange={(event) => setCity(event.target.value)} />
                </Field>
                <Field label="İlçe">
                  <Input
                    value={district}
                    onChange={(event) => setDistrict(event.target.value)}
                    placeholder="Örn. Bayrampaşa"
                  />
                </Field>
                <Field label="Cadde / Sokak">
                  <Input
                    value={street}
                    onChange={(event) => setStreet(event.target.value)}
                    placeholder="Örn. Kocatepe Cd."
                  />
                </Field>
              </div>

              <Field label="Açıklama" hint="Mescidin genel durumu hakkında kısa bir not.">
                <Textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Örn. Cemaati yoğun, temizliği iyi; cuma günleri erken doluyor."
                />
              </Field>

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

              <Field
                label="Konumu haritada işaretle"
                hint="Haritaya dokunarak mescidin tam yerini seç; iğneyi sürükleyerek de ayarlayabilirsin."
              >
                {locationReady ? (
                  <LocationPicker point={point} onPick={setPicked} />
                ) : (
                  <div className="grid h-64 w-full place-items-center rounded-2xl border border-dashed border-navy-200 bg-navy-50 text-sm text-navy-500">
                    Konum alınıyor...
                  </div>
                )}
                <p className="mt-2 flex items-center gap-1.5 font-mono text-xs text-navy-400">
                  <MapPin className="h-3.5 w-3.5" />
                  {point.lat.toFixed(5)}, {point.lng.toFixed(5)}
                  {picked ? null : ' (mevcut konumunuz)'}
                </p>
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
