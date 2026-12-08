import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  ChevronRight,
  Compass,
  Lightbulb,
  MapPin,
  MessageSquarePlus,
  PenLine,
  Share2,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import { fetchMosqueBySlug, fetchMosqueReviews, fetchMosqueSuggestions } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { useSeo } from '@/hooks/useSeo';
import { useGeolocation } from '@/hooks/useGeolocation';
import {
  buildBreadcrumbJsonLd,
  buildMosqueJsonLd,
  mosqueTitle,
  SITE_DESCRIPTION,
} from '@/lib/seo';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Stars } from '@/components/ui/RatingStars';
import { ScorePill } from '@/components/ui/ScorePill';
import { Tabs } from '@/components/ui/Tabs';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ImageLightbox } from '@/components/ui/ImageLightbox';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { RatingBar } from '@/components/mosque/RatingBar';
import { AmenityChips } from '@/components/mosque/AmenityChips';
import { MosqueMap } from '@/components/mosque/MosqueMap';
import { ReviewCard } from '@/components/mosque/ReviewCard';
import { SuggestionCard } from '@/components/mosque/SuggestionCard';
import { ReviewFormModal } from '@/components/forms/ReviewFormModal';
import { SuggestionFormModal } from '@/components/forms/SuggestionFormModal';
import { AuthGate } from '@/components/auth/AuthGate';
import {
  cn,
  formatDistance,
  formatNumber,
  PLACE_TYPE_LABELS,
  VENUE_TYPE_LABELS,
} from '@/lib/format';
import type { Review, Suggestion } from '@/types';

type TabValue = 'overview' | 'reviews' | 'suggestions' | 'location';

