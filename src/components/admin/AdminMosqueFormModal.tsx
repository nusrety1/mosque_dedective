import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ImagePlus, Loader2, Trash2, X } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import {
  deleteOutreachContact,
  fetchMosqueReviews,
  fetchOutreachContacts,
  updateAdminMosque,
  upsertOutreachContact,
  type AdminMosqueDraft,
  type OutreachOrgType,
} from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { TR_PROVINCES } from '@/data/provinces';
import {
  isAcceptedPhotoType,
  MAX_PHOTO_BYTES,
  uploadMosquePhoto,
} from '@/lib/storage';
import { AMENITY_LABELS, PLACE_TYPE_LABELS, VENUE_TYPE_LABELS, cn } from '@/lib/format';
import type { Mosque, MosqueAmenity, MosqueStatus, PlaceType, VenueType } from '@/types';

const AMENITY_OPTIONS = Object.keys(AMENITY_LABELS) as MosqueAmenity[];
const MAX_PHOTOS = 8;

/** Sorumlu kuruluş türünü mekânın bulunduğu yere göre tahmin eder. */
function orgTypeFor(venueType: VenueType): OutreachOrgType {
  switch (venueType) {
    case 'mall':
      return 'mall';
    case 'hospital':
      return 'hospital';
    case 'university':
      return 'university';
    default:
      return 'other';
  }
}

interface PhotoDraft {
  id: string;
  file: File;
  previewUrl: string;
}

interface AdminMosqueFormModalProps {
  mosque: Mosque;
  open: boolean;
  onClose: () => void;
}

