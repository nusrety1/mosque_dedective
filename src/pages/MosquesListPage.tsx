import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Building2, Plus } from 'lucide-react';
import { fetchMosques, type MosqueFilters as Filters, type MosqueSort } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { MosqueCard } from '@/components/mosque/MosqueCard';
import { MosqueFilters } from '@/components/mosque/MosqueFilters';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { GridSkeleton } from '@/components/ui/Skeleton';
import { useSeo } from '@/hooks/useSeo';

export function MosquesListPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const initial = useMemo<Filters>(
    () => ({
      query: searchParams.get('q') ?? '',
      sort: (searchParams.get('sort') as MosqueSort | null) ?? 'distance_asc',
      venueType: 'all',
      placeType: 'all',
    }),
    [searchParams],
  );

  const [filters, setFilters] = useState<Filters>(initial);

  // Arama terimini URL'de tutalım; paylaşılabilir linkler bozulmasın.
  useEffect(() => {
    const next = new URLSearchParams();
    if (filters.query) next.set('q', filters.query);
    if (filters.sort && filters.sort !== 'distance_asc') next.set('sort', filters.sort);
    setSearchParams(next, { replace: true });
  }, [filters.query, filters.sort, setSearchParams]);

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.mosques(filters as Record<string, unknown>),
    queryFn: () => fetchMosques(filters),
  });

  useSeo({
    title: 'Mescidler',
    description:
      'Türkiye genelindeki mescidleri keşfet: adres, yol tarifi, temizlik ve ulaşım puanları. Şehir, ilçe ve mekân tipine göre filtrele.',
    path: '/mosques',
  });

  return (
    <div className="container-app py-8">
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950 sm:text-3xl">Mescidler</h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-navy-500">
            Kayıtlı tüm mescidleri filtreleyin. Puanlar temizlik ve ulaşım değerlendirmelerinin
            ortalamasıdır.
          </p>
        </div>
        <ButtonLink to="/mosques/new" size="sm" className="shrink-0">
          <Plus className="h-4 w-4" />
          Yeni mescid ekle
        </ButtonLink>
      </header>

      <div className="card mb-6 p-4">
        <MosqueFilters value={filters} onChange={setFilters} />
      </div>

      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm font-medium text-navy-600">
          {isLoading ? 'Yükleniyor...' : `${data?.length ?? 0} sonuç`}
        </p>
        <ButtonLink to="/map" variant="ghost" size="sm">
          Haritada gör →
        </ButtonLink>
      </div>

      {isLoading ? (
        <GridSkeleton count={6} />
      ) : !data || data.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="Kriterlere uyan mescid yok"
          description="Arama terimini ya da filtreleri değiştirmeyi deneyin."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((mosque) => (
            <MosqueCard
              key={mosque.id}
              mosque={mosque}
              emphasis={mosque.ratings.overall <= 2.8 ? 'warning' : 'default'}
            />
          ))}
        </div>
      )}
    </div>
  );
}
