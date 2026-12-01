import { cn, formatRating, scoreTone, TONE_BG, TONE_TEXT } from '@/lib/format';

const SIZES = {
  sm: 'h-7 min-w-7 px-2 text-xs',
  md: 'h-9 min-w-9 px-2.5 text-sm',
  lg: 'h-12 min-w-12 px-3 text-lg',
} as const;

export function ScorePill({
  score,
  size = 'md',
  variant = 'solid',
  className,
}: {
  score: number;
  size?: keyof typeof SIZES;
  variant?: 'solid' | 'text';
  className?: string;
}) {
  const tone = scoreTone(score);
  return (
    <span
      className={cn(
        'inline-grid place-items-center rounded-xl font-bold tabular-nums',
        SIZES[size],
        variant === 'solid' ? cn(TONE_BG[tone], 'text-white shadow-soft') : TONE_TEXT[tone],
        className,
      )}
    >
      {formatRating(score)}
    </span>
  );
}
