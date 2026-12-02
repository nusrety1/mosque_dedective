import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Lightbulb, MessageSquare, MessageSquareWarning, Trash2 } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Tabs } from '@/components/ui/Tabs';
import { Select } from '@/components/ui/Field';
import { Skeleton } from '@/components/ui/Skeleton';
import { Stars } from '@/components/ui/RatingStars';
import {
  deleteAdminReview,
  deleteAdminSuggestion,
  fetchAdminReviews,
  fetchAdminSuggestions,
  setReviewStatus,
  setSuggestionStatus,
} from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import {
  SUGGESTION_STATUS_LABELS,
  SUGGESTION_TYPE_LABELS,
  formatRelativeDate,
} from '@/lib/format';
import type { SuggestionStatus } from '@/types';

type Tab = 'reviews' | 'suggestions';

const REVIEW_FILTERS = [
  { value: 'pending', label: 'Onay bekleyen' },
  { value: 'published', label: 'Yayında' },
  { value: 'all', label: 'Tümü' },
] as const;

const SUGGESTION_FILTERS = [
  { value: 'open', label: 'Beklemede' },
  { value: 'planned', label: 'Planlandı' },
  { value: 'resolved', label: 'Çözüldü' },
  { value: 'all', label: 'Tümü' },
] as const;

