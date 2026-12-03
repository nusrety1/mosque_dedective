import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Lightbulb, MessageSquare, ShieldCheck, TrendingDown } from 'lucide-react';
import { fetchLeaderboards } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { MosqueListItem } from '@/components/mosque/MosqueListItem';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Tabs } from '@/components/ui/Tabs';
import { useSeo } from '@/hooks/useSeo';
import { cn } from '@/lib/format';
import type { Mosque } from '@/types';

type BoardKey = 'worst' | 'mostReviewed' | 'cleanest' | 'mostSuggestions';

const TABS = [
  { value: 'worst' as const, label: 'En kötüler' },
  { value: 'mostReviewed' as const, label: 'En çok yorumlanan' },
  { value: 'cleanest' as const, label: 'En temizler' },
  { value: 'mostSuggestions' as const, label: 'En çok öneri' },
];

const INFO: Record<BoardKey, { title: string; description: string; tone: string }> = {
  worst: {
    title: 'En kötü durumdaki mescidler',
    description: 'Genel puanı en düşük olan, acil müdahale gerektiren yerler.',
    tone: 'border-rose-200 bg-rose-50/50',
  },
  mostReviewed: {
    title: 'Hakkında en çok yorum yapılanlar',
    description: 'Topluluğun en çok ilgi gösterdiği, gündem oluşturan mescidler.',
    tone: 'border-navy-200 bg-navy-50/60',
  },
  cleanest: {
    title: 'En temiz mescidler',
    description: 'Bakımı düzenli yürütülen, örnek alınacak yerler.',
    tone: 'border-brand-200 bg-brand-50/50',
  },
  mostSuggestions: {
    title: 'En çok öneri alanlar',
    description: 'Hakkında en fazla iyileştirme talebi oluşturulan mescidler.',
    tone: 'border-amber-200 bg-amber-50/50',
  },
};

export function LeaderboardPage() {
  const [board, setBoard] = useState<BoardKey>('worst');
  const { data, isLoading } = useQuery({
    queryKey: queryKeys.leaderboards,
    queryFn: fetchLeaderboards,
  });

  const list: Mosque[] | undefined = data?.[board];
  const info = INFO[board];

  useSeo({
    title: 'Sıralamalar',
    description:
      'Topluluk puanlarına göre en temiz, en çok yorumlanan ve en çok öneri alan mescidler.',
    path: '/leaderboard',
  });

  return (
    <div className="container-app py-8">
      <header className="mb-6">
        <h1 className="font-display text-2xl font-extrabold text-navy-950 sm:text-3xl">Sıralamalar</h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-navy-500">
          Topluluk puanlarına göre oluşan listeler. Amaç suçlamak değil; iyileştirme ihtiyacını görünür
          kılmak.
        </p>
      </header>

      <Tabs items={TABS} value={board} onChange={setBoard} className="mb-6 max-w-2xl" />

      <section className={cn('rounded-3xl border p-5 sm:p-7', info.tone)}>
        <div className="mb-5 flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white shadow-soft">
            {board === 'worst' ? <TrendingDown className="h-5 w-5 text-rose-600" /> : null}
            {board === 'cleanest' ? <ShieldCheck className="h-5 w-5 text-brand-600" /> : null}
            {board === 'mostReviewed' ? <MessageSquare className="h-5 w-5 text-navy-700" /> : null}
            {board === 'mostSuggestions' ? <Lightbulb className="h-5 w-5 text-amber-500" /> : null}
          </span>
          <div>
            <h2 className="text-lg font-bold text-navy-950">{info.title}</h2>
            <p className="mt-0.5 text-sm text-navy-600">{info.description}</p>
          </div>
        </div>

        {isLoading || !list ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-20 w-full" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <EmptyState icon={TrendingDown} title="Kayıt bulunamadı" />
        ) : (
          <ol className="grid gap-3 lg:grid-cols-2">
            {list.map((mosque, index) => (
              <li key={mosque.id}>
                <MosqueListItem mosque={mosque} rank={index + 1} />
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
