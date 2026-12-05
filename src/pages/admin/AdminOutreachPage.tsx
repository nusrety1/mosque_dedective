import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Eye,
  GraduationCap,
  Hospital,
  Landmark,
  Mail,
  MapPin,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Send,
  Store,
  Trash2,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { Skeleton } from '@/components/ui/Skeleton';
import { Stars } from '@/components/ui/RatingStars';
import { Tabs } from '@/components/ui/Tabs';
import { TR_PROVINCES } from '@/data/provinces';
import {
  deleteOutreachContact,
  fetchAdminMosques,
  fetchOutreachCandidates,
  fetchOutreachContacts,
  fetchOutreachSends,
  fetchOutreachSettings,
  fetchOutreachStats,
  runOutreach,
  setOutreachSettings,
  upsertOutreachContact,
} from '@/lib/api';
import type {
  OutreachCandidate,
  OutreachContact,
  OutreachContactDraft,
  OutreachContactScope,
  OutreachOrgType,
  OutreachRunResult,
  OutreachSend,
} from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import {
  PLACE_TYPE_LABELS,
  VENUE_TYPE_LABELS,
  cn,
  formatNumber,
  formatRating,
  formatRelativeDate,
} from '@/lib/format';

type Tab = 'candidates' | 'contacts' | 'sends';

const SCOPE_LABELS: Record<OutreachContactScope, string> = {
  venue: 'Mekâna özel',
  city: 'İl geneli',
};

const ORG_TYPE_LABELS: Record<OutreachOrgType, string> = {
  mall: 'AVM / işletme yönetimi',
  mosque: 'Cami/mescid derneği-vakfı',
  mufti: 'İl müftülüğü',
  hospital: 'Hastane idaresi',
  university: 'Üniversite',
  other: 'Diğer',
};

const ORG_TYPE_ICONS: Record<OutreachOrgType, typeof Mail> = {
  mall: Store,
  mosque: Building2,
  mufti: Landmark,
  hospital: Hospital,
  university: GraduationCap,
  other: Mail,
};

const SEND_STATUS_LABELS: Record<OutreachSend['status'], string> = {
  queued: 'Sırada',
  sent: 'Gönderildi',
  failed: 'Başarısız',
  skipped: 'Atlandı',
};

const SEND_STATUS_TONES: Record<OutreachSend['status'], 'neutral' | 'brand' | 'warn' | 'danger' | 'info'> = {
  queued: 'info',
  sent: 'brand',
  failed: 'danger',
  skipped: 'neutral',
};

const RATING_OPTIONS = [3.5, 3, 2.5, 4];

/** Türkçe karakterleri sadeleştirip Diyanet e-posta slug'ı üretir. */
function trSlug(value: string): string {
  return value
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '');
}

