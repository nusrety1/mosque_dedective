import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Compass,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import { fetchHomeSummary } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { IMAGES } from '@/data/images';
import { MosqueCard } from '@/components/mosque/MosqueCard';
import { MosqueListItem } from '@/components/mosque/MosqueListItem';
import { ReviewCard } from '@/components/mosque/ReviewCard';
import { ButtonLink, buttonStyles } from '@/components/ui/Button';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { GridSkeleton, Skeleton } from '@/components/ui/Skeleton';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useSeo } from '@/hooks/useSeo';
import { cn, formatNumber } from '@/lib/format';
import { SITE_DESCRIPTION } from '@/lib/seo';

export function HomePage() {
  const navigate = useNavigate();
  const [term, setTerm] = useState('');
  const { coords, status } = useGeolocation();

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.home,
    queryFn: fetchHomeSummary,
  });

  useSeo({
    title: 'Mescid Dedektifi',
    description: SITE_DESCRIPTION,
    path: '/',
  });

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const query = term.trim();
    navigate(query ? `/mosques?q=${encodeURIComponent(query)}` : '/mosques');
  };

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <img src={IMAGES.hero} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-br from-navy-950/95 via-navy-950/80 to-brand-900/70" />

        <div className="container-app relative py-14 sm:py-20">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-brand-300" />
            Topluluk gözetimiyle çalışan mescid rehberi
          </span>

          <h1 className="mt-5 max-w-3xl font-display text-3xl font-extrabold leading-tight text-white sm:text-5xl">
            Yakınındaki mescidleri gör, <span className="text-brand-300">puanla</span> ve iyileştirilmesi
            için sesini yükselt.
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">
            AVM'ler, hastaneler, otogarlar ve yol üstü tesislerdeki namaz alanlarının temizlik ve ulaşım
            durumunu şeffaf biçimde paylaşıyoruz. En kötü durumdaki yerleri birlikte görünür kılıyoruz.
          </p>

          <form onSubmit={submitSearch} className="mt-7 flex max-w-xl gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
              <input
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                placeholder="Mescid, ilçe veya cadde ara"
                aria-label="Mescid ara"
                className="focus-ring h-12 w-full rounded-full border border-white/20 bg-white/95 pl-11 pr-4 text-sm text-navy-900 placeholder:text-navy-400"
              />
            </div>
            <button type="submit" className={buttonStyles('primary', 'lg', 'px-6')}>
              Ara
            </button>
          </form>

          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink to="/map" variant="outline" size="md" className="bg-white/10 text-white">
              <MapPin className="h-4 w-4" />
              Haritada Gör
            </ButtonLink>
            <ButtonLink to="/register" variant="primary" size="md">
              Hızlı Kayıt Ol
              <ArrowRight className="h-4 w-4" />
            </ButtonLink>
          </div>

          {data ? (
            <dl className="mt-10 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Kayıtlı Mescid/Camii', value: formatNumber(data.totals.mosques) },
                { label: 'Toplam yorum', value: formatNumber(data.totals.reviews) },
                { label: 'Öneri', value: formatNumber(data.totals.suggestions) },
                { label: 'Bekleyen talep', value: formatNumber(data.totals.openSuggestions) },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/15 bg-white/10 px-3 py-3 backdrop-blur"
                >
                  <dt className="text-[11px] font-medium uppercase tracking-wide text-white/60">
                    {stat.label}
                  </dt>
                  <dd className="mt-1 font-display text-xl font-extrabold tabular-nums text-white">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </section>

      <div className="container-app space-y-14 py-12">
        {/* Yakındaki mescidler */}
        <section>
          <SectionHeading
            title="Yakınındaki mescidler"
            description={`Konum: ${coords.label}${
              status === 'denied' ? ' · konum izni verilmedi, varsayılan konum kullanılıyor' : ''
            }`}
            actionLabel="Tümünü gör"
            actionTo="/mosques"
            icon={<Compass className="h-5 w-5 text-brand-600" />}
          />
          {isLoading || !data ? (
            <GridSkeleton count={4} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {data.nearby.map((mosque) => (
                <MosqueCard key={mosque.id} mosque={mosque} />
              ))}
            </div>
          )}
        </section>

        {/* En kötü mescidler */}
        <section className="rounded-3xl border border-rose-100 bg-rose-50/50 p-5 sm:p-7">
          <SectionHeading
            title="En kötü durumdaki mescidler"
            description="Temizlik ve ulaşım puanı en düşük, acil ilgi gerektiren yerler."
            actionLabel="Tam sıralama"
            actionTo="/leaderboard"
            icon={<TrendingDown className="h-5 w-5 text-rose-600" />}
          />
          {isLoading || !data ? (
            <Skeleton className="h-72 w-full" />
          ) : (
            <ol className="grid gap-3 lg:grid-cols-2">
              {data.worst.map((mosque, index) => (
                <li key={mosque.id}>
                  <MosqueListItem mosque={mosque} rank={index + 1} />
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* En çok yorum yapılanlar */}
        <section>
          <SectionHeading
            title="Hakkında en çok yorum yapılanlar"
            description="Topluluğun en çok konuştuğu, gündemi belirleyen mescidler."
            actionLabel="Tümünü gör"
            actionTo="/mosques?sort=reviews_desc"
            icon={<MessageSquare className="h-5 w-5 text-navy-700" />}
          />
          {isLoading || !data ? (
            <Skeleton className="h-72 w-full" />
          ) : (
            <ol className="grid gap-3 lg:grid-cols-2">
              {data.mostReviewed.map((mosque, index) => (
                <li key={mosque.id}>
                  <MosqueListItem mosque={mosque} rank={index + 1} />
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Öne çıkanlar + son yorumlar */}
        <section className="grid gap-10 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <SectionHeading
              title="Son yorumlar"
              description="Topluluktan en güncel gözlemler."
              icon={<MessageSquare className="h-5 w-5 text-brand-600" />}
            />
            {isLoading || !data ? (
              <div className="space-y-3">
                <Skeleton className="h-40 w-full" />
                <Skeleton className="h-40 w-full" />
              </div>
            ) : (
              <div className="space-y-3">
                {data.latestReviews.map((review) => (
                  <ReviewCard key={review.id} review={review} />
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-2">
            <SectionHeading
              title="Örnek alınacak mescidler"
              description="Puanı yüksek, bakımı düzenli tutulan yerler."
              icon={<ShieldCheck className="h-5 w-5 text-brand-600" />}
            />
            {isLoading || !data ? (
              <Skeleton className="h-72 w-full" />
            ) : (
              <ol className="space-y-3">
                {data.cleanest.map((mosque, index) => (
                  <li key={mosque.id}>
                    <MosqueListItem mosque={mosque} rank={index + 1} />
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>

        {/* Manifesto CTA */}
        <section className="relative overflow-hidden rounded-3xl bg-navy-950 p-6 sm:p-10">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-600/30 blur-3xl" />
          <div className="relative grid gap-6 lg:grid-cols-3 lg:items-center">
            <div className="lg:col-span-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-brand-200">
                <AlertTriangle className="h-3.5 w-3.5" />
                Kamuoyu çağrısı
              </span>
              <h2 className="mt-4 font-display text-2xl font-extrabold leading-snug text-white sm:text-3xl">
                Gördüğün ihmal kayıt altına alınsın.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/70">
                Bir mescidin kapısı kilitliyse, abdesthane bakımsızsa ya da yönlendirme yoksa bunu
                paylaş. Yorumlar ve öneriler toplandıkça yönetimlerin gündemine girmesi kolaylaşıyor.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <ButtonLink to="/review" variant="primary" size="lg" block>
                Değerlendir
              </ButtonLink>
              <Link
                to="/about"
                className={cn(buttonStyles('ghost', 'lg', 'w-full'), 'bg-white/10 text-white hover:bg-white/20')}
              >
                Amacımızı oku
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
