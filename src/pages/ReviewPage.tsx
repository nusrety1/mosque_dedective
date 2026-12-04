import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { CheckCircle2, PenLine, Plus, Search } from 'lucide-react';
import { fetchMosquesPage } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { Input } from '@/components/ui/Field';
import { ButtonLink } from '@/components/ui/Button';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { MosqueListItem } from '@/components/mosque/MosqueListItem';
import { ReviewFormModal } from '@/components/forms/ReviewFormModal';
import { AuthGate } from '@/components/auth/AuthGate';
import { useSeo } from '@/hooks/useSeo';
import type { MosqueCardData } from '@/components/mosque/MosqueCard';

const PAGE_SIZE = 8;

/**
 * Değerlendirme başlangıç akışı: kullanıcı önce mescidi seçer,
 * ardından değerlendirme formu açılır. Mescid listede yoksa yeni
 * kayıt ekleme bağlantısı göze batmayacak şekilde sunulur.
 */
export function ReviewPage() {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<MosqueCardData | null>(null);
  const [submittedName, setSubmittedName] = useState<string | null>(null);

  // Arama terimi değişince ilk sayfaya dön.
  useEffect(() => {
    setPage(1);
  }, [query]);

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.mosques({ query, sort: 'distance_asc', page }),
    queryFn: () => fetchMosquesPage({ query, sort: 'distance_asc' }, page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  });

  const results = data?.items ?? [];
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  useSeo({
    title: 'Yorum yaz',
    description: 'Bir mescidi temizlik ve ulaşım kriterlerine göre puanla, deneyimini paylaş.',
    path: '/review',
    noindex: true,
  });

  return (
    <div className="container-app py-8">
      <div className="mx-auto max-w-2xl">
        <div className="text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand-100 text-brand-700">
            <PenLine className="h-6 w-6" />
          </span>
          <h1 className="mt-3 font-display text-2xl font-extrabold text-navy-950">
            Mescid değerlendir
          </h1>
          <p className="mt-1.5 text-sm text-navy-500">
            Deneyimini paylaşmak istediğin mescidi seç, değerlendirme formunu doldur.
          </p>
        </div>

        {submittedName ? (
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-brand-200 bg-brand-50/70 px-4 py-3 text-sm text-brand-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              <span className="font-semibold">{submittedName}</span> için değerlendirmen alındı.
              Katkın için teşekkürler.
            </p>
          </div>
        ) : null}

        <div className="mt-6">
          <AuthGate
            title="Değerlendirme yazmak için giriş yap"
            description="Mescidleri kayıt olmadan inceleyebilirsin; değerlendirme yazmak için hızlıca giriş yapman yeterli."
          >
            <div className="space-y-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Mescid adı, ilçe veya cadde ara"
                  className="pl-10"
                  aria-label="Mescid ara"
                />
              </div>

              {isLoading ? (
                <div className="space-y-3">
                  <CardSkeleton />
                  <CardSkeleton />
                </div>
              ) : results.length === 0 ? (
                <EmptyState
                  icon={Search}
                  title="Mescid bulunamadı"
                  description="Aradığın mescid listede yoksa yeni bir kayıt ekleyebilirsin."
                  action={
                    <ButtonLink to="/mosques/new" variant="outline" size="sm">
                      <Plus className="h-4 w-4" />
                      Yeni mescid ekle
                    </ButtonLink>
                  }
                />
              ) : (
                <>
                  <ul className="space-y-2.5">
                    {results.map((mosque) => (
                      <li key={mosque.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSubmittedName(null);
                            setSelected(mosque);
                          }}
                          className="focus-ring w-full rounded-2xl text-left"
                        >
                          <MosqueListItem mosque={mosque} />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <Pagination page={page} pageCount={pageCount} onChange={setPage} className="pt-2" />
                </>
              )}

              <p className="pt-1 text-center text-xs text-navy-500">
                Aradığın mescidi bulamadın mı?{' '}
                <Link
                  to="/mosques/new"
                  className="font-semibold text-brand-700 hover:text-brand-800"
                >
                  Yeni mescid ekle
                </Link>
              </p>
            </div>
          </AuthGate>
        </div>
      </div>

      {selected ? (
        <ReviewFormModal
          open
          onClose={() => setSelected(null)}
          mosqueId={selected.id}
          mosqueName={selected.name}
          onSubmitted={() => setSubmittedName(selected.name)}
        />
      ) : null}
    </div>
  );
}
