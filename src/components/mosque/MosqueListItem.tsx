import { MessageSquare, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ScorePill } from '@/components/ui/ScorePill';
import { formatDistance, formatNumber, mosqueCover, VENUE_TYPE_LABELS } from '@/lib/format';
import type { MosqueCardData } from '@/components/mosque/MosqueCard';

interface MosqueListItemProps {
  mosque: MosqueCardData;
  rank?: number;
}

export function MosqueListItem({ mosque, rank }: MosqueListItemProps) {
  return (
    <Link
      to={`/mosques/${mosque.slug}`}
      className="focus-ring flex items-center gap-3 rounded-2xl border border-navy-100 bg-white p-3 transition-all hover:border-navy-200 hover:shadow-soft"
    >
      {typeof rank === 'number' ? (
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-navy-100 text-xs font-bold text-navy-700">
          {rank}
        </span>
      ) : null}

      <img
        src={mosqueCover(mosque)}
        alt={mosque.name}
        loading="lazy"
        className="h-14 w-14 shrink-0 rounded-xl object-cover"
      />

      <div className="min-w-0 flex-1">
        <h3 className="truncate text-sm font-bold text-navy-950">{mosque.name}</h3>
        <p className="mt-0.5 flex items-center gap-2 truncate text-xs text-navy-500">
          <span className="truncate">
            {VENUE_TYPE_LABELS[mosque.venueType]} · {mosque.address.district}
          </span>
        </p>
        <p className="mt-1 flex items-center gap-3 text-xs text-navy-500">
          <span className="inline-flex items-center gap-1">
            <MessageSquare className="h-3 w-3" />
            {formatNumber(mosque.reviewCount)}
          </span>
          {typeof mosque.distance === 'number' ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {formatDistance(mosque.distance)}
            </span>
          ) : null}
        </p>
      </div>

      <ScorePill score={mosque.ratings.overall} size="sm" />
    </Link>
  );
}
