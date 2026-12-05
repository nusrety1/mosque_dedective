import { Star } from 'lucide-react';
import { cn } from '@/lib/format';

const SIZES = {
  sm: 'h-3.5 w-3.5',
  md: 'h-4 w-4',
  lg: 'h-5 w-5',
  xl: 'h-7 w-7',
} as const;

interface StarsProps {
  value: number;
  size?: keyof typeof SIZES;
  className?: string;
}

export function Stars({ value, size = 'md', className }: StarsProps) {
  const percent = Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <div
      className={cn('relative inline-flex shrink-0', className)}
      role="img"
      aria-label={`5 üzerinden ${value.toFixed(1)} puan`}
    >
      <div className="flex shrink-0 gap-0.5 text-navy-200">
        {[0, 1, 2, 3, 4].map((index) => (
          <Star
            key={index}
            className={cn(SIZES[size], 'shrink-0')}
            fill="currentColor"
            strokeWidth={0}
          />
        ))}
      </div>
      <div className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${percent}%` }}>
        <div className="flex w-max gap-0.5 text-amber-400">
          {[0, 1, 2, 3, 4].map((index) => (
            <Star
              key={index}
              className={cn(SIZES[size], 'shrink-0')}
              fill="currentColor"
              strokeWidth={0}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

interface StarInputProps {
  value: number;
  onChange: (value: number) => void;
  size?: keyof typeof SIZES;
  label?: string;
}

export function StarInput({ value, onChange, size = 'xl', label }: StarInputProps) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          aria-label={`${star} yıldız ver`}
          className="focus-ring rounded-md transition-transform hover:scale-110"
        >
          <Star
            className={cn(SIZES[size], star <= value ? 'text-amber-400' : 'text-navy-200')}
            fill="currentColor"
            strokeWidth={0}
          />
        </button>
      ))}
      {label ? <span className="ml-2 text-sm font-semibold text-navy-700">{label}</span> : null}
    </div>
  );
}
