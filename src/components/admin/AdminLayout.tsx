import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { Building2, ChartColumn, LogOut, Megaphone, MessageSquareWarning, ShieldAlert, Users } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button, ButtonLink, buttonStyles } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useSeo } from '@/hooks/useSeo';
import { cn } from '@/lib/format';

const ADMIN_NAV = [
  { to: '/admin', label: 'Özet', icon: ChartColumn, end: true },
  { to: '/admin/mosques', label: 'Mescidler', icon: Building2, end: false },
  { to: '/admin/users', label: 'Kullanıcılar', icon: Users, end: false },
  { to: '/admin/moderation', label: 'Moderasyon', icon: MessageSquareWarning, end: false },
  { to: '/admin/outreach', label: 'Aksiyon', icon: Megaphone, end: false },
] as const;

/** Yönetici ekranlarının kabuğu + erişim koruması. Yalnızca 'admin' rolü geçebilir. */
export function AdminLayout() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const location = useLocation();

  useSeo({
    title: 'Yönetim paneli',
    description: 'Mescid Dedektifi yönetim paneli.',
    path: '/admin',
    noindex: true,
  });

  if (!isAuthenticated || !user) {
    return <Navigate to={`/admin/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  if (!isAdmin) {
    return (
      <div className="grid min-h-screen place-items-center bg-navy-50 px-4">
        <div className="card w-full max-w-md space-y-4 p-6 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-rose-100 text-rose-600">
            <ShieldAlert className="h-6 w-6" />
          </span>
          <h1 className="font-display text-xl font-extrabold text-navy-950">Yetkiniz yok</h1>
          <p className="text-sm leading-relaxed text-navy-600">
            Bu hesap (<span className="font-semibold">{user.email}</span>) yönetici yetkisine sahip değil.
            Yönetim ekranına yalnızca yönetici rolündeki hesaplar erişebilir.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="outline" onClick={logout}>
              Çıkış yap
            </Button>
            <ButtonLink to="/">Ana sayfaya dön</ButtonLink>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-navy-50">
      <header className="border-b border-navy-800 bg-navy-950 text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Link to="/admin" className="focus-ring flex items-center gap-2.5 rounded-xl">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-base">
              🕌
            </span>
            <span className="font-display text-sm font-extrabold leading-none">
              Mescid Dedektifi
              <span className="block text-[11px] font-semibold text-brand-300">Yönetim Paneli</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="hidden text-right sm:block">
              <span className="block text-xs font-bold">{user.name}</span>
              <span className="block text-[10px] text-navy-300">{user.email}</span>
            </span>
            <Badge tone="brand">Yönetici</Badge>
            <Link to="/" className={buttonStyles('ghost', 'sm', 'hidden text-navy-200 hover:bg-navy-800 sm:inline-flex')}>
              Siteye dön
            </Link>
            <button
              type="button"
              onClick={logout}
              aria-label="Çıkış yap"
              className="focus-ring grid h-9 w-9 place-items-center rounded-full text-navy-200 transition-colors hover:bg-navy-800"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 gap-6 px-4 py-6">
        <aside className="hidden w-56 shrink-0 lg:block">
          <nav className="sticky top-6 space-y-1">
            {ADMIN_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'focus-ring flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
                    isActive ? 'bg-navy-900 text-white' : 'text-navy-600 hover:bg-navy-100',
                  )
                }
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1">
          <nav className="no-scrollbar mb-4 flex gap-1 overflow-x-auto rounded-full bg-navy-100 p-1 lg:hidden">
            {ADMIN_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'focus-ring inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors',
                    isActive ? 'bg-white text-navy-950 shadow-soft' : 'text-navy-600',
                  )
                }
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            ))}
          </nav>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
