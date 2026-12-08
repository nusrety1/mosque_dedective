import { useEffect, useState, type FormEvent } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BadgeCheck, Building2, Pencil, Search, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Field';
import { Skeleton } from '@/components/ui/Skeleton';
import { Pagination } from '@/components/ui/Pagination';
import { AdminMosqueFormModal } from '@/components/admin/AdminMosqueFormModal';
import { deleteAdminMosque, fetchAdminMosques, setMosqueVerified } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { PLACE_TYPE_LABELS, VENUE_TYPE_LABELS, formatNumber, mosqueCover } from '@/lib/format';
import type { Mosque } from '@/types';

const PAGE_SIZE = 20;

const STATUS_LABELS: Record<Mosque['status'], string> = {
  open: 'Açık',
  restricted: 'Kısıtlı',
  closed: 'Kapalı',
};

export function AdminMosquesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Mosque | null>(null);

  // Arama değişince ilk sayfaya dön.
  useEffect(() => {
    setPage(1);
  }, [query]);

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.adminMosques(query, page),
    queryFn: () => fetchAdminMosques(query, page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  });

  const mosques = data?.items ?? [];
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Son sayfadaki tüm kayıtlar silinirse bir önceki sayfaya dön.
  useEffect(() => {
    if (!isLoading && total > 0 && mosques.length === 0 && page > 1) {
      setPage((current) => Math.max(1, current - 1));
    }
  }, [isLoading, total, mosques.length, page]);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'mosques'] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.adminStats });
  };

  const verifyMutation = useMutation({
    mutationFn: ({ id, verified }: { id: string; verified: boolean }) => setMosqueVerified(id, verified),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteAdminMosque(id),
    onSuccess: invalidate,
  });

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    setQuery(search.trim());
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950">Mescidler</h1>
          <p className="mt-1 text-sm text-navy-500">
            Hatalı bilgileri, konumu ve fotoğrafları düzenleyin; doğrulama durumunu yönetin.
          </p>
        </div>
        <form onSubmit={handleSearch} className="flex w-full gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Mescid, ilçe veya şehir ara"
              className="pl-9"
            />
          </div>
          <Button type="submit" variant="outline">
            Ara
          </Button>
        </form>
      </header>

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : mosques.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="Mescid bulunamadı"
          description={query ? 'Farklı bir arama terimi deneyin.' : 'Henüz kayıtlı mescid yok.'}
        />
      ) : (
        <>
          <p className="text-sm font-medium text-navy-500">{total} mescid</p>
          <ul className="space-y-2">
            {mosques.map((mosque) => (
              <li key={mosque.id} className="card flex flex-wrap items-center gap-4 p-4">
                {mosqueCover(mosque) ? (
                  <img
                    src={mosqueCover(mosque)}
                    alt={mosque.name}
                    loading="lazy"
                    className="h-16 w-20 shrink-0 rounded-xl border border-navy-100 object-cover"
                  />
                ) : (
                  <span className="grid h-16 w-20 shrink-0 place-items-center rounded-xl bg-navy-100 text-navy-400">
                    <Building2 className="h-6 w-6" />
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-navy-950">{mosque.name}</h3>
                    {mosque.verified ? (
                      <Badge tone="brand">
                        <BadgeCheck className="h-3.5 w-3.5" />
                        Doğrulanmış
                      </Badge>
                    ) : (
                      <Badge tone="warn">Doğrulanmadı</Badge>
                    )}
                    <Badge tone={mosque.status === 'open' ? 'info' : 'neutral'}>
                      {STATUS_LABELS[mosque.status]}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-navy-500">
                    {mosque.address.district}, {mosque.address.city} · {PLACE_TYPE_LABELS[mosque.placeType]} ·{' '}
                    {VENUE_TYPE_LABELS[mosque.venueType]} · {formatNumber(mosque.reviewCount)} yorum
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => verifyMutation.mutate({ id: mosque.id, verified: !mosque.verified })}
                    disabled={verifyMutation.isPending}
                  >
                    <BadgeCheck className="h-4 w-4" />
                    {mosque.verified ? 'Doğrulamayı kaldır' : 'Doğrula'}
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => setEditing(mosque)}>
                    <Pencil className="h-4 w-4" />
                    Düzenle
                  </Button>
                  <button
                    type="button"
                    aria-label="Mescidi sil"
                    onClick={() => {
                      if (window.confirm(`"${mosque.name}" mescidi silinsin mi? Bu işlem geri alınamaz.`)) {
                        deleteMutation.mutate(mosque.id);
                      }
                    }}
                    className="focus-ring grid h-9 w-9 place-items-center rounded-full text-rose-500 transition-colors hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <Pagination page={page} pageCount={pageCount} onChange={setPage} />
        </>
      )}

      {editing ? (
        <AdminMosqueFormModal key={editing.id} mosque={editing} open onClose={() => setEditing(null)} />
      ) : null}
    </div>
  );
}