/** Yöneticinin mescid bilgilerini ve fotoğraflarını düzenlediği form. */
export function AdminMosqueFormModal({ mosque, open, onClose }: AdminMosqueFormModalProps) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(mosque.name);
  const [placeType, setPlaceType] = useState<PlaceType>(mosque.placeType);
  const [venueType, setVenueType] = useState<VenueType>(mosque.venueType);
  const [status, setStatus] = useState<MosqueStatus>(mosque.status);
  const [city, setCity] = useState(mosque.address.city);
  const [district, setDistrict] = useState(mosque.address.district);
  const [street, setStreet] = useState(mosque.address.street);
  const [muftiCity, setMuftiCity] = useState(mosque.muftiCity ?? '');
  const [contactEmail, setContactEmail] = useState('');
  const [description, setDescription] = useState(mosque.description);
  const [directions, setDirections] = useState(mosque.directions);
  const [capacity, setCapacity] = useState(String(mosque.capacity));
  const [verified, setVerified] = useState(mosque.verified);
  const [amenities, setAmenities] = useState<MosqueAmenity[]>(mosque.amenities);
  const [photos, setPhotos] = useState<string[]>(mosque.photos);
  const [coverPhoto, setCoverPhoto] = useState<string>(mosque.coverPhoto ?? '');
  const [newPhotos, setNewPhotos] = useState<PhotoDraft[]>([]);
  const [lat, setLat] = useState(String(mosque.point.lat));
  const [lng, setLng] = useState(String(mosque.point.lng));
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cami olmayan mekânlarda (mescid, namaz odası) müftülük yerine mekâna özel
  // bir sorumlu kuruluş adresi girilebilir.
  const showContactEmail = placeType !== 'mosque';

  const { data: contacts } = useQuery({
    queryKey: queryKeys.adminOutreachContacts,
    queryFn: fetchOutreachContacts,
    enabled: open,
  });

  const venueContact =
    contacts?.find((contact) => contact.scope === 'venue' && contact.mosqueId === mosque.id) ?? null;

  // Vitrin görseli adayları: mescid fotoğrafları + yorumlardaki fotoğraflar.
  const { data: reviews } = useQuery({
    queryKey: queryKeys.reviews(mosque.id),
    queryFn: () => fetchMosqueReviews(mosque.id),
    enabled: open,
  });

  const coverCandidates = useMemo(() => {
    const list = [...photos, ...(reviews ?? []).flatMap((review) => review.photos)];
    return Array.from(new Set(list.filter(Boolean)));
  }, [photos, reviews]);

  // Mevcut sorumlu kuruluş adresi yüklendiğinde forma yansıt.
  useEffect(() => {
    setContactEmail(venueContact?.email ?? '');
  }, [venueContact?.id]);

  const mutation = useMutation({
    mutationFn: async (input: { draft: AdminMosqueDraft; contactEmail: string }) => {
      await updateAdminMosque(mosque.id, input.draft);
      // Sorumlu kuruluş adresi: girilirse bu mekân için müftülük yerine geçer.
      if (showContactEmail) {
        const email = input.contactEmail.trim();
        if (email) {
          await upsertOutreachContact({
            id: venueContact?.id,
            scope: 'venue',
            orgType: orgTypeFor(input.draft.venueType),
            email,
            mosqueId: mosque.id,
            label: input.draft.name,
            verified: true,
            active: true,
          });
        } else if (venueContact) {
          await deleteOutreachContact(venueContact.id);
        }
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'mosques'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminStats });
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminOutreachContacts });
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminOutreachStats });
      onClose();
    },
    onError: (cause) => setError(cause instanceof Error ? cause.message : 'Kaydedilemedi.'),
  });

  const toggleAmenity = (amenity: MosqueAmenity) => {
    setAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((item) => item !== amenity) : [...prev, amenity],
    );
  };

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const next: PhotoDraft[] = [];
    let message: string | null = null;
    for (const file of Array.from(fileList)) {
      if (photos.length + newPhotos.length + next.length >= MAX_PHOTOS) {
        message = `En fazla ${MAX_PHOTOS} fotoğraf eklenebilir.`;
        break;
      }
      if (!isAcceptedPhotoType(file)) {
        message = 'Yalnızca JPEG, PNG, WEBP veya HEIC görseller yüklenebilir.';
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        message = 'Her fotoğraf en fazla 5 MB olabilir.';
        continue;
      }
      next.push({ id: crypto.randomUUID(), file, previewUrl: URL.createObjectURL(file) });
    }
    if (next.length > 0) setNewPhotos((prev) => [...prev, ...next]);
    setError(message);
  };

  const removeNewPhoto = (id: string) => {
    setNewPhotos((prev) => {
      const target = prev.find((photo) => photo.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((photo) => photo.id !== id);
    });
  };

  const handleSubmit = async () => {
    if (name.trim().length < 3) {
      setError('Mescid adı en az 3 karakter olmalı.');
      return;
    }
    if (
      showContactEmail &&
      contactEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())
    ) {
      setError('Geçerli bir e-posta adresi girin.');
      return;
    }
    setError(null);
    try {
      let uploaded: string[] = [];
      if (newPhotos.length > 0) {
        setUploading(true);
        uploaded = await Promise.all(newPhotos.map((photo) => uploadMosquePhoto(photo.file)));
        setUploading(false);
      }
      mutation.mutate({
        draft: {
          name: name.trim(),
          placeType,
          venueType,
          status,
          city: city.trim(),
          district: district.trim(),
          street: street.trim(),
          muftiCity,
          description: description.trim(),
          directions: directions.trim(),
          amenities,
          photos: [...photos, ...uploaded],
          coverPhoto,
          capacity: Number(capacity) || 0,
          verified,
          lat: Number(lat),
          lng: Number(lng),
        },
        contactEmail,
      });
    } catch (cause) {
      setUploading(false);
      setError(cause instanceof Error ? cause.message : 'Fotoğraflar yüklenemedi.');
    }
  };

  const busy = uploading || mutation.isPending;

  return (
    <Modal open={open} onClose={onClose} title="Mescidi düzenle" description={mosque.name} size="lg">
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Mescid adı" className="sm:col-span-2">
            <Input value={name} onChange={(event) => setName(event.target.value)} />
          </Field>
          <Field label="Tür">
            <Select value={placeType} onChange={(event) => setPlaceType(event.target.value as PlaceType)}>
              {Object.entries(PLACE_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Bulunduğu yer">
            <Select value={venueType} onChange={(event) => setVenueType(event.target.value as VenueType)}>
              {Object.entries(VENUE_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Durum">
            <Select value={status} onChange={(event) => setStatus(event.target.value as MosqueStatus)}>
              <option value="open">Açık</option>
              <option value="restricted">Kısıtlı</option>
              <option value="closed">Kapalı</option>
            </Select>
          </Field>
          <Field label="Kapasite (kişi)">
            <Input
              type="number"
              min={0}
              value={capacity}
              onChange={(event) => setCapacity(event.target.value)}
            />
          </Field>
          <Field label="Şehir">
            <Input value={city} onChange={(event) => setCity(event.target.value)} />
          </Field>
          <Field label="İlçe">
            <Input value={district} onChange={(event) => setDistrict(event.target.value)} />
          </Field>
          <Field label="Müftülük (İl)" hint="Boş bırakılırsa şehre göre otomatik eşleşir.">
            <Select value={muftiCity} onChange={(event) => setMuftiCity(event.target.value)}>
              <option value="">Şehre göre otomatik</option>
              {TR_PROVINCES.map((province) => (
                <option key={province} value={province}>
                  {province}
                </option>
              ))}
            </Select>
          </Field>
          {showContactEmail ? (
            <Field
              label="Sorumlu kuruluş e-postası"
              hint="AVM yönetimi, mescid derneği/vakfı gibi sorumlu kuruluşun adresi. Girilirse bu mekân için müftülük yerine bu adrese gönderilir."
            >
              <Input
                type="email"
                value={contactEmail}
                onChange={(event) => setContactEmail(event.target.value)}
                placeholder="ornek@kurum.com"
                inputMode="email"
              />
            </Field>
          ) : null}
          <Field label="Mahalle / Sokak" className="sm:col-span-2">
            <Input value={street} onChange={(event) => setStreet(event.target.value)} />
          </Field>
          <Field label="Enlem" hint="Konum hatası varsa güncelleyin.">
            <Input value={lat} onChange={(event) => setLat(event.target.value)} inputMode="decimal" />
          </Field>
          <Field label="Boylam">
            <Input value={lng} onChange={(event) => setLng(event.target.value)} inputMode="decimal" />
          </Field>
          <Field label="Açıklama" className="sm:col-span-2">
            <Textarea value={description} onChange={(event) => setDescription(event.target.value)} />
          </Field>
          <Field label="Nasıl bulunur / yol tarifi" className="sm:col-span-2">
            <Textarea value={directions} onChange={(event) => setDirections(event.target.value)} />
          </Field>
        </div>

        <div className="space-y-2">
          <span className="block text-sm font-semibold text-navy-800">Olanaklar</span>
          <div className="flex flex-wrap gap-2">
            {AMENITY_OPTIONS.map((amenity) => {
              const active = amenities.includes(amenity);
              return (
                <button
                  key={amenity}
                  type="button"
                  onClick={() => toggleAmenity(amenity)}
                  className={cn(
                    'focus-ring rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
                    active
                      ? 'border-brand-200 bg-brand-50 text-brand-700'
                      : 'border-navy-200 bg-white text-navy-500 hover:border-navy-300',
                  )}
                >
                  {AMENITY_LABELS[amenity]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-navy-800">
            <input
              type="checkbox"
              checked={verified}
              onChange={(event) => setVerified(event.target.checked)}
              className="h-4 w-4 rounded border-navy-300"
            />
            Bilgileri doğrulandı olarak işaretle
          </label>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-navy-800">Fotoğraflar</span>
            <span className="text-xs text-navy-500">
              {photos.length + newPhotos.length}/{MAX_PHOTOS}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {photos.map((photo) => (
              <div key={photo} className="relative aspect-square overflow-hidden rounded-xl border border-navy-100">
                <img src={photo} alt="Mescid fotoğrafı" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setPhotos((prev) => prev.filter((item) => item !== photo))}
                  aria-label="Fotoğrafı kaldır"
                  className="focus-ring absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-rose-600/90 text-white transition-colors hover:bg-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            {newPhotos.map((photo) => (
              <div key={photo.id} className="relative aspect-square overflow-hidden rounded-xl border border-navy-100">
                <img src={photo.previewUrl} alt="Yüklenecek fotoğraf" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeNewPhoto(photo.id)}
                  aria-label="Fotoğrafı kaldır"
                  className="focus-ring absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-navy-950/70 text-white transition-colors hover:bg-navy-950"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
            {photos.length + newPhotos.length < MAX_PHOTOS ? (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="focus-ring flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-navy-200 text-navy-500 transition-colors hover:border-brand-300 hover:bg-brand-50/40 hover:text-brand-700"
              >
                <ImagePlus className="h-5 w-5" />
                <span className="text-xs font-semibold">Fotoğraf ekle</span>
              </button>
            ) : null}
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(event) => {
              handleFiles(event.target.files);
              event.target.value = '';
            }}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-navy-800">Vitrin görseli</span>
            <button
              type="button"
              onClick={() => setCoverPhoto('')}
              className="focus-ring rounded-full text-xs font-semibold text-brand-700 hover:text-brand-800"
            >
              Otomatik (rastgele)
            </button>
          </div>
          <p className="text-xs text-navy-500">
            Kartlarda ve vitrinde gösterilecek görsel. Boş bırakılırsa yorum fotoğraflarından rastgele seçilir.
          </p>
          {coverCandidates.length > 0 ? (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {coverCandidates.map((photo) => (
                <button
                  key={photo}
                  type="button"
                  onClick={() => setCoverPhoto(photo)}
                  aria-label="Vitrin görseli olarak seç"
                  className={cn(
                    'focus-ring relative aspect-square overflow-hidden rounded-xl border-2 transition-all',
                    coverPhoto === photo
                      ? 'border-brand-600 ring-2 ring-brand-200'
                      : 'border-transparent opacity-80 hover:opacity-100',
                  )}
                >
                  <img src={photo} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-navy-500">
              Seçilebilecek görsel yok. Fotoğraf ekleyin veya bir yorum fotoğrafı bekleyin.
            </p>
          )}
        </div>

        {error ? <p className="text-sm font-medium text-rose-600">{error}</p> : null}

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Vazgeç
          </Button>
          <Button onClick={handleSubmit} disabled={busy}>
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Fotoğraflar yükleniyor...
              </>
            ) : mutation.isPending ? (
              'Kaydediliyor...'
            ) : (
              'Kaydet'
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
