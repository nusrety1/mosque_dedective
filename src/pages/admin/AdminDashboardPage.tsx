import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { BadgeCheck, Building2, Lightbulb, MessageSquare, MessageSquareWarning, Users } from 'lucide-react';
import { fetchAdminStats } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { formatNumber } from '@/lib/format';
import { Skeleton } from '@/components/ui/Skeleton';

export function AdminDashboardPage() {
  const { data, isLoading } = useQuery({ queryKey: queryKeys.adminStats, queryFn: fetchAdminStats });

  const stats = [
    { label: 'Kayıtlı kullanıcı', value: data?.users, icon: Users },
    { label: 'Toplam mescid', value: data?.mosques, icon: Building2 },
    { label: 'Doğrulanmış mescid', value: data?.verifiedMosques, icon: BadgeCheck },
    { label: 'Yorum', value: data?.reviews, icon: MessageSquare },
    { label: 'Onay bekleyen yorum', value: data?.pendingReviews, icon: MessageSquareWarning },
    { label: 'Öneri', value: data?.suggestions, icon: Lightbulb },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-extrabold text-navy-950">Genel Bakış</h1>
        <p className="mt-1 text-sm text-navy-500">Mescid bilgilerini, kullanıcıları ve içerikleri buradan yönetin.</p>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="card p-4">
            <stat.icon className="h-5 w-5 text-brand-600" />
            {isLoading ? (
              <Skeleton className="mt-2 h-7 w-16" />
            ) : (
              <p className="mt-2 font-display text-2xl font-extrabold text-navy-950">
                {formatNumber(stat.value ?? 0)}
              </p>
            )}
            <p className="text-xs text-navy-500">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link to="/admin/mosques" className="card flex items-center gap-3 p-5 transition-colors hover:border-brand-200">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand-700">
            <Building2 className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-sm font-bold text-navy-950">Mescidleri yönet</span>
            <span className="block text-xs text-navy-500">Bilgi, konum ve fotoğrafları düzenle</span>
          </span>
        </Link>

        <Link to="/admin/moderation" className="card flex items-center gap-3 p-5 transition-colors hover:border-brand-200">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-50 text-amber-600">
            <MessageSquareWarning className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-sm font-bold text-navy-950">Moderasyon</span>
            <span className="block text-xs text-navy-500">
              {formatNumber(data?.pendingReviews ?? 0)} yorum onay bekliyor
            </span>
          </span>
        </Link>

        <Link to="/admin/users" className="card flex items-center gap-3 p-5 transition-colors hover:border-brand-200">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-sky-50 text-sky-700">
            <Users className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-sm font-bold text-navy-950">Kullanıcılar</span>
            <span className="block text-xs text-navy-500">Kayıtlı üyeleri görüntüle ve rol ata</span>
          </span>
        </Link>

        <Link to="/admin/mosques" className="card flex items-center gap-3 p-5 transition-colors hover:border-brand-200">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-rose-50 text-rose-600">
            <Lightbulb className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-sm font-bold text-navy-950">Açık öneriler</span>
            <span className="block text-xs text-navy-500">
              {formatNumber(data?.openSuggestions ?? 0)} öneri yanıt bekliyor
            </span>
          </span>
        </Link>
      </div>
    </div>
  );
}
