import { useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ImagePlus, Info, Loader2, X } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Field, Textarea } from '@/components/ui/Field';
import { StarInput } from '@/components/ui/RatingStars';
import { ScorePill } from '@/components/ui/ScorePill';
import { useAuth } from '@/context/AuthContext';
import { submitReview, type ReviewDraft } from '@/lib/api';
import {
  isAcceptedPhotoType,
  MAX_PHOTO_BYTES,
  MAX_REVIEW_PHOTOS,
  uploadReviewPhoto,
} from '@/lib/storage';
import type { Review } from '@/types';

interface ReviewFormModalProps {
  open: boolean;
  onClose: () => void;
  mosqueId: string;
  mosqueName: string;
  onSubmitted: (review: Review) => void;
}

interface PhotoDraft {
  id: string;
  file: File;
  previewUrl: string;
}

/** Kullanıcıdan istenen alt kriterler. Genel puan bunlardan hesaplanır. */
const CRITERIA = [
  { key: 'cleanliness', label: 'Temizlik' },
  { key: 'accessibility', label: 'Ulaşım / erişim' },
] as const;

type CriterionKey = (typeof CRITERIA)[number]['key'];

const EMPTY_SCORES: Record<CriterionKey, number> = { cleanliness: 0, accessibility: 0 };

/** Genel puan, alt kriterlerin ortalamasıdır (kullanıcıdan ayrıca istenmez). */
function averageScore(values: number[]): number {
  if (values.length === 0) return 0;
  const total = values.reduce((sum, value) => sum + value, 0);
  return Math.round((total / values.length) * 100) / 100;
}

