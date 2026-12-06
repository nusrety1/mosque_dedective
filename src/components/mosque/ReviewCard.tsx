import { ThumbsUp } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Stars } from '@/components/ui/RatingStars';
import { ImageLightbox } from '@/components/ui/ImageLightbox';
import { useState } from 'react';
import { cn, formatNumber, formatRelativeDate, ROLE_LABELS } from '@/lib/format';
import type { Review } from '@/types';

export function ReviewCard({ review }: { review: Review }) {
  const [helpful, setHelpful] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const count = review.helpfulCount + (helpful ? 1 : 0);

  return (
    <article className="rounded-2xl border border-navy-100 bg-white p-4">
      <header className="flex items-start gap-3">
        <Avatar name={review.authorName} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-sm font-bold text-navy-950">{review.authorName}</h4>
            {review.authorRole === 'moderator' ? <Badge tone="info">{ROLE_LABELS[review.authorRole]}</Badge> : null}
            {review.authorRole === 'contributor' ? (
              <Badge tone="brand">{ROLE_LABELS[review.authorRole]}</Badge>
            ) : null}
          </div>
          <div className="mt-1 flex items-center gap-2">
            <Stars value={review.ratings.overall} size="sm" />
            <span className="text-xs text-navy-500">
              {formatRelativeDate(review.createdAt)} · {review.visitedAt ? 'ziyaret edildi' : ''}
            </span>
          </div>
        </div>
      </header>

      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-navy-50 px-2.5 py-1 font-medium text-navy-700">
          Temizlik <strong className="tabular-nums">{review.ratings.cleanliness.toFixed(1)}</strong>
        </span>
        <span className="rounded-full bg-navy-50 px-2.5 py-1 font-medium text-navy-700">
          Ulaşım <strong className="tabular-nums">{review.ratings.accessibility.toFixed(1)}</strong>
        </span>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-navy-700">{review.comment}</p>

      {review.photos.length > 0 ? (
        <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar">
          {review.photos.map((photo, index) => (
            <button
              key={index}
              type="button"
              onClick={() => setLightboxIndex(index)}
              aria-label="Fotoğrafı büyüt"
              className="focus-ring h-24 w-32 shrink-0 cursor-zoom-in overflow-hidden rounded-xl border border-navy-100"
            >
              <img
                src={photo}
                alt="Kullanıcı fotoğrafı"
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}

      <footer className="mt-3 flex items-center justify-between border-t border-navy-100 pt-3">
        <button
          type="button"
          onClick={() => setHelpful((prev) => !prev)}
          className={cn(
            'focus-ring inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
            helpful ? 'bg-brand-50 text-brand-700' : 'text-navy-600 hover:bg-navy-100',
          )}
        >
          <ThumbsUp className={cn('h-3.5 w-3.5', helpful && 'fill-current')} />
          Faydalı ({formatNumber(count)})
        </button>
        {review.status === 'pending' ? <span className="text-xs text-amber-600">Onay bekliyor</span> : null}
      </footer>

      <ImageLightbox
        images={review.photos}
        index={lightboxIndex ?? 0}
        open={lightboxIndex !== null}
        onClose={() => setLightboxIndex(null)}
        onIndexChange={setLightboxIndex}
        alt="Kullanıcı fotoğrafı"
      />
    </article>
  );
}
