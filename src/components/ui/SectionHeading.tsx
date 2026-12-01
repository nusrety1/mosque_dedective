import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/format';

interface SectionHeadingProps {
  title: string;
  description?: string;
  actionLabel?: string;
  actionTo?: string;
  icon?: ReactNode;
  className?: string;
}

export function SectionHeading({
  title,
  description,
  actionLabel,
  actionTo,
  icon,
  className,
}: SectionHeadingProps) {
  return (
    <div className={cn('mb-4 flex items-end justify-between gap-4', className)}>
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold text-navy-950 sm:text-xl">
          {icon}
          {title}
        </h2>
        {description ? <p className="mt-1 text-sm text-navy-500">{description}</p> : null}
      </div>
      {actionLabel && actionTo ? (
        <Link
          to={actionTo}
          className="focus-ring shrink-0 rounded-full text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800"
        >
          {actionLabel} →
        </Link>
      ) : null}
    </div>
  );
}