export function AdminOutreachPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('candidates');
  const [minRating, setMinRating] = useState(3.5);
  const [result, setResult] = useState<OutreachRunResult | null>(null);

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: queryKeys.adminOutreachStats,
    queryFn: fetchOutreachStats,
  });

  const { data: settings } = useQuery({
    queryKey: queryKeys.adminOutreachSettings,
    queryFn: fetchOutreachSettings,
  });
  const serviceEnabled = settings?.emailEnabled ?? false;

  const runMutation = useMutation({
    mutationFn: (dryRun: boolean) => runOutreach(dryRun, minRating),
    onSuccess: (data) => {
      setResult(data);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'outreach'] });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (enabled: boolean) => setOutreachSettings(enabled),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminOutreachSettings });
    },
  });

  const statCards = [
    { label: 'İletişim adresi', value: stats?.contacts, icon: Mail },
    { label: 'Aktif adres', value: stats?.activeContacts, icon: CheckCircle2 },
    { label: 'Bu hafta aday', value: stats?.candidates, icon: AlertTriangle },
    { label: 'Son 7 gün gönderim', value: stats?.sentLast7Days, icon: Send },
    { label: 'Son 7 gün hata', value: stats?.failedLast7Days, icon: XCircle },
  ];

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl font-extrabold text-navy-950">Aksiyon</h1>
        <p className="mt-1 text-sm text-navy-500">
          Düşük puanlı mekânlar için haftalık ziyaretçi değerlendirmelerini özetleyip sorumlu
          kuruluşlara (AVM yönetimi, mescid derneği/vakfı vb.) ve il müftülüklerine hatırlatma
          e-postası gönderin.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {statCards.map((stat) => (
          <div key={stat.label} className="card p-4">
            <stat.icon className="h-5 w-5 text-brand-600" />
            {statsLoading ? (
              <Skeleton className="mt-2 h-7 w-12" />
            ) : (
              <p className="mt-2 font-display text-2xl font-extrabold text-navy-950">
                {formatNumber(stat.value ?? 0)}
              </p>
            )}
            <p className="text-xs text-navy-500">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Servis anahtarı ve gönderim tetikleyicileri */}
      <div className="card space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              className={cn(
                'mt-1 h-2.5 w-2.5 shrink-0 rounded-full',
                serviceEnabled ? 'bg-emerald-500' : 'bg-navy-300',
              )}
            />
            <div>
              <p className="text-sm font-bold text-navy-950">
                Otomatik e-posta servisi {serviceEnabled ? 'açık' : 'kapalı'}
              </p>
              <p className="text-xs text-navy-500">
                {serviceEnabled
                  ? 'Haftalık otomatik gönderim etkin.'
                  : 'Haftalık otomatik gönderim durduruldu. Manuel “Şimdi gönder” yine çalışır.'}
              </p>
            </div>
          </div>
          <Button
            variant={serviceEnabled ? 'outline' : 'primary'}
            onClick={() => toggleMutation.mutate(!serviceEnabled)}
            disabled={toggleMutation.isPending}
          >
            {toggleMutation.isPending ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Power className="h-4 w-4" />
            )}
            {serviceEnabled ? 'Servisi kapat' : 'Servisi aç'}
          </Button>
        </div>

        <div className="flex flex-wrap items-end gap-3 border-t border-navy-100 pt-4">
          <Field label="Puan eşiği" className="w-40">
            <Select
              value={String(minRating)}
              onChange={(event) => {
                setMinRating(Number(event.target.value));
                setResult(null);
              }}
            >
              {RATING_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {formatRating(value)} altı
                </option>
              ))}
            </Select>
          </Field>
          <div className="flex flex-wrap gap-2 pb-0.5">
            <Button
              variant="outline"
              onClick={() => runMutation.mutate(true)}
              disabled={runMutation.isPending}
            >
              <Eye className="h-4 w-4" />
              Kuru çalıştır
            </Button>
            <Button
              onClick={() => {
                if (
                  window.confirm(
                    'Adaylara ait iletişim adreslerine haftalık değerlendirme e-postası gönderilecek. Onaylıyor musunuz?',
                  )
                ) {
                  runMutation.mutate(false);
                }
              }}
              disabled={runMutation.isPending}
            >
              {runMutation.isPending ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Şimdi gönder
            </Button>
          </div>
        </div>

        {toggleMutation.isError ? (
          <p className="text-sm text-rose-600">{(toggleMutation.error as Error).message}</p>
        ) : null}
        {runMutation.isError ? (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {(runMutation.error as Error).message}
          </p>
        ) : null}
      </div>

      {result ? <RunResultPanel result={result} /> : null}

      <Tabs
        items={[
          { value: 'candidates', label: 'Adaylar' },
          { value: 'contacts', label: 'İletişim Adresleri' },
          { value: 'sends', label: 'Gönderim Geçmişi' },
        ]}
        value={tab}
        onChange={setTab}
        className="max-w-lg"
      />

      {tab === 'candidates' ? (
        <CandidatesTab minRating={minRating} />
      ) : tab === 'contacts' ? (
        <ContactsTab />
      ) : (
        <SendsTab />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Adaylar                                                             */
/* ------------------------------------------------------------------ */

function CandidatesTab({ minRating }: { minRating: number }) {
  const { data: candidates = [], isLoading } = useQuery({
    queryKey: queryKeys.adminOutreachCandidates(minRating),
    queryFn: () => fetchOutreachCandidates(minRating),
  });

  const withoutContact = candidates.filter((item) => !item.contact).length;

  return (
    <div className="space-y-4">
      <p className="text-xs text-navy-500">
        {isLoading
          ? 'Yükleniyor…'
          : `${formatNumber(candidates.length)} mescid · ${formatNumber(withoutContact)} adres yok`}
      </p>

      {isLoading ? (
        <Skeleton className="h-28 w-full" />
      ) : candidates.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="Aday mescid yok"
          description={`Son 7 günde değerlendirme alıp ortalaması ${formatRating(minRating)} altında kalan mescid bulunmuyor.`}
        />
      ) : (
        <ul className="space-y-2">
          {candidates.map((candidate) => (
            <li key={candidate.mosque.id}>
              <CandidateCard candidate={candidate} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CandidateCard({ candidate }: { candidate: OutreachCandidate }) {
  const { mosque, weekly, contact } = candidate;
  const OrgIcon = contact ? ORG_TYPE_ICONS[contact.orgType] : Mail;

  return (
    <div className="card space-y-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-navy-950">{mosque.name}</h3>
            <Badge tone="neutral">{PLACE_TYPE_LABELS[mosque.placeType]}</Badge>
            {mosque.venueType !== 'standalone' ? (
              <Badge tone="info">{VENUE_TYPE_LABELS[mosque.venueType]}</Badge>
            ) : null}
          </div>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-navy-500">
            <MapPin className="h-3.5 w-3.5" />
            {mosque.address.district}, {mosque.address.city}
          </p>
        </div>
        <div className="text-right">
          <div className="flex items-center justify-end gap-2">
            <Stars value={weekly.avgOverall} size="sm" />
            <span className="font-display text-lg font-extrabold text-rose-600">
              {formatRating(weekly.avgOverall)}
            </span>
          </div>
          <p className="text-xs text-navy-500">
            Bu hafta {formatNumber(weekly.reviewCount)} değerlendirme
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 rounded-xl bg-navy-50 px-3 py-2 text-xs text-navy-600">
        <span>
          Temizlik <span className="font-bold text-navy-900">{formatRating(weekly.avgCleanliness)}</span>
        </span>
        <span>
          Ulaşım <span className="font-bold text-navy-900">{formatRating(weekly.avgAccessibility)}</span>
        </span>
        <span>
          Genel <span className="font-bold text-navy-900">{formatRating(mosque.ratings.overall)}</span> (
          {formatNumber(mosque.reviewCount)})
        </span>
      </div>

      {weekly.comments.length > 0 ? (
        <ul className="space-y-1.5">
          {weekly.comments.slice(0, 3).map((comment, index) => (
            <li key={index} className="flex gap-2 text-sm leading-relaxed text-navy-700">
              <span className="shrink-0 font-bold text-rose-600">{formatRating(comment.overall)}</span>
              <span className="italic">“{comment.comment}”</span>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="flex items-center gap-2 border-t border-navy-100 pt-3 text-xs">
        <OrgIcon className="h-4 w-4 text-navy-400" />
        {contact ? (
          <span className="font-semibold text-navy-800">
            {contact.email}
            {contact.label ? <span className="font-normal text-navy-500"> · {contact.label}</span> : null}
            {!contact.verified ? <Badge tone="warn" className="ml-2">doğrulanmadı</Badge> : null}
          </span>
        ) : (
          <Badge tone="danger">İletişim adresi atanmamış</Badge>
        )}
      </div>
    </div>
  );
}

function RunResultPanel({ result }: { result: OutreachRunResult }) {
  return (
    <div className="card space-y-3 border-brand-200 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={result.dryRun ? 'info' : 'brand'}>
          {result.dryRun ? 'Kuru çalıştırma' : 'Gönderim tamamlandı'}
        </Badge>
        <span className="text-sm text-navy-600">
          {formatNumber(result.candidateMosques)} mescid · {formatNumber(result.recipients)} alıcı ·{' '}
          {formatNumber(result.sent)} gönderildi · {formatNumber(result.failed)} hata ·{' '}
          {formatNumber(result.skipped)} atlandı
        </span>
      </div>

      {result.withoutContact.length > 0 ? (
        <p className="text-xs text-amber-700">
          Adres atanmamış {formatNumber(result.withoutContact.length)} mescid:{' '}
          {result.withoutContact.slice(0, 6).join(', ')}
          {result.withoutContact.length > 6 ? '…' : ''}
        </p>
      ) : null}

      <ul className="divide-y divide-navy-100">
        {result.results.map((item) => (
          <li key={item.email} className="space-y-1.5 py-2.5 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-navy-900">{item.email}</span>
              <span className="flex items-center gap-2">
                <span className="text-xs text-navy-500">{formatNumber(item.mosqueCount)} mescid</span>
                <Badge tone={item.error ? 'danger' : item.status === 'sent' ? 'brand' : 'neutral'}>
                  {item.error ? 'Hata' : SEND_STATUS_LABELS[item.status as OutreachSend['status']] ?? item.status}
                </Badge>
              </span>
            </div>
            {item.subject ? <p className="text-xs text-navy-500">{item.subject}</p> : null}
            {item.error ? <p className="text-xs text-rose-600">{item.error}</p> : null}
            {item.text ? (
              <details className="group">
                <summary className="cursor-pointer text-xs font-semibold text-brand-700">
                  E-posta içeriğini gör
                </summary>
                <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded-xl bg-navy-50 p-3 text-xs leading-relaxed text-navy-700">
                  {item.text}
                </pre>
              </details>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* İletişim adresleri                                                  */
/* ------------------------------------------------------------------ */

function ContactsTab() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<OutreachContact | null>(null);
  const [creating, setCreating] = useState(false);

  const { data: contacts = [], isLoading } = useQuery({
    queryKey: queryKeys.adminOutreachContacts,
    queryFn: fetchOutreachContacts,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteOutreachContact(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminOutreachContacts });
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminOutreachStats });
    },
  });

  const onSaved = () => {
    setCreating(false);
    setEditing(null);
    void queryClient.invalidateQueries({ queryKey: queryKeys.adminOutreachContacts });
    void queryClient.invalidateQueries({ queryKey: queryKeys.adminOutreachStats });
  };

  const grouped: Record<OutreachContactScope, OutreachContact[]> = {
    venue: [],
    city: [],
  };
  for (const contact of contacts) grouped[contact.scope].push(contact);

  const showForm = creating || editing !== null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-navy-500">
          {formatNumber(contacts.length)} adres · {formatNumber(grouped.venue.length)} mekâna özel ·{' '}
          {formatNumber(grouped.city.length)} il geneli
        </p>
        <Button
          size="sm"
          onClick={() => {
            setEditing(null);
            setCreating((value) => !value);
          }}
        >
          <Plus className="h-4 w-4" />
          Yeni adres
        </Button>
      </div>

      {showForm ? (
        <ContactFormCard
          key={editing?.id ?? 'new'}
          initial={editing}
          onSaved={onSaved}
          onCancel={() => {
            setCreating(false);
            setEditing(null);
          }}
        />
      ) : null}

      {isLoading ? (
        <Skeleton className="h-24 w-full" />
      ) : contacts.length === 0 ? (
        <EmptyState
          icon={Mail}
          title="Kayıtlı adres yok"
          description="Sorumlu kuruluş (mescid/AVM) veya il müftülüğü iletişim adreslerini ekleyerek başlayın."
        />
      ) : (
        (Object.keys(grouped) as OutreachContactScope[]).map((scope) =>
          grouped[scope].length === 0 ? null : (
            <section key={scope} className="space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-wide text-navy-400">
                {SCOPE_LABELS[scope]}
                <span className="ml-2 font-normal normal-case text-navy-400">
                  {scope === 'venue'
                    ? 'Yalnızca seçilen mekân için geçerli'
                    : 'İl genelinde paylaşılan adres'}
                </span>
              </h2>
              <ul className="space-y-2">
                {grouped[scope].map((contact) => (
                  <li key={contact.id}>
                    <ContactRow
                      contact={contact}
                      onEdit={() => {
                        setCreating(false);
                        setEditing(contact);
                      }}
                      onDelete={() => {
                        if (window.confirm(`${contact.email} adresi silinsin mi?`)) {
                          deleteMutation.mutate(contact.id);
                        }
                      }}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ),
        )
      )}
    </div>
  );
}

function ContactRow({
  contact,
  onEdit,
  onDelete,
}: {
  contact: OutreachContact;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const Icon = ORG_TYPE_ICONS[contact.orgType];
  return (
    <div className="card flex items-center gap-3 p-3.5">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-navy-100 text-navy-600">
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-sm font-bold text-navy-950">{contact.email}</span>
          <Badge tone="info">{ORG_TYPE_LABELS[contact.orgType]}</Badge>
          {contact.active ? (
            <Badge tone="brand">aktif</Badge>
          ) : (
            <Badge tone="neutral">pasif</Badge>
          )}
          {contact.verified ? null : <Badge tone="warn">doğrulanmadı</Badge>}
        </div>
        <p className="truncate text-xs text-navy-500">
          {contact.scope === 'venue' && contact.mosqueName
            ? contact.mosqueName
            : contact.label || (contact.city ?? '—')}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          aria-label="Düzenle"
          onClick={onEdit}
          className="focus-ring grid h-9 w-9 place-items-center rounded-full text-navy-500 transition-colors hover:bg-navy-100"
        >
          <Pencil className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Sil"
          onClick={onDelete}
          className="focus-ring grid h-9 w-9 place-items-center rounded-full text-rose-500 transition-colors hover:bg-rose-50"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function ContactFormCard({
  initial,
  onSaved,
  onCancel,
}: {
  initial: OutreachContact | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [scope, setScope] = useState<OutreachContactScope>(initial?.scope ?? 'venue');
  const [orgType, setOrgType] = useState<OutreachOrgType>(initial?.orgType ?? 'other');
  const [email, setEmail] = useState(initial?.email ?? '');
  const [label, setLabel] = useState(initial?.label ?? '');
  const [city, setCity] = useState(initial?.city ?? '');
  const [mosqueId, setMosqueId] = useState(initial?.mosqueId ?? '');
  const [mosqueName, setMosqueName] = useState(initial?.mosqueName ?? '');
  const [mosqueQuery, setMosqueQuery] = useState('');
  const [verified, setVerified] = useState(initial?.verified ?? false);
  const [active, setActive] = useState(initial?.active ?? true);
  const [note, setNote] = useState(initial?.note ?? '');

  const { data: mosqueResults, isFetching: mosqueSearching } = useQuery({
    queryKey: queryKeys.adminMosques(mosqueQuery, 1),
    queryFn: () => fetchAdminMosques(mosqueQuery, 1),
    enabled: scope === 'venue' && mosqueQuery.trim().length >= 2,
  });

  const mutation = useMutation({
    mutationFn: (draft: OutreachContactDraft) => upsertOutreachContact(draft),
    onSuccess: onSaved,
  });

  const emailValid = /.+@.+\..+/.test(email.trim());
  const canSubmit =
    emailValid &&
    (scope === 'city' ? city.trim().length > 0 : mosqueId.trim().length > 0) &&
    !mutation.isPending;

  const handleScopeChange = (next: OutreachContactScope) => {
    setScope(next);
    setOrgType(next === 'city' ? 'mufti' : 'other');
  };

  const handleOrgTypeChange = (next: OutreachOrgType) => {
    setOrgType(next);
    if (next === 'mufti' && city) setEmail(`${trSlug(city)}@diyanet.gov.tr`);
  };

  const handleSubmit = () => {
    const draft: OutreachContactDraft = {
      id: initial?.id,
      scope,
      orgType,
      email: email.trim(),
      label: label.trim(),
      city: scope === 'city' ? city : null,
      mosqueId: scope === 'venue' ? mosqueId : null,
      verified,
      active,
      note: note.trim(),
    };
    mutation.mutate(draft);
  };

  return (
    <div className="card space-y-4 border-brand-200 p-4">
      <h2 className="text-sm font-bold text-navy-900">
        {initial ? 'Adresi düzenle' : 'Yeni iletişim adresi'}
      </h2>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="Kapsam"
          hint={
            scope === 'venue'
              ? 'Yalnızca seçilen mekân için geçerli adres.'
              : 'İl genelinde paylaşılan adres.'
          }
        >
          <Select
            value={scope}
            onChange={(event) => handleScopeChange(event.target.value as OutreachContactScope)}
          >
            {(Object.keys(SCOPE_LABELS) as OutreachContactScope[]).map((value) => (
              <option key={value} value={value}>
                {SCOPE_LABELS[value]}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Kuruluş türü">
          <Select
            value={orgType}
            onChange={(event) => handleOrgTypeChange(event.target.value as OutreachOrgType)}
          >
            {(Object.keys(ORG_TYPE_LABELS) as OutreachOrgType[]).map((value) => (
              <option key={value} value={value}>
                {ORG_TYPE_LABELS[value]}
              </option>
            ))}
          </Select>
        </Field>

        {scope === 'venue' ? (
          <Field
            label="Bağlı olduğu mekân"
            className="sm:col-span-2"
            hint="Sorumlu kuruluşu (AVM yönetimi, cami/mescid derneği-vakfı, hastane vb.) atamak istediğiniz mekânı arayıp seçin."
          >
            <div className="space-y-2">
              <Input
                value={mosqueQuery}
                placeholder="Mekân adı ara…"
                onChange={(event) => setMosqueQuery(event.target.value)}
              />
              {mosqueId ? (
                <p className="flex items-center gap-1.5 text-xs font-semibold text-brand-700">
                  <Building2 className="h-3.5 w-3.5" />
                  {mosqueName}
                  <button
                    type="button"
                    className="text-navy-400 hover:text-rose-500"
                    onClick={() => {
                      setMosqueId('');
                      setMosqueName('');
                    }}
                  >
                    kaldır
                  </button>
                </p>
              ) : mosqueQuery.trim().length >= 2 ? (
                <ul className="max-h-44 overflow-auto rounded-xl border border-navy-100">
                  {mosqueSearching ? (
                    <li className="px-3 py-2 text-xs text-navy-400">Aranıyor…</li>
                  ) : (mosqueResults?.items.length ?? 0) === 0 ? (
                    <li className="px-3 py-2 text-xs text-navy-400">Sonuç yok</li>
                  ) : (
                    mosqueResults?.items.map((mosque) => (
                      <li key={mosque.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setMosqueId(mosque.id);
                            setMosqueName(`${mosque.name} · ${mosque.address.district}`);
                            setMosqueQuery('');
                            if (!label) setLabel(mosque.name);
                          }}
                          className="focus-ring flex w-full flex-col items-start px-3 py-2 text-left text-sm hover:bg-navy-50"
                        >
                          <span className="font-semibold text-navy-900">{mosque.name}</span>
                          <span className="text-xs text-navy-500">
                            {mosque.address.district}, {mosque.address.city}
                          </span>
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              ) : null}
            </div>
          </Field>
        ) : (
          <Field
            label="İl"
            className="sm:col-span-2"
            hint="Bu ildeki, mekâna özel adresi olmayan tüm mekânlar için kullanılır."
          >
            <Select
              value={city}
              onChange={(event) => {
                const next = event.target.value;
                setCity(next);
                if (next && orgType === 'mufti') setEmail(`${trSlug(next)}@diyanet.gov.tr`);
              }}
            >
              <option value="">İl seçin</option>
              {TR_PROVINCES.map((province) => (
                <option key={province} value={province}>
                  {province}
                </option>
              ))}
            </Select>
          </Field>
        )}

        <Field
          label="E-posta"
          hint={orgType === 'mufti' ? 'İl seçilince müftülük adresi otomatik doldurulur.' : undefined}
        >
          <Input
            type="email"
            value={email}
            placeholder={orgType === 'mufti' ? 'il@diyanet.gov.tr' : 'iletisim@ornek.com'}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>

        <Field label="Etiket" hint="Görünen ad. Örn. “Giresun İl Müftülüğü”, “Forum AVM Yönetimi”.">
          <Input
            value={label}
            placeholder="Görünen ad"
            onChange={(event) => setLabel(event.target.value)}
          />
        </Field>

        <Field label="Not" className="sm:col-span-2">
          <Textarea
            value={note}
            placeholder="Adresle ilgili notlar (opsiyonel)"
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>
      </div>

      <div className="flex flex-wrap items-center gap-5">
        <label className="flex items-center gap-2 text-sm font-semibold text-navy-700">
          <input
            type="checkbox"
            checked={verified}
            onChange={(event) => setVerified(event.target.checked)}
            className="h-4 w-4 rounded border-navy-300 text-brand-600 focus-ring"
          />
          Adres doğrulandı
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold text-navy-700">
          <input
            type="checkbox"
            checked={active}
            onChange={(event) => setActive(event.target.checked)}
            className="h-4 w-4 rounded border-navy-300 text-brand-600 focus-ring"
          />
          Gönderimlerde kullan
        </label>
      </div>

      {mutation.isError ? (
        <p className="text-sm text-rose-600">{(mutation.error as Error).message}</p>
      ) : null}

      <div className="flex justify-end gap-2 border-t border-navy-100 pt-3">
        <Button variant="outline" size="sm" onClick={onCancel} disabled={mutation.isPending}>
          İptal
        </Button>
        <Button size="sm" onClick={handleSubmit} disabled={!canSubmit}>
          {mutation.isPending ? <RefreshCw className="h-4 w-4 animate-spin" /> : null}
          Kaydet
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Gönderim geçmişi                                                    */
/* ------------------------------------------------------------------ */

function SendsTab() {
  const { data: sends = [], isLoading } = useQuery({
    queryKey: queryKeys.adminOutreachSends,
    queryFn: fetchOutreachSends,
  });

  if (isLoading) return <Skeleton className="h-28 w-full" />;

  if (sends.length === 0) {
    return (
      <EmptyState
        icon={Send}
        title="Henüz gönderim yok"
        description="İlk haftalık hatırlatma gönderildiğinde burada listelenir."
      />
    );
  }

  return (
    <ul className="space-y-2">
      {sends.map((send) => (
        <li key={send.id} className="card space-y-2 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-navy-950">{send.recipientEmail}</span>
                <Badge tone={SEND_STATUS_TONES[send.status]}>{SEND_STATUS_LABELS[send.status]}</Badge>
                <Badge tone="neutral">{ORG_TYPE_LABELS[send.contactOrgType]}</Badge>
              </div>
              <p className="mt-0.5 truncate text-xs text-navy-500">{send.subject}</p>
            </div>
            <span className="shrink-0 text-xs text-navy-400">
              {formatRelativeDate(send.sentAt ?? send.createdAt)}
            </span>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-navy-500">
            <span>{formatNumber(send.mosqueCount)} mescid</span>
            <span>{send.recipientName || '—'}</span>
            {send.providerMessageId ? (
              <span className="truncate font-mono">{send.providerMessageId}</span>
            ) : null}
          </div>
          {send.error ? <p className="text-xs text-rose-600">{send.error}</p> : null}
        </li>
      ))}
    </ul>
  );
}