export function ReviewFormModal({
  open,
  onClose,
  mosqueId,
  mosqueName,
  onSubmitted,
}: ReviewFormModalProps) {
  const { user } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [scores, setScores] = useState<Record<CriterionKey, number>>(EMPTY_SCORES);
  const [comment, setComment] = useState('');
  const [showName, setShowName] = useState(false);
  const [photos, setPhotos] = useState<PhotoDraft[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const criterionValues = Object.values(scores);
  const allScored = criterionValues.every((score) => score > 0);
  const overall = averageScore(criterionValues);

  const mutation = useMutation({
    mutationFn: (draft: ReviewDraft) => submitReview(draft),
    onSuccess: (review) => {
      onSubmitted(review);
      reset();
      onClose();
    },
  });

  const clearPhotos = () => {
    setPhotos((prev) => {
      prev.forEach((photo) => URL.revokeObjectURL(photo.previewUrl));
      return [];
    });
  };

  const reset = () => {
    setScores(EMPTY_SCORES);
    setComment('');
    setShowName(false);
    clearPhotos();
    setUploading(false);
    setError(null);
  };

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const next: PhotoDraft[] = [];
    let message: string | null = null;

    for (const file of Array.from(fileList)) {
      if (photos.length + next.length >= MAX_REVIEW_PHOTOS) {
        message = `En fazla ${MAX_REVIEW_PHOTOS} fotoğraf ekleyebilirsiniz.`;
        break;
      }
      if (!isAcceptedPhotoType(file)) {
        message = 'Yalnızca JPEG, PNG, WEBP veya HEIC görseller yüklenebilir.';
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        message = 'Her fotoğraf en fazla 5 MB olabilir.';
        continue;
      }
      next.push({ id: crypto.randomUUID(), file, previewUrl: URL.createObjectURL(file) });
    }

    if (next.length > 0) setPhotos((prev) => [...prev, ...next]);
    setError(message);
  };

  const removePhoto = (id: string) => {
    setPhotos((prev) => {
      const target = prev.find((photo) => photo.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((photo) => photo.id !== id);
    });
  };

  const handleSubmit = async () => {
    if (!allScored) {
      setError('Lütfen tüm kriterleri puanlayın.');
      return;
    }
    if (comment.trim().length < 12) {
      setError('Yorumunuz en az 12 karakter olmalı; gözleminiz daha değerli kılıyor.');
      return;
    }
    if (photos.length > 0 && !user) {
      setError('Fotoğraf yüklemek için oturum açmalısınız.');
      return;
    }

    setError(null);
    try {
      let photoUrls: string[] = [];
      if (photos.length > 0) {
        setUploading(true);
        photoUrls = await Promise.all(
          photos.map((photo) => uploadReviewPhoto(photo.file, user?.id ?? '')),
        );
        setUploading(false);
      }
      mutation.mutate({
        mosqueId,
        ratings: { overall, cleanliness: scores.cleanliness, accessibility: scores.accessibility },
        comment: comment.trim(),
        photos: photoUrls,
        showName,
      });
    } catch (caught) {
      setUploading(false);
      setError(caught instanceof Error ? caught.message : 'Fotoğraflar yüklenemedi.');
    }
  };

  const busy = uploading || mutation.isPending;

  return (
    <Modal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title="Deneyimini paylaş"
      description={mosqueName}
      size="md"
    >
      <div className="space-y-5">
        {!user ? (
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              <span className="font-semibold">Bu yorumu anonim olarak yapıyorsunuz.</span> Giriş
              yapmadığınız için değerlendirmeniz isminiz olmadan, &quot;Anonim&quot; olarak
              yayınlanacak.
            </p>
          </div>
        ) : null}

        <div className="space-y-4 rounded-2xl bg-navy-50 p-4">
          {CRITERIA.map((criterion) => (
            <div key={criterion.key} className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-navy-800">{criterion.label}</span>
              <StarInput
                value={scores[criterion.key]}
                onChange={(value) => setScores((prev) => ({ ...prev, [criterion.key]: value }))}
              />
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50/60 px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-navy-800">Genel puan</p>
            <p className="text-xs text-navy-500">
              Yukarıdaki puanların ortalaması olarak otomatik hesaplanır
            </p>
          </div>
          {allScored ? (
            <ScorePill score={overall} size="md" />
          ) : (
            <span className="text-sm font-semibold text-navy-400">— / 5</span>
          )}
        </div>

        <Field label="Yorumun" hint="Temizlik, abdesthane, tabela, saat bilgisi gibi detaylar çok değerli.">
          <Textarea
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="Örn. Akşam saatlerinde abdesthane çok kalabalık, halılar nemliydi..."
          />
        </Field>

        {user ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-navy-800">Fotoğraflar</span>
              <span className="text-xs text-navy-500">
                {photos.length}/{MAX_REVIEW_PHOTOS}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className="relative aspect-square overflow-hidden rounded-xl border border-navy-100"
                >
                  <img src={photo.previewUrl} alt="Yüklenecek fotoğraf" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removePhoto(photo.id)}
                    aria-label="Fotoğrafı kaldır"
                    className="focus-ring absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-navy-950/70 text-white transition-colors hover:bg-navy-950"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
              {photos.length < MAX_REVIEW_PHOTOS ? (
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="focus-ring flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-navy-200 text-navy-500 transition-colors hover:border-brand-300 hover:bg-brand-50/40 hover:text-brand-700"
                >
                  <ImagePlus className="h-5 w-5" />
                  <span className="text-xs font-semibold">Fotoğraf ekle</span>
                </button>
              ) : null}
            </div>
            <p className="text-xs text-navy-500">
              Temizlik, abdesthane veya tabela fotoğrafı ekleyerek gözlemini güçlendir. (JPEG/PNG/WEBP, en fazla 5 MB)
            </p>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(event) => {
                handleFiles(event.target.files);
                event.target.value = '';
              }}
            />
          </div>
        ) : (
          <div className="flex items-start gap-2.5 rounded-2xl border border-navy-100 bg-white px-4 py-3 text-sm text-navy-600">
            <ImagePlus className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" />
            <span>
              <span className="font-semibold text-navy-800">Fotoğraf eklemek için giriş yapın.</span>{' '}
              Anonim değerlendirmeler puan ve yorumdan oluşur; fotoğraf yükleyebilmek için oturum
              açmanız gerekir.
            </span>
          </div>
        )}

        {user ? (
          <label className="flex items-start gap-2.5 rounded-2xl border border-navy-100 bg-white px-4 py-3 text-sm text-navy-700">
            <input
              type="checkbox"
              checked={showName}
              onChange={(event) => setShowName(event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-navy-300"
            />
            <span>
              <span className="font-semibold text-navy-800">İsmim görünsün</span>
              <span className="mt-0.5 block text-xs text-navy-500">
                İşaretlemezsen ismin maskelenir (örn. N**** Y****); diğer kullanıcılar gerçek adını göremez.
              </span>
            </span>
          </label>
        ) : null}

        {error ? <p className="text-sm font-medium text-rose-600">{error}</p> : null}

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="ghost"
            onClick={() => {
              reset();
              onClose();
            }}
            disabled={busy}
          >
            Vazgeç
          </Button>
          <Button onClick={handleSubmit} disabled={busy}>
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Fotoğraflar yükleniyor...
              </>
            ) : mutation.isPending ? (
              'Gönderiliyor...'
            ) : (
              'Yorumu gönder'
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
