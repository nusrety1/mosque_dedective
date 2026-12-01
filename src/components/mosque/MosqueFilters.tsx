import { Search, SlidersHorizontal } from 'lucide-react';
import { Input, Select } from '@/components/ui/Field';
import type { MosqueFilters as Filters, MosqueSort } from '@/lib/api';
import { PLACE_TYPE_LABELS, VENUE_TYPE_LABELS } from '@/lib/format';
import type { PlaceType, VenueType } from '@/types';

const SORT_LABELS: Record<MosqueSort, string> = {
  distance_asc: 'Mesafeye göre',
  rating_desc: 'Puan (yüksek → düşük)',
  rating_asc: 'Puan (düşük → yüksek)',
  reviews_desc: 'En çok yorumlanan',
  name_asc: 'İsme göre (A-Z)',
};

interface MosqueFiltersProps {
  value: Filters;
  onChange: (value: Filters) => void;
  showSearch?: boolean;
}

export function MosqueFilters({ value, onChange, showSearch = true }: MosqueFiltersProps) {
  const update = (patch: Partial<Filters>) => onChange({ ...value, ...patch });

  return (
    <div className="space-y-3">
      {showSearch ? (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
          <Input
            value={value.query ?? ''}
            onChange={(event) => update({ query: event.target.value })}
            placeholder="Mescid, ilçe veya cadde ara"
            aria-label="Ara"
            className="pl-10"
          />
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Select
          aria-label="Mekan türü"
          value={value.venueType ?? 'all'}
          onChange={(event) => update({ venueType: event.target.value as VenueType | 'all' })}
        >
          <option value="all">Tüm mekanlar</option>
          {(Object.keys(VENUE_TYPE_LABELS) as VenueType[]).map((key) => (
            <option key={key} value={key}>
              {VENUE_TYPE_LABELS[key]}
            </option>
          ))}
        </Select>

        <Select
          aria-label="Yapı türü"
          value={value.placeType ?? 'all'}
          onChange={(event) => update({ placeType: event.target.value as PlaceType | 'all' })}
        >
          <option value="all">Tüm yapılar</option>
          {(Object.keys(PLACE_TYPE_LABELS) as PlaceType[]).map((key) => (
            <option key={key} value={key}>
              {PLACE_TYPE_LABELS[key]}
            </option>
          ))}
        </Select>

        <Select
          aria-label="Sıralama"
          value={value.sort ?? 'distance_asc'}
          onChange={(event) => update({ sort: event.target.value as MosqueSort })}
          className="col-span-2 sm:col-span-1"
        >
          {(Object.keys(SORT_LABELS) as MosqueSort[]).map((key) => (
            <option key={key} value={key}>
              {SORT_LABELS[key]}
            </option>
          ))}
        </Select>
      </div>

      <label className="flex items-center gap-2 text-sm font-medium text-navy-700">
        <SlidersHorizontal className="h-4 w-4 text-navy-400" />
        <input
          type="checkbox"
          checked={value.maxRating === 3}
          onChange={(event) => update({ maxRating: event.target.checked ? 3 : undefined })}
          className="h-4 w-4 rounded border-navy-300 text-brand-600 focus:ring-brand-500"
        />
        Sadece sorunlu mescidleri göster (3,0 ve altı)
      </label>
    </div>
  );
}
