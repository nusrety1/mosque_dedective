import {
  Accessibility,
  Archive,
  BookOpen,
  BookText,
  Camera,
  Car,
  Droplets,
  Flame,
  Ribbon,
  Shirt,
  ShowerHead,
  Snowflake,
  Sofa,
  Thermometer,
  Users,
  Waves,
  Wind,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { AMENITY_LABELS, cn } from '@/lib/format';
import type { MosqueAmenity } from '@/types';

export const AMENITY_ICONS: Record<MosqueAmenity, LucideIcon> = {
  wudu: ShowerHead,
  womens_section: Users,
  headscarf: Ribbon,
  skirt: Shirt,
  quran: BookText,
  ac: Snowflake,
  heating: Thermometer,
  ventilation: Wind,
  hot_water: Flame,
  parking: Car,
  accessible: Accessibility,
  shoe_rack: Archive,
  clean_carpet: Waves,
  water_cooler: Droplets,
  library: BookOpen,
  cctv: Camera,
  wheelchair: Sofa,
};

export function AmenityChips({ amenities, className }: { amenities: MosqueAmenity[]; className?: string }) {
  if (amenities.length === 0) {
    return <p className="text-sm text-navy-500">Kayıtlı özellik bulunmuyor.</p>;
  }
  return (
    <ul className={cn('flex flex-wrap gap-2', className)}>
      {amenities.map((amenity) => {
        const Icon = AMENITY_ICONS[amenity];
        return (
          <li key={amenity} className="chip">
            <Icon className="h-3.5 w-3.5 text-brand-600" />
            {AMENITY_LABELS[amenity]}
          </li>
        );
      })}
    </ul>
  );
}
