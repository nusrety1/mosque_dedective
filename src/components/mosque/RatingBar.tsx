import { cn, scoreTone, TONE_BG } from '@/lib/format';

interface RatingBarProps {
  label: string;
  value: number;
  className?: string;
}

export function RatingBar({ label, value, className }: RatingBarProps) {
  const tone = scoreTone(value);
  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-navy-700">{label}</span>
        <span className="font-bold tabular-nums text-navy-900">{value.toFixed(1)}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-navy-100">
        <div
          className={cn('h-full rounded-full transition-all', TONE_BG[tone])}
          style={{ width: `${(value / 5) * 100}%` }}
        />
      </div>
    </div>
  );
}
