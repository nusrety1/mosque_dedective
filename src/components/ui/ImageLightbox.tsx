import { useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from '@/lib/format';

interface ImageLightboxProps {
  images: string[];
  index: number;
  open: boolean;
  onClose: () => void;
  onIndexChange?: (index: number) => void;
  alt?: string;
}

/** Görselleri tam ekranda büyütüp incelemek için basit lightbox. */
export function ImageLightbox({
  images,
  index,
  open,
  onClose,
  onIndexChange,
  alt,
}: ImageLightboxProps) {
  const hasMultiple = images.length > 1;

  const go = useCallback(
    (delta: number) => {
      if (!hasMultiple || !onIndexChange) return;
      onIndexChange((index + delta + images.length) % images.length);
    },
    [hasMultiple, onIndexChange, index, images.length],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight') go(1);
      if (event.key === 'ArrowLeft') go(-1);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose, go]);

  if (!open || images.length === 0) return null;

  const current = images[index] ?? images[0];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt ?? 'Görsel'}
      onClick={onClose}
      className="fixed inset-0 z-[1300] flex items-center justify-center bg-navy-950/90 p-4 backdrop-blur-sm"
    >
      <button
        type="button"
        aria-label="Kapat"
        onClick={onClose}
        className="focus-ring absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
      >
        <X className="h-5 w-5" />
      </button>

      {hasMultiple ? (
        <button
          type="button"
          aria-label="Önceki görsel"
          onClick={(event) => {
            event.stopPropagation();
            go(-1);
          }}
          className="focus-ring absolute left-2 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 sm:left-4"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
      ) : null}

      <img
        src={current}
        alt={alt ?? ''}
        onClick={(event) => event.stopPropagation()}
        className={cn(
          'max-h-[90vh] max-w-full rounded-2xl object-contain shadow-lift',
          'animate-rise',
        )}
      />

      {hasMultiple ? (
        <>
          <button
            type="button"
            aria-label="Sonraki görsel"
            onClick={(event) => {
              event.stopPropagation();
              go(1);
            }}
            className="focus-ring absolute right-2 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 sm:right-4"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
          <span className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-white tabular-nums">
            {index + 1} / {images.length}
          </span>
        </>
      ) : null}
    </div>,
    document.body,
  );
}
