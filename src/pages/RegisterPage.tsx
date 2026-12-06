import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Bell, Check, Heart, MailCheck, MapPin, PartyPopper, UserRound } from 'lucide-react';
import { useAuth, type RegisterResult } from '@/context/AuthContext';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { Logo } from '@/components/layout/Header';
import { AydinlatmaMetni } from '@/components/legal/AydinlatmaMetni';
import { useSeo } from '@/hooks/useSeo';
import { TR_PROVINCES } from '@/data/provinces';
import { cn } from '@/lib/format';

const INTERESTS = [
  'AVM mescidleri',
  'Hastane mescitleri',
  'Yol üstü tesisler',
  'Otogar / havalimanı',
  'Mahalle camileri',
  'Kadın mescid bölümleri',
  'Engelli erişimi',
  'Temizlik denetimi',
];

const STEPS = ['Hesap', 'İlgi alanları', 'Tercihler'];

export function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') ?? '/';
  const { register } = useAuth();

  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('İstanbul');
  const [interests, setInterests] = useState<string[]>(['AVM mescidleri', 'Temizlik denetimi']);
  const [notifyByEmail, setNotifyByEmail] = useState(true);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [outcome, setOutcome] = useState<RegisterResult | null>(null);

  useSeo({
    title: 'Kayıt ol',
    description: 'Mescid Dedektifi hesabı oluştur; mescidleri puanla ve öneri sun.',
    path: '/register',
    noindex: true,
  });

  const toggleInterest = (value: string) => {
    setInterests((prev) => (prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]));
  };

  const next = () => {
    if (step === 0) {
      if (name.trim().length < 3) return setError('Adınızı girin.');
      if (!email.includes('@')) return setError('Geçerli bir e-posta adresi girin.');
      if (password.length < 6) return setError('Şifre en az 6 karakter olmalı.');
    }
    if (step === 1 && interests.length === 0) {
      return setError('En az bir ilgi alanı seçin.');
    }
    if (step === 2 && !consent) {
      return setError('Devam etmek için aydınlatma metnini onaylayın.');
    }
    setError(null);
    setStep((prev) => Math.min(prev + 1, STEPS.length - 1));
  };

  const finish = async () => {
    setPending(true);
    setError(null);
    try {
      const result = await register({ name, email, password, city, interests, notifyByEmail });
      setOutcome(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Kayıt tamamlanamadı. Lütfen tekrar dene.');
    } finally {
      setPending(false);
    }
  };

  if (outcome === 'pending-confirmation') {
    return (
      <div className="container-app grid min-h-[70vh] place-items-center py-12">
        <div className="card w-full max-w-md p-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-700">
            <MailCheck className="h-7 w-7" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-navy-950">E-postanı doğrula</h1>
          <p className="mt-2 text-sm leading-relaxed text-navy-500">
            <strong className="text-navy-800">{email}</strong> adresine bir doğrulama bağlantısı gönderdik.
            Bağlantıya tıkladıktan sonra giriş yapabilirsin.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Button block onClick={() => navigate(`/login?redirect=${encodeURIComponent(redirect)}`)}>
              Giriş sayfasına git
              <ArrowRight className="h-4 w-4" />
            </Button>
            <ButtonLink to="/mosques" variant="outline" block>
              Mescidleri keşfet
            </ButtonLink>
          </div>
          <p className="mt-4 text-xs text-navy-400">
            E-posta gelmediyse spam klasörünü kontrol et.
          </p>
        </div>
      </div>
    );
  }

  if (outcome === 'authenticated') {
    return (
      <div className="container-app grid min-h-[70vh] place-items-center py-12">
        <div className="card w-full max-w-md p-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-700">
            <PartyPopper className="h-7 w-7" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-navy-950">
            Hoş geldin, {name.split(' ')[0]}!
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-navy-500">
            Hesabın oluşturuldu. Artık yorum yazabilir, öneri gönderebilir ve sıralamalara katkı
            sağlayabilirsin.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Button block onClick={() => navigate(redirect, { replace: true })}>
              Uygulamaya devam et
              <ArrowRight className="h-4 w-4" />
            </Button>
            <ButtonLink to="/mosques" variant="outline" block>
              Mescidleri keşfet
            </ButtonLink>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-app py-10 lg:py-16">
      <div className="mx-auto w-full max-w-xl">
        <Logo />
        <h1 className="mt-6 font-display text-2xl font-extrabold text-navy-950 sm:text-3xl">
          Hızlı kayıt ol
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-navy-500">
          Üç kısa adımda tamamla. Kayıt opsiyoneldir; istediğin zaman misafir olarak devam edebilirsin.
        </p>

        {/* Adım göstergesi */}
        <ol className="mt-6 flex items-center gap-2">
          {STEPS.map((label, index) => (
            <li key={label} className="flex flex-1 items-center gap-2">
              <span
                className={cn(
                  'grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold transition-colors',
                  index < step
                    ? 'bg-brand-600 text-white'
                    : index === step
                      ? 'bg-navy-900 text-white'
                      : 'bg-navy-100 text-navy-500',
                )}
              >
                {index < step ? <Check className="h-4 w-4" /> : index + 1}
              </span>
              <span
                className={cn(
                  'hidden text-xs font-semibold sm:block',
                  index <= step ? 'text-navy-800' : 'text-navy-400',
                )}
              >
                {label}
              </span>
              {index < STEPS.length - 1 ? <span className="h-0.5 flex-1 rounded bg-navy-100" /> : null}
            </li>
          ))}
        </ol>

        <div className="card mt-6 p-5 sm:p-6">
          {step === 0 ? (
            <div className="space-y-4">
              <Field label="Ad Soyad">
                <Input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Örn. Ayşe Yılmaz"
                  autoComplete="name"
                />
              </Field>
              <Field label="E-posta" hint="Doğrulama bağlantısı bu adrese gönderilir.">
                <Input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="ornek@eposta.com"
                  autoComplete="email"
                />
              </Field>
              <Field label="Şifre" hint="En az 6 karakter.">
                <Input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  autoComplete="new-password"
                />
              </Field>
              <div className="flex items-start gap-2 rounded-2xl bg-navy-50 px-4 py-3 text-sm text-navy-600">
                <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" />
                Kayıt olmadan da uygulamayı tam olarak kullanabilirsin; hesap sadece katkı içindir.
              </div>
            </div>
          ) : null}

          {step === 1 ? (
            <div className="space-y-5">
              <Field label="Şehir">
                <select
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  className="focus-ring w-full cursor-pointer rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 text-sm text-navy-900"
                >
                  {TR_PROVINCES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </Field>

              <div>
                <p className="text-sm font-semibold text-navy-800">İlgi alanların</p>
                <p className="mt-0.5 text-xs text-navy-500">
                  Sana uygun mescidleri ve önerileri öne çıkarmamızı sağlar.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {INTERESTS.map((item) => {
                    const active = interests.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleInterest(item)}
                        className={cn(
                          'focus-ring inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all',
                          active
                            ? 'border-brand-300 bg-brand-50 text-brand-700'
                            : 'border-navy-200 bg-white text-navy-600 hover:border-navy-300',
                        )}
                      >
                        {active ? <Check className="h-3.5 w-3.5" /> : <Heart className="h-3.5 w-3.5" />}
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-2xl bg-navy-50 px-4 py-3 text-sm text-navy-600">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" />
                Konum izni verdiğinde yakınındaki mescidler otomatik sıralanır.
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-5">
              <label className="flex items-start gap-3 rounded-2xl border border-navy-200 p-4">
                <input
                  type="checkbox"
                  checked={notifyByEmail}
                  onChange={(event) => setNotifyByEmail(event.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-navy-300 text-brand-600 focus:ring-brand-500"
                />
                <span className="text-sm text-navy-700">
                  <span className="flex items-center gap-1.5 font-semibold text-navy-900">
                    <Bell className="h-4 w-4 text-brand-600" />
                    Bildirim almak istiyorum
                  </span>
                  <span className="mt-0.5 block text-xs text-navy-500">
                    Takip ettiğin mescidlerin puanı düştüğünde veya talebin çözüldüğünde haber verelim.
                  </span>
                </span>
              </label>

              <div className="overflow-hidden rounded-2xl border border-navy-200">
                <div className="max-h-44 overflow-y-auto px-4 py-3">
                  <h3 className="text-sm font-bold text-navy-950">Aydınlatma Metni</h3>
                  <div className="mt-2">
                    <AydinlatmaMetni />
                  </div>
                </div>
                <label className="flex items-start gap-3 border-t border-navy-100 bg-navy-50 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(event) => setConsent(event.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-navy-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span className="text-sm font-semibold text-navy-900">
                    Aydınlatma metnini okudum, onaylıyorum.
                  </span>
                </label>
              </div>

              <div className="rounded-2xl bg-brand-50/60 p-4 text-sm text-brand-800">
                <p className="font-semibold">Özet</p>
                <p className="mt-1 text-xs">
                  {name || 'İsimsiz'} · {email || 'e-posta yok'} · {city} · {interests.length} ilgi alanı
                </p>
              </div>
            </div>
          ) : null}

          {error ? <p className="mt-4 text-sm font-medium text-rose-600">{error}</p> : null}

          <div className="mt-6 flex items-center justify-between gap-3">
            {step > 0 ? (
              <Button variant="ghost" onClick={() => setStep((prev) => prev - 1)}>
                <ArrowLeft className="h-4 w-4" />
                Geri
              </Button>
            ) : (
              <Link to="/login" className="text-sm font-semibold text-navy-500">
                Zaten hesabım var
              </Link>
            )}

            {step < STEPS.length - 1 ? (
              <Button onClick={next}>
                Devam et
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={finish} disabled={pending}>
                {pending ? 'Kaydediliyor...' : 'Kaydı tamamla'}
              </Button>
            )}
          </div>
        </div>

        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => navigate(redirect || '/')}
            className="focus-ring rounded-full text-sm font-semibold text-navy-500 underline-offset-4 hover:underline"
          >
            Şimdilik atla, misafir olarak devam et
          </button>
        </div>
      </div>
    </div>
  );
}
