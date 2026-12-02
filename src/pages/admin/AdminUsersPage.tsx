import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Users } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input, Select } from '@/components/ui/Field';
import { Skeleton } from '@/components/ui/Skeleton';
import { fetchAdminUsers, setUserRole } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { ROLE_LABELS, formatDate, formatNumber } from '@/lib/format';
import type { UserRole } from '@/types';

const ROLE_OPTIONS: UserRole[] = ['member', 'contributor', 'moderator', 'admin'];

export function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');

  const { data: users = [], isLoading } = useQuery({
    queryKey: queryKeys.adminUsers,
    queryFn: fetchAdminUsers,
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: UserRole }) => setUserRole(id, role),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.adminUsers }),
  });

  const normalized = search.trim().toLocaleLowerCase('tr-TR');
  const filtered = users.filter(
    (user) =>
      !normalized ||
      `${user.name} ${user.email} ${user.city}`.toLocaleLowerCase('tr-TR').includes(normalized),
  );

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950">Kullanıcılar</h1>
          <p className="mt-1 text-sm text-navy-500">Kayıtlı üyeleri görüntüleyin ve rollerini yönetin.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Ad, e-posta veya şehir ara"
            className="pl-9"
          />
        </div>
      </header>

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Users} title="Kullanıcı bulunamadı" description="Farklı bir arama deneyin." />
      ) : (
        <ul className="space-y-2">
          {filtered.map((user) => (
            <li key={user.id} className="card flex flex-wrap items-center gap-4 p-4">
              <Avatar name={user.name || user.email} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-navy-950">{user.name || 'İsimsiz kullanıcı'}</h3>
                  <Badge tone={user.role === 'admin' ? 'brand' : 'neutral'}>{ROLE_LABELS[user.role]}</Badge>
                </div>
                <p className="mt-0.5 text-xs text-navy-500">{user.email}</p>
                <p className="mt-1 text-xs text-navy-400">
                  {user.city ? `${user.city} · ` : ''}
                  {formatNumber(user.reviewCount)} yorum · {formatNumber(user.suggestionCount)} öneri ·{' '}
                  {formatNumber(user.points)} puan · Katılım {formatDate(user.joinedAt)}
                </p>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-navy-500">
                Rol
                <Select
                  value={user.role}
                  onChange={(event) =>
                    roleMutation.mutate({ id: user.id, role: event.target.value as UserRole })
                  }
                  className="w-36"
                  disabled={roleMutation.isPending}
                >
                  {ROLE_OPTIONS.map((role) => (
                    <option key={role} value={role}>
                      {ROLE_LABELS[role]}
                    </option>
                  ))}
                </Select>
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
