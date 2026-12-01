import { ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import {
  cn,
  formatNumber,
  formatRelativeDate,
  SUGGESTION_STATUS_LABELS,
  SUGGESTION_TYPE_LABELS,
} from '@/lib/format';
import type { Suggestion } from '@/types';

const STATUS_TONE = {
  open: 'warn',
  planned: 'info',
  resolved: 'brand',
} as const;

export function SuggestionCard({ suggestion }: { suggestion: Suggestion }) {
  const [voted, setVoted] = useState(false);
  const votes = suggestion.votes + (voted ? 1 : 0);

  return (
    <article className="rounded-2xl border border-navy-100 bg-white p-4">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => setVoted((prev) => !prev)}
          aria-pressed={voted}
          aria-label="Öneriyi destekle"
          className={cn(
            'focus-ring flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border text-xs font-bold transition-colors',
            voted
              ? 'border-brand-300 bg-brand-50 text-brand-700'
              : 'border-navy-200 bg-white text-navy-700 hover:border-navy-300',
          )}
        >
          <ChevronUp className={cn('h-4 w-4', voted && 'text-brand-600')} />
          <span className="tabular-nums">{formatNumber(votes)}</span>
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">{SUGGESTION_TYPE_LABELS[suggestion.type]}</Badge>
            <Badge tone={STATUS_TONE[suggestion.status]}>{SUGGESTION_STATUS_LABELS[suggestion.status]}</Badge>
          </div>
          <h4 className="mt-2 text-sm font-bold text-navy-950">{suggestion.title}</h4>
          <p className="mt-1 text-sm leading-relaxed text-navy-600">{suggestion.body}</p>
          <p className="mt-2 text-xs text-navy-500">
            {suggestion.authorName} · {formatRelativeDate(suggestion.createdAt)}
          </p>
        </div>
      </div>
    </article>
  );
}
