import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { submitSuggestion, type SuggestionDraft } from '@/lib/api';
import { SUGGESTION_TYPE_LABELS } from '@/lib/format';
import type { Suggestion, SuggestionType } from '@/types';

interface SuggestionFormModalProps {
  open: boolean;
  onClose: () => void;
  mosqueId: string;
  mosqueName: string;
  onSubmitted: (suggestion: Suggestion) => void;
}

const TYPES = Object.keys(SUGGESTION_TYPE_LABELS) as SuggestionType[];

export function SuggestionFormModal({
  open,
  onClose,
  mosqueId,
  mosqueName,
  onSubmitted,
}: SuggestionFormModalProps) {
  const [type, setType] = useState<SuggestionType>('cleaning');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [showName, setShowName] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (draft: SuggestionDraft) => submitSuggestion(draft),
    onSuccess: (suggestion) => {
      onSubmitted(suggestion);
      setType('cleaning');
      setTitle('');
      setBody('');
      setShowName(false);
      setError(null);
      onClose();
    },
  });

  const handleSubmit = () => {
    if (title.trim().length < 5) {
      setError('Başlık en az 5 karakter olmalı.');
      return;
    }
    if (body.trim().length < 15) {
      setError('Öneri metni en az 15 karakter olmalı.');
      return;
    }
    setError(null);
    mutation.mutate({ mosqueId, type, title: title.trim(), body: body.trim(), showName });
  };

  return (
    <Modal open={open} onClose={onClose} title="Öneri gönder" description={mosqueName} size="md">
      <div className="space-y-5">
        <Field label="Öneri kategorisi">
          <Select value={type} onChange={(event) => setType(event.target.value as SuggestionType)}>
            {TYPES.map((key) => (
              <option key={key} value={key}>
                {SUGGESTION_TYPE_LABELS[key]}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Başlık" hint="Kısa ve net bir talep yazın.">
          <Input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Örn. Abdesthane onarımı"
          />
        </Field>

        <Field label="Açıklama" hint="Gözleminizi ve talebinizi somutlaştırın.">
          <Textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Örn. Musluklardan biri akıyor, zemin sürekli ıslak. Acil onarım gerekiyor."
          />
        </Field>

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

        {error ? <p className="text-sm font-medium text-rose-600">{error}</p> : null}

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose}>
            Vazgeç
          </Button>
          <Button onClick={handleSubmit} disabled={mutation.isPending}>
            {mutation.isPending ? 'Gönderiliyor...' : 'Öneriyi gönder'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
