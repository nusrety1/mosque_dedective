import { MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Stars } from '@/components/ui/RatingStars';
import { Badge } from '@/components/ui/Badge';
import { formatDistance, formatNumber, mosqueCover, PLACE_TYPE_LABELS, VENUE_TYPE_LABELS, cn } from '@/lib/format';
import type { Mosque } from '@/types';

export interface MosqueCardData extends Mosque {
  distance?: number;
}

interface MosqueCardProps {
  mosque: MosqueCardData;
  emphasis?: 'default' | 'warning' | 'success';
}

const EMPHASIS_RING: Record<'default' | 'warning' | 'success', string> = {
  default: 'hover:border-navy-200',
  warning: 'border-rose-200 hover:border-rose-300',
  success: 'border-brand-200 hover:border-brand-300',
};

export function MosqueCard({ mosque, emphasis = 'default' }: MosqueCardProps) {
  return (
    <Link
      to={`/mosques/${mosque.slug}`}
      className={cn(
        'card group flex h-full flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift',
        EMPHASIS_RING[emphasis],
      )}
    >
      <div className="relative h-40 overflow-hidden bg-navy-100">
        <img
          src={mosqueCover(mosque)}
          alt={mosque.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <Badge tone={mosque.venueType === 'mall' ? 'warn' : 'neutral'} className="shadow-soft">
            {VENUE_TYPE_LABELS[mosque.venueType]}
          </Badge>
          {mosque.status !== 'open' ? (
            <Badge tone="danger" className="shadow-soft">
              {mosque.status === 'closed' ? 'Kapalı' : 'Kısıtlı'}
            </Badge>
          ) : null}
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-navy-950/85 to-transparent p-3">
          <div className="text-white">
            <span className="text-sm font-bold tabular-nums">{mosque.ratings.overall.toFixed(1)}</span>
            <span className="text-xs opacity-80">/5</span>
          </div>
          {typeof mosque.distance === 'number' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-xs font-semibold text-navy-800">
              <MapPin className="h-3 w-3" />
              {formatDistance(mosque.distance)}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 font-display text-base font-bold text-navy-950">{mosque.name}</h3>
        <p className="mt-0.5 line-clamp-1 text-sm text-navy-500">
          {PLACE_TYPE_LABELS[mosque.placeType]} · {mosque.address.district}
        </p>

        <div className="mt-3 flex items-center gap-2">
          <Stars value={mosque.ratings.overall} size="sm" />
          <span className="text-xs font-medium text-navy-500">{formatNumber(mosque.reviewCount)} yorum</span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg bg-navy-50 px-2.5 py-2">
            <p className="text-navy-500">Temizlik</p>
            <p className="font-bold tabular-nums text-navy-900">{mosque.ratings.cleanliness.toFixed(1)}</p>
          </div>
          <div className="rounded-lg bg-navy-50 px-2.5 py-2">
            <p className="text-navy-500">Ulaşım</p>
            <p className="font-bold tabular-nums text-navy-900">{mosque.ratings.accessibility.toFixed(1)}</p>
          </div>
        </div>

        <p className="mt-3 line-clamp-2 flex-1 text-sm leading-relaxed text-navy-600">{mosque.description}</p>
      </div>
    </Link>
  );
}
