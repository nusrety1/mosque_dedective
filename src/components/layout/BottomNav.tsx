import { NavLink } from 'react-router-dom';
import { Home, Map, PenLine, TrendingDown, UserRound } from 'lucide-react';
import { cn } from '@/lib/format';

const ITEMS = [
  { to: '/', label: 'Ana Sayfa', icon: Home, end: true, primary: false },
  { to: '/map', label: 'Harita', icon: Map, end: false, primary: false },
  { to: '/review', label: 'Değerlendir', icon: PenLine, end: false, primary: true },
  { to: '/leaderboard', label: 'Sıralama', icon: TrendingDown, end: false, primary: false },
  { to: '/profile', label: 'Profil', icon: UserRound, end: false, primary: false },
] as const;

export function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-[1000] border-t border-navy-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
      <ul className="mx-auto flex max-w-lg items-stretch justify-between px-2">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isPrimary = item.primary;
          return (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'focus-ring flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition-colors',
                    isActive ? 'text-brand-700' : 'text-navy-500',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'grid h-9 w-9 place-items-center rounded-xl transition-colors',
                        isPrimary
                          ? 'bg-brand-600 text-white shadow-soft'
                          : isActive
                            ? 'bg-brand-50 text-brand-700'
                            : 'text-navy-500',
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    {item.label}
                  </>
                )}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
