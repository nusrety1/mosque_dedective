import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/format';

interface PaginationProps {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  className?: string;
}

type PageItem = number | 'gap';

/** İlk, son ve geçerli sayfanın çevresini gösterir; aralara "…" koyar. */
function buildItems(page: number, pageCount: number): PageItem[] {
  const wanted = new Set([1, pageCount, page - 1, page, page + 1]);
  const pages = [...wanted].filter((value) => value >= 1 && value <= pageCount).sort((a, b) => a - b);

  const items: PageItem[] = [];
  let previous = 0;
  for (const value of pages) {
    if (value - previous > 1) items.push('gap');
    items.push(value);
    previous = value;
  }
  return items;
}

export function Pagination({ page, pageCount, onChange, className }: PaginationProps) {
  if (pageCount <= 1) return null;

  const items = buildItems(page, pageCount);
  const arrow =
    'focus-ring grid h-9 w-9 place-items-center rounded-full text-navy-700 transition-colors hover:bg-navy-100 disabled:pointer-events-none disabled:opacity-40';

  return (
    <nav aria-label="Sayfalama" className={cn('flex items-center justify-center gap-1', className)}>
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label="Önceki sayfa"
        className={arrow}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      {items.map((item, index) =>
        item === 'gap' ? (
          <span key={`gap-${index}`} aria-hidden="true" className="px-2 text-sm text-navy-400">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            aria-current={item === page ? 'page' : undefined}
            className={cn(
              'focus-ring grid h-9 min-w-9 place-items-center rounded-full px-3 text-sm font-semibold transition-colors',
              item === page ? 'bg-brand-600 text-white' : 'text-navy-700 hover:bg-navy-100',
            )}
          >
            {item}
          </button>
        ),
      )}

      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= pageCount}
        aria-label="Sonraki sayfa"
        className={arrow}
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
