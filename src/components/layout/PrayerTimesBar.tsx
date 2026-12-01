import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Clock, LocateFixed, MapPin } from 'lucide-react';
import { usePrayerTimes } from '@/hooks/usePrayerTimes';
import { TR_PROVINCES } from '@/data/provinces';
import { cn } from '@/lib/format';
import { formatCountdown, resolvePrayerState } from '@/lib/prayerTimes';

const DAY_SECONDS = 86_400;

/** Saniyelik canlı geri sayım için zaman tazeleyici. */
function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

function formatDayLabel(timeZone: string): string {
  return new Intl.DateTimeFormat('tr-TR', {
    timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());
}

export function PrayerTimesBar() {
  const { data, isLoading, isError, city, setCity, locationLabel } = usePrayerTimes();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const now = useNow();

  const state = useMemo(() => (data ? resolvePrayerState(data, new Date(now)) : null), [data, now]);

  useEffect(() => {
    if (!open) return;
    const handleClick = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) setOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const timezone = data?.timezone;
  const currentIsToday = Boolean(
    state?.current && state.current.secondsOfDay >= 0 && state.current.secondsOfDay < DAY_SECONDS,
  );
  const nextIsToday = Boolean(state && state.next.secondsOfDay < DAY_SECONDS);

  return (
    <div className="border-b border-white/10 bg-gradient-to-r from-brand-900 via-brand-800 to-navy-900 text-white">
      <div className="container-app">
        <div className="relative" ref={wrapperRef}>
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            className="focus-ring flex h-9 w-full items-center justify-between gap-3 text-xs"
          >
            <span className="flex min-w-0 items-center gap-2">
              <Clock className="h-3.5 w-3.5 shrink-0 text-brand-300" />
              {isLoading ? (
                <span className="truncate text-brand-100">Namaz vakitleri yükleniyor…</span>
              ) : isError || !state ? (
                <span className="truncate text-brand-100">Vakitler alınamadı</span>
              ) : (
                <>
                  {state.current ? (
                    <span className="hidden shrink-0 items-center gap-1 text-brand-200 sm:flex">
                      <span className="font-semibold text-white">{state.current.label}</span>
                      <span className="text-brand-300">vakti</span>
                      <span className="text-brand-300/70">·</span>
                    </span>
                  ) : null}
                  <span className="truncate">
                    <span className="font-semibold">{state.next.label}</span>{' '}
                    <span className="text-brand-200">{state.next.display}</span>
                  </span>
                  <span className="shrink-0 text-brand-200/90">
                    · {formatCountdown(state.secondsLeft)} kaldı
                  </span>
                </>
              )}
            </span>
            <span className="flex shrink-0 items-center gap-1.5 text-brand-200">
              <MapPin className="h-3.5 w-3.5" />
              <span className="max-w-[7rem] truncate sm:max-w-none">{locationLabel}</span>
              <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} />
            </span>
          </button>

          {open ? (
            <div className="absolute left-0 right-0 top-full z-[1100] mt-2 animate-rise rounded-2xl border border-navy-100 bg-white p-4 text-navy-900 shadow-lift">
              {isLoading ? (
                <p className="py-4 text-center text-sm text-navy-500">Yükleniyor…</p>
              ) : isError || !data || !state || !timezone ? (
                <p className="py-4 text-center text-sm text-navy-500">
                  Namaz vakitleri alınamadı. İnternet bağlantınızı kontrol edin.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-brand-700" />
                      <div className="leading-tight">
                        <p className="font-display text-sm font-bold">Namaz Vakitleri</p>
                        <p className="text-[11px] text-navy-500">
                          {locationLabel} · {formatDayLabel(timezone)}
                        </p>
                      </div>
                    </div>
                    <label className="flex items-center gap-1.5 text-[11px] font-medium text-navy-500">
                      <LocateFixed className="h-3.5 w-3.5" />
                      <select
                        value={city ?? ''}
                        onChange={(event) => setCity(event.target.value || null)}
                        className="focus-ring rounded-lg border border-navy-200 bg-white px-2 py-1.5 text-xs font-semibold text-navy-700"
                      >
                        <option value="">Konumumu kullan</option>
                        {TR_PROVINCES.map((province) => (
                          <option key={province} value={province}>
                            {province}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {data.today.map((entry) => {
                      const isCurrent = currentIsToday && state.current?.key === entry.key;
                      const isNext = nextIsToday && state.next.key === entry.key;
                      return (
                        <div
                          key={entry.key}
                          className={cn(
                            'flex items-center justify-between gap-2 rounded-xl border px-3 py-2',
                            isCurrent
                              ? 'border-brand-500 bg-brand-50'
                              : isNext
                                ? 'border-navy-200 bg-navy-50'
                                : 'border-navy-100 bg-white',
                          )}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-navy-900">{entry.label}</p>
                            {isCurrent ? (
                              <p className="text-[10px] font-semibold text-brand-700">Şu an</p>
                            ) : isNext ? (
                              <p className="text-[10px] font-semibold text-navy-500">Sıradaki</p>
                            ) : null}
                          </div>
                          <p className="font-display text-sm font-bold text-navy-950">{entry.display}</p>
                        </div>
                      );
                    })}
                  </div>

                  <p className="mt-3 text-center text-[10px] text-navy-400">
                    Kaynak: AlAdhan · Diyanet İşleri Başkanlığı yöntemi
                  </p>
                </>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