export function MosqueDetailPage() {
  const { slug = '' } = useParams();
  const queryClient = useQueryClient();
  const { coords: userCoords, status: locationStatus, locate } = useGeolocation();
  const [tab, setTab] = useState<TabValue>('overview');
  const [activePhoto, setActivePhoto] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [reviewModal, setReviewModal] = useState(false);
  const [suggestionModal, setSuggestionModal] = useState(false);
  const [newReviews, setNewReviews] = useState<Review[]>([]);
  const [newSuggestions, setNewSuggestions] = useState<Suggestion[]>([]);

  const { data: mosque, isLoading } = useQuery({
    queryKey: queryKeys.mosque(slug),
    queryFn: () => fetchMosqueBySlug(slug),
    enabled: Boolean(slug),
  });

  const mosqueId = mosque?.id ?? '';

  const { data: reviews } = useQuery({
    queryKey: queryKeys.reviews(mosqueId),
    queryFn: () => fetchMosqueReviews(mosqueId),
    enabled: Boolean(mosqueId),
  });

  const { data: suggestions } = useQuery({
    queryKey: queryKeys.suggestions(mosqueId),
    queryFn: () => fetchMosqueSuggestions(mosqueId),
    enabled: Boolean(mosqueId),
  });

  // Kapak + mescid fotoğrafları + yorumlardaki fotoğraflar tek galeride birleşir.
  const galleryPhotos = useMemo(() => {
    const list = [
      ...(mosque?.coverPhoto ? [mosque.coverPhoto] : []),
      ...(mosque?.photos ?? []),
      ...newReviews.flatMap((review) => review.photos),
      ...(reviews ?? []).flatMap((review) => review.photos),
    ];
    return Array.from(new Set(list.filter(Boolean)));
  }, [mosque, reviews, newReviews]);

  // Farklı bir mescide geçildiğinde galeri seçimini başa al.
  useEffect(() => {
    setActivePhoto(0);
  }, [slug]);

  // Arama sonuçları için "«Mescid adı» — ilçe, il" başlığı ve zengin sonuç şeması.
  useSeo(
    {
      title: mosque ? mosqueTitle(mosque) : 'Mescid',
      description: mosque
        ? mosque.description || mosque.directions || SITE_DESCRIPTION
        : SITE_DESCRIPTION,
      path: `/mosques/${slug}`,
      noindex: !isLoading && !mosque,
      image: mosque?.coverPhoto ?? mosque?.photos[0],
      jsonLd: mosque
        ? [
            buildMosqueJsonLd(mosque),
            buildBreadcrumbJsonLd([
              { name: 'Ana sayfa', path: '/' },
              { name: 'Mescidler', path: '/mosques' },
              { name: mosque.name, path: `/mosques/${mosque.slug}` },
            ]),
          ]
        : [],
    },
    [slug, mosque],
  );

  if (isLoading) {
    return (
      <div className="container-app space-y-4 py-8">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (!mosque) {
    return (
      <div className="container-app py-16">
        <EmptyState
          icon={Building2}
          title="Mescid bulunamadı"
          description="Aradığınız kayıt kaldırılmış veya adres hatalı olabilir."
          action={
            <Link to="/mosques" className="text-sm font-semibold text-brand-700">
              Tüm mescidlere dön →
            </Link>
          }
        />
      </div>
    );
  }

  const allReviews = [...newReviews, ...(reviews ?? [])];
  const allSuggestions = [...newSuggestions, ...(suggestions ?? [])];
  const TrendIcon = mosque.trend >= 0 ? TrendingUp : TrendingDown;

  const tabs = [
    { value: 'overview' as const, label: 'Genel Bakış' },
    { value: 'reviews' as const, label: 'Yorumlar', count: allReviews.length },
    { value: 'suggestions' as const, label: 'Öneriler', count: allSuggestions.length },
    { value: 'location' as const, label: 'Konum' },
  ];

  return (
    <div className="container-app py-6">
      <Link
        to="/mosques"
        className="focus-ring inline-flex items-center gap-1.5 rounded-full text-sm font-semibold text-navy-600 transition-colors hover:text-navy-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Mescidler
      </Link>

      {/* Başlık */}
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={mosque.venueType === 'mall' ? 'warn' : 'neutral'}>
              {VENUE_TYPE_LABELS[mosque.venueType]}
            </Badge>
            <Badge tone="neutral">{PLACE_TYPE_LABELS[mosque.placeType]}</Badge>
            {mosque.verified ? (
              <Badge tone="brand">
                <BadgeCheck className="h-3.5 w-3.5" />
                Doğrulanmış
              </Badge>
            ) : null}
            {mosque.status !== 'open' ? (
              <Badge tone="danger">{mosque.status === 'closed' ? 'Kapalı' : 'Kısıtlı erişim'}</Badge>
            ) : null}
          </div>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-navy-950 sm:text-3xl">
            {mosque.name}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-navy-500">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {mosque.address.street}, {mosque.address.district} / {mosque.address.city}
            </span>
            <span className="inline-flex items-center gap-1 text-brand-700">
              {formatDistance(mosque.distance)} uzaklıkta
            </span>
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setTab('location')}>
            <MapPin className="h-4 w-4" />
            Konum
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void navigator.clipboard?.writeText(window.location.href);
            }}
          >
            <Share2 className="h-4 w-4" />
            Paylaş
          </Button>
        </div>
      </div>

      {/* Puan paneli + galeri */}
      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label="Görseli büyüt"
            className="focus-ring group block w-full cursor-zoom-in overflow-hidden rounded-3xl border border-navy-100 bg-navy-100"
          >
            <img
              src={galleryPhotos[activePhoto]}
              alt={mosque.name}
              className="h-64 w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] sm:h-80"
            />
          </button>
          {galleryPhotos.length > 1 ? (
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {galleryPhotos.map((photo, index) => (
                <button
                  key={photo}
                  type="button"
                  onClick={() => setActivePhoto(index)}
                  className={cn(
                    'focus-ring h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all',
                    index === activePhoto ? 'border-brand-600' : 'border-transparent opacity-70 hover:opacity-100',
                  )}
                >
                  <img src={photo} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="card space-y-5 p-5">
          <div className="flex items-center gap-4">
            <ScorePill score={mosque.ratings.overall} size="lg" />
            <div>
              <Stars value={mosque.ratings.overall} size="md" />
              <p className="mt-1 text-sm text-navy-500">
                {formatNumber(allReviews.length)} yorum · {formatNumber(mosque.suggestionCount)} öneri
              </p>
              <p
                className={cn(
                  'mt-1 inline-flex items-center gap-1 text-xs font-semibold',
                  mosque.trend >= 0 ? 'text-brand-700' : 'text-rose-600',
                )}
              >
                <TrendIcon className="h-3.5 w-3.5" />
                Son 30 gün: {mosque.trend >= 0 ? '+' : ''}
                {mosque.trend.toFixed(1)}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <RatingBar label="Temizlik" value={mosque.ratings.cleanliness} />
            <RatingBar label="Ulaşım / erişim" value={mosque.ratings.accessibility} />
            <RatingBar label="Genel memnuniyet" value={mosque.ratings.overall} />
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-navy-100 pt-4 text-sm">
            <div>
              <p className="text-xs text-navy-500">Kapasite</p>
              <p className="mt-0.5 inline-flex items-center gap-1 font-bold text-navy-900">
                <Users className="h-3.5 w-3.5 text-navy-400" />
                {formatNumber(mosque.capacity)} kişi
              </p>
            </div>
            <div>
              <p className="text-xs text-navy-500">Durum</p>
              <p className="mt-0.5 font-bold text-navy-900">
                {mosque.status === 'open' ? 'Açık' : mosque.status === 'closed' ? 'Kapalı' : 'Kısıtlı'}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 border-t border-navy-100 pt-4">
            <Button block onClick={() => setReviewModal(true)}>
              <PenLine className="h-4 w-4" />
              Değerlendirme yaz
            </Button>
            <Button variant="outline" block onClick={() => setSuggestionModal(true)}>
              <Lightbulb className="h-4 w-4" />
              Öneri gönder
            </Button>
          </div>
        </div>
      </div>

      {/* Sekmeler */}
      <div className="mt-8">
        <Tabs items={tabs} value={tab} onChange={setTab} className="max-w-xl" />
      </div>

      <div className="mt-6">
        {tab === 'overview' ? (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <div className="card p-5">
                <h2 className="text-base font-bold text-navy-950">Hakkında</h2>
                <p className="mt-2 text-sm leading-relaxed text-navy-600">{mosque.description}</p>
              </div>

              <div className="card p-5">
                <h2 className="flex items-center gap-2 text-base font-bold text-navy-950">
                  <Compass className="h-4 w-4 text-brand-600" />
                  Nasıl bulunur?
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-navy-600">
                  {mosque.directions || 'Bu mescid için henüz konum tarifi eklenmemiş.'}
                </p>
              </div>

              <div className="card p-5">
                <h2 className="text-base font-bold text-navy-950">Mevcut olanaklar</h2>
                <AmenityChips amenities={mosque.amenities} className="mt-3" />
              </div>

              <div className="card p-5">
                <SectionHeading
                  title="Öne çıkan öneriler"
                  description="En çok destek gören talepler."
                  className="mb-3"
                />
                <div className="space-y-3">
                  {allSuggestions.slice(0, 3).map((suggestion) => (
                    <SuggestionCard key={suggestion.id} suggestion={suggestion} />
                  ))}
                  {allSuggestions.length === 0 ? (
                    <p className="text-sm text-navy-500">Henüz öneri eklenmemiş. İlk öneriyi sen gönder.</p>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="card p-5">
                <h2 className="text-base font-bold text-navy-950">Puan dağılımı</h2>
                <div className="mt-3 space-y-3">
                  {[
                    { label: 'Temizlik', value: mosque.ratings.cleanliness },
                    { label: 'Ulaşım', value: mosque.ratings.accessibility },
                  ].map((item) => {
                    const percent = (item.value / 5) * 100;
                    return (
                      <div key={item.label}>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-navy-600">{item.label}</span>
                          <span className="font-bold tabular-nums text-navy-900">
                            {item.value.toFixed(1)}
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-navy-100">
                          <div className="h-full rounded-full bg-navy-800" style={{ width: `${percent}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="card p-5">
                <h2 className="text-base font-bold text-navy-950">Katkı yap</h2>
                <div className="mt-3 flex flex-col gap-2">
                  <Button block onClick={() => setReviewModal(true)}>
                    <PenLine className="h-4 w-4" />
                    Değerlendirme yaz
                  </Button>
                  <p className="text-center text-xs text-navy-500">
                    Giriş yapmadan anonim değerlendirme yapabilirsin.
                  </p>
                  <AuthGate
                    title="Öneri için oturum gerekli"
                    description="Önerilerde bulunmak için hızlıca kayıt olabilir veya giriş yapabilirsin."
                  >
                    <Button variant="outline" block onClick={() => setSuggestionModal(true)}>
                      <Lightbulb className="h-4 w-4" />
                      Öneri gönder
                    </Button>
                  </AuthGate>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {tab === 'reviews' ? (
          <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <div className="space-y-4">
              <SectionHeading
                title={`${allReviews.length} değerlendirme`}
                description="Topluluk deneyimleri, en yeniden eskiye."
                icon={<MessageSquarePlus className="h-5 w-5 text-brand-600" />}
              />
              {allReviews.length === 0 ? (
                <EmptyState
                  icon={MessageSquarePlus}
                  title="Henüz yorum yok"
                  description="İlk değerlendirmeyi sen yazarak topluluğa katkı sağla."
                />
              ) : (
                <div className="space-y-3">
                  {allReviews.map((review) => (
                    <ReviewCard key={review.id} review={review} />
                  ))}
                </div>
              )}
            </div>
            <div className="lg:sticky lg:top-20 lg:self-start">
              <div className="card p-5">
                <h3 className="text-base font-bold text-navy-950">Değerlendirmen değerli</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-navy-500">
                  Gözlemlerin, yönetimlerin harekete geçmesi için en güçlü aracımız.
                </p>
                <div className="mt-4">
                  <Button block onClick={() => setReviewModal(true)}>
                    <PenLine className="h-4 w-4" />
                    Yorum yaz
                  </Button>
                  <p className="mt-2 text-center text-xs text-navy-500">
                    Giriş yapmadan da anonim olarak değerlendirebilirsin.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {tab === 'suggestions' ? (
          <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <div className="space-y-4">
              <SectionHeading
                title={`${allSuggestions.length} öneri`}
                description="En çok desteklenen talepler önce görünür."
                icon={<Lightbulb className="h-5 w-5 text-amber-500" />}
              />
              {allSuggestions.length === 0 ? (
                <EmptyState
                  icon={Lightbulb}
                  title="Henüz öneri yok"
                  description="Temizlik, bakım veya tabela talebini ileterek ilk adımı at."
                />
              ) : (
                <div className="space-y-3">
                  {allSuggestions.map((suggestion) => (
                    <SuggestionCard key={suggestion.id} suggestion={suggestion} />
                  ))}
                </div>
              )}
            </div>
            <div className="lg:sticky lg:top-20 lg:self-start">
              <div className="card p-5">
                <h3 className="text-base font-bold text-navy-950">Talep oluştur</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-navy-500">
                  Eksikleri somut talebe dönüştür. Destek arttıkça öncelik sırası da yükselir.
                </p>
                <div className="mt-4">
                  <AuthGate
                    title="Öneri göndermek için giriş yap"
                    description="Topluluk desteğiyle talepleri görünür kılıyoruz."
                  >
                    <Button variant="secondary" block onClick={() => setSuggestionModal(true)}>
                      <Lightbulb className="h-4 w-4" />
                      Öneri gönder
                    </Button>
                  </AuthGate>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {tab === 'location' ? (
          <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <MosqueMap
              mosques={[mosque]}
              center={mosque.point}
              userLocation={locationStatus === 'granted' ? userCoords : null}
              zoom={16}
              onLocate={locate}
              locating={locationStatus === 'locating'}
              autoRecenter={false}
              className="h-[420px] w-full"
            />
            <div className="card space-y-4 p-5">
              <div>
                <h3 className="text-base font-bold text-navy-950">Adres</h3>
                <p className="mt-1 text-sm text-navy-600">
                  {mosque.address.street}
                  <br />
                  {mosque.address.district} / {mosque.address.city}
                </p>
              </div>
              <div>
                <h3 className="text-base font-bold text-navy-950">Koordinat</h3>
                <p className="mt-1 font-mono text-sm text-navy-600">
                  {mosque.point.lat.toFixed(5)}, {mosque.point.lng.toFixed(5)}
                </p>
              </div>
              <a
                href={`https://www.openstreetmap.org/?mlat=${mosque.point.lat}&mlon=${mosque.point.lng}#map=17/${mosque.point.lat}/${mosque.point.lng}`}
                target="_blank"
                rel="noreferrer"
                className="focus-ring inline-flex items-center gap-1.5 rounded-full text-sm font-semibold text-brand-700 hover:text-brand-800"
              >
                Yol tarifi al
                <ChevronRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        ) : null}
      </div>

      <ImageLightbox
        images={galleryPhotos}
        index={activePhoto}
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        onIndexChange={setActivePhoto}
        alt={mosque.name}
      />

      <ReviewFormModal
        open={reviewModal}
        onClose={() => setReviewModal(false)}
        mosqueId={mosque.id}
        mosqueName={mosque.name}
        onSubmitted={(review) => {
          setNewReviews((prev) => [review, ...prev]);
          setTab('reviews');
          // Yeni yorum sunucuda özet puanları yeniden hesaplıyor; önbelleği tazele
          // ki genel puan ve kriter ortalamaları sayfa yenilemeden güncellensin.
          void queryClient.invalidateQueries({ queryKey: queryKeys.mosque(slug) });
          void queryClient.invalidateQueries({ queryKey: ['mosques'] });
          void queryClient.invalidateQueries({ queryKey: queryKeys.home });
          void queryClient.invalidateQueries({ queryKey: queryKeys.leaderboards });
        }}
      />
      <SuggestionFormModal
        open={suggestionModal}
        onClose={() => setSuggestionModal(false)}
        mosqueId={mosque.id}
        mosqueName={mosque.name}
        onSubmitted={(suggestion) => {
          setNewSuggestions((prev) => [suggestion, ...prev]);
          setTab('suggestions');
        }}
      />
    </div>
  );
}