export function AdminModerationPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('reviews');
  const [reviewFilter, setReviewFilter] = useState<(typeof REVIEW_FILTERS)[number]['value']>('pending');
  const [suggestionFilter, setSuggestionFilter] =
    useState<(typeof SUGGESTION_FILTERS)[number]['value']>('open');

  const reviewStatus = reviewFilter === 'all' ? '' : reviewFilter;
  const suggestionStatus = suggestionFilter === 'all' ? '' : suggestionFilter;

  const { data: reviews = [], isLoading: reviewsLoading } = useQuery({
    queryKey: queryKeys.adminReviews(reviewStatus),
    queryFn: () => fetchAdminReviews(reviewStatus),
    enabled: tab === 'reviews',
  });

  const { data: suggestions = [], isLoading: suggestionsLoading } = useQuery({
    queryKey: queryKeys.adminSuggestions(suggestionStatus),
    queryFn: () => fetchAdminSuggestions(suggestionStatus),
    enabled: tab === 'suggestions',
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'reviews'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'suggestions'] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.adminStats });
  };

  const reviewStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'published' | 'pending' }) =>
      setReviewStatus(id, status),
    onSuccess: invalidate,
  });

  const reviewDeleteMutation = useMutation({
    mutationFn: (id: string) => deleteAdminReview(id),
    onSuccess: invalidate,
  });

  const suggestionStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: SuggestionStatus }) =>
      setSuggestionStatus(id, status),
    onSuccess: invalidate,
  });

  const suggestionDeleteMutation = useMutation({
    mutationFn: (id: string) => deleteAdminSuggestion(id),
    onSuccess: invalidate,
  });

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl font-extrabold text-navy-950">Moderasyon</h1>
        <p className="mt-1 text-sm text-navy-500">Yorumları ve önerileri inceleyin, yayınlayın veya kaldırın.</p>
      </header>

      <Tabs
        items={[
          { value: 'reviews', label: 'Yorumlar' },
          { value: 'suggestions', label: 'Öneriler' },
        ]}
        value={tab}
        onChange={setTab}
        className="max-w-xs"
      />

      {tab === 'reviews' ? (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {REVIEW_FILTERS.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => setReviewFilter(filter.value)}
                className={
                  reviewFilter === filter.value
                    ? 'focus-ring rounded-full bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white'
                    : 'focus-ring rounded-full bg-navy-100 px-3 py-1.5 text-xs font-semibold text-navy-600'
                }
              >
                {filter.label}
              </button>
            ))}
          </div>

          {reviewsLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : reviews.length === 0 ? (
            <EmptyState icon={MessageSquare} title="Bu filtrede yorum yok" />
          ) : (
            <ul className="space-y-2">
              {reviews.map((review) => (
                <li key={review.id} className="card space-y-3 p-4">
                  <div className="flex items-start gap-3">
                    <Avatar name={review.authorName} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-navy-950">{review.authorName}</span>
                        <Badge tone={review.status === 'published' ? 'brand' : 'warn'}>
                          {review.status === 'published' ? 'Yayında' : 'Onay bekliyor'}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-navy-500">
                        {review.mosqueName} · {formatRelativeDate(review.createdAt)}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <Stars value={review.ratings.overall} size="sm" />
                        <span className="text-xs text-navy-400">
                          Temizlik {review.ratings.cleanliness.toFixed(1)} · Ulaşım{' '}
                          {review.ratings.accessibility.toFixed(1)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-navy-700">{review.comment}</p>
                  {review.photos.length > 0 ? (
                    <div className="flex gap-2 overflow-x-auto no-scrollbar">
                      {review.photos.map((photo, index) => (
                        <img
                          key={index}
                          src={photo}
                          alt="Yorum fotoğrafı"
                          loading="lazy"
                          className="h-20 w-28 shrink-0 rounded-xl border border-navy-100 object-cover"
                        />
                      ))}
                    </div>
                  ) : null}
                  <div className="flex flex-wrap justify-end gap-2 border-t border-navy-100 pt-3">
                    {review.status === 'pending' ? (
                      <Button
                        size="sm"
                        onClick={() => reviewStatusMutation.mutate({ id: review.id, status: 'published' })}
                        disabled={reviewStatusMutation.isPending}
                      >
                        <Check className="h-4 w-4" />
                        Yayınla
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => reviewStatusMutation.mutate({ id: review.id, status: 'pending' })}
                        disabled={reviewStatusMutation.isPending}
                      >
                        Yayından kaldır
                      </Button>
                    )}
                    <button
                      type="button"
                      aria-label="Yorumu sil"
                      onClick={() => {
                        if (window.confirm('Bu yorum kalıcı olarak silinsin mi?')) {
                          reviewDeleteMutation.mutate(review.id);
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
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTION_FILTERS.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => setSuggestionFilter(filter.value)}
                className={
                  suggestionFilter === filter.value
                    ? 'focus-ring rounded-full bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white'
                    : 'focus-ring rounded-full bg-navy-100 px-3 py-1.5 text-xs font-semibold text-navy-600'
                }
              >
                {filter.label}
              </button>
            ))}
          </div>

          {suggestionsLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : suggestions.length === 0 ? (
            <EmptyState icon={Lightbulb} title="Bu filtrede öneri yok" />
          ) : (
            <ul className="space-y-2">
              {suggestions.map((suggestion) => (
                <li key={suggestion.id} className="card space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-navy-950">{suggestion.title}</h3>
                        <Badge tone="neutral">{SUGGESTION_TYPE_LABELS[suggestion.type]}</Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-navy-500">
                        {suggestion.mosqueName} · {suggestion.authorName} ·{' '}
                        {formatRelativeDate(suggestion.createdAt)}
                      </p>
                    </div>
                    <Badge tone="info">
                      <MessageSquareWarning className="h-3.5 w-3.5" />
                      {SUGGESTION_STATUS_LABELS[suggestion.status]}
                    </Badge>
                  </div>
                  <p className="text-sm leading-relaxed text-navy-700">{suggestion.body}</p>
                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-navy-100 pt-3">
                    <label className="flex items-center gap-2 text-xs font-semibold text-navy-500">
                      Durum
                      <Select
                        value={suggestion.status}
                        onChange={(event) =>
                          suggestionStatusMutation.mutate({
                            id: suggestion.id,
                            status: event.target.value as SuggestionStatus,
                          })
                        }
                        className="w-36"
                        disabled={suggestionStatusMutation.isPending}
                      >
                        {(Object.entries(SUGGESTION_STATUS_LABELS) as [SuggestionStatus, string][]).map(
                          ([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ),
                        )}
                      </Select>
                    </label>
                    <button
                      type="button"
                      aria-label="Öneriyi sil"
                      onClick={() => {
                        if (window.confirm('Bu öneri kalıcı olarak silinsin mi?')) {
                          suggestionDeleteMutation.mutate(suggestion.id);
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
          )}
        </div>
      )}
    </div>
  );
}
