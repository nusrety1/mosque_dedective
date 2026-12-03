import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { LogOut, PenLine, UserRound, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Avatar } from '@/components/ui/Avatar';
import { buttonStyles } from '@/components/ui/Button';
import { PrayerTimesBar } from '@/components/layout/PrayerTimesBar';
import { cn, ROLE_LABELS } from '@/lib/format';

export const NAV_ITEMS = [
  { to: '/', label: 'Ana Sayfa', end: true },
  { to: '/map', label: 'Harita', end: false },
  { to: '/mosques', label: 'Mescidler', end: false },
  { to: '/leaderboard', label: 'Sıralama', end: false },
  { to: '/about', label: 'Hakkında', end: false },
] as const;

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'grid place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-base shadow-soft',
        className ?? 'h-9 w-9',
      )}
    >
      🕌
    </span>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="focus-ring flex items-center gap-2.5 rounded-xl">
      <LogoMark />
      {!compact ? (
        <span className="font-display text-base font-extrabold leading-none text-navy-950">
          Mescid
          <span className="text-brand-700"> Dedektifi</span>
        </span>
      ) : null}
    </Link>
  );
}

export function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-[1000] border-b border-navy-100 bg-white/85 backdrop-blur-md">
      <PrayerTimesBar />
      <div className="container-app flex h-16 items-center justify-between gap-4">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'focus-ring rounded-full px-3.5 py-2 text-sm font-semibold transition-colors',
                  isActive ? 'bg-navy-100 text-navy-950' : 'text-navy-600 hover:text-navy-900',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link to="/review" className={buttonStyles('outline', 'sm', 'hidden sm:inline-flex')}>
            <PenLine className="h-4 w-4" />
            Değerlendir
          </Link>

          {isAuthenticated && user ? (
            <div className="flex items-center gap-2">
              <Link
                to="/profile"
                className="focus-ring hidden items-center gap-2 rounded-full border border-navy-100 py-1 pl-1 pr-3 sm:flex"
              >
                <Avatar name={user.name} size="sm" />
                <span className="text-left leading-tight">
                  <span className="block text-xs font-bold text-navy-900">{user.name}</span>
                  <span className="block text-[10px] font-medium text-navy-500">
                    {ROLE_LABELS[user.role]}
                  </span>
                </span>
              </Link>
              <button
                type="button"
                onClick={logout}
                aria-label="Çıkış yap"
                className="focus-ring hidden h-9 w-9 place-items-center rounded-full text-navy-500 transition-colors hover:bg-navy-100 sm:grid"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link to="/login" className={buttonStyles('primary', 'sm')}>
              <UserRound className="h-4 w-4" />
              Giriş / Kayıt
            </Link>
          )}

          <button
            type="button"
            aria-label="Menü"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="focus-ring grid h-9 w-9 place-items-center rounded-full text-navy-700 transition-colors hover:bg-navy-100 lg:hidden"
          >
            {menuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <LogoMark className="h-9 w-9 text-base" />
            )}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div className="border-t border-navy-100 bg-white lg:hidden">
          <div className="container-app flex flex-col py-2">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'rounded-xl px-3 py-2.5 text-sm font-semibold',
                    isActive ? 'bg-navy-100 text-navy-950' : 'text-navy-600',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/review"
              onClick={() => setMenuOpen(false)}
              className="mt-1 inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-700"
            >
              <PenLine className="h-4 w-4" />
              Değerlendir
            </Link>
            <Link
              to="/mosques/new"
              onClick={() => setMenuOpen(false)}
              className="rounded-xl px-3 py-2 text-xs font-semibold text-navy-400"
            >
              + Yeni mescid ekle
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
