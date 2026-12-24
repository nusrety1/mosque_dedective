import { useState, type FormEvent } from 'react';
import { CheckCircle2, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { useSeo } from '@/hooks/useSeo';

const CONTACT_EMAIL = 'info@mesciddedektifi.app';

const DELETED_DATA = [
  'Hesabın ve giriş bilgilerin',
  'Profilin: ad-soyad, e-posta, şehir, ilgi alanları ve puanların',
  'Hesabınla yazdığın yorumlar, verdiğin puanlar ve yüklediğin fotoğraflar',
  'Gönderdiğin öneriler',
];

const KEPT_DATA = [
  'Eklediğin mescid kayıtları, seninle bağlantısı kaldırılarak yayında kalır.',
  'Giriş yapmadan gönderdiğin anonim yorumlar hesabınla ilişkili olmadığı için silinmez.',
  'Yorumların, mescidlerin sorumlu kurumlarına giden haftalık e-postalarda isimsiz olarak alıntılanmış olabilir. Kendi arşivimizdeki alıntılar silinir, ancak gönderilmiş e-postalar geri alınamaz.',
];

/** Herkese açık hesap silme sayfası (uygulama mağazalarına verilen URL). */
export function DeleteAccountPage() {
  const { user, deleteAccount } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useSeo({
    title: 'Hesap Silme',
    description:
      'Mescid Dedektifi hesabını ve hesabına bağlı verileri kalıcı olarak nasıl sileceğini öğren, silme işlemini başlat.',
    path: '/delete-account',
  });

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      await deleteAccount(password);
      setDeleted(true);
      window.scrollTo(0, 0);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Hesap silinemedi. Lütfen tekrar dene.');
    } finally {
      setPassword('');
      setPending(false);
    }
  };

  if (deleted) {
    return (
      <div className="container-app py-10 sm:py-14">
        <div className="card mx-auto max-w-xl p-8 text-center" role="status">
          <CheckCircle2 className="mx-auto h-10 w-10 text-brand-600" />
          <h1 className="mt-4 font-display text-2xl font-extrabold text-navy-950">Hesabın silindi</h1>
          <p className="mt-2 text-sm leading-relaxed text-navy-600">
            Hesabın ve hesabına bağlı veriler kalıcı olarak silindi.
          </p>
          <ButtonLink to="/" className="mt-6">
            Ana sayfaya dön
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="container-app py-10 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <h1 className="font-display text-2xl font-extrabold text-navy-950 sm:text-3xl">
          Mescid Dedektifi hesabını sil
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-navy-600">
          Giriş yapıp şifreni onayladığında hesabın hemen ve kalıcı olarak silinir. Bu işlem geri
          alınamaz.
        </p>

        <div className="card mt-6 space-y-5 p-6 sm:p-8">
          <div>
            <h2 className="text-base font-bold text-navy-900">Silinecek veriler</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-navy-600">
              {DELETED_DATA.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-base font-bold text-navy-900">Silinmeyen veriler</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-navy-600">
              {KEPT_DATA.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="card mt-6 p-6 sm:p-8">
          <h2 className="text-base font-bold text-navy-900">Hesabını şimdi sil</h2>
          {user ? (
            <form onSubmit={handleSubmit} className="mt-3 space-y-4">
              <p className="text-sm leading-relaxed text-navy-600">
                Silinecek hesap: <strong className="break-all text-navy-900">{user.email}</strong>
              </p>
              <Field label="Şifren">
                <Input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
              </Field>
              <label className="flex items-start gap-2.5 text-sm text-navy-700">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 shrink-0"
                  checked={confirmed}
                  onChange={(event) => setConfirmed(event.target.checked)}
                />
                Hesabımın ve verilerimin kalıcı olarak silineceğini anladım.
              </label>
              {error ? (
                <p role="alert" className="text-sm font-medium text-rose-600">
                  {error}
                </p>
              ) : null}
              <Button type="submit" variant="danger" disabled={!confirmed || !password || pending}>
                <Trash2 className="h-4 w-4" />
                {pending ? 'Siliniyor...' : 'Hesabımı kalıcı olarak sil'}
              </Button>
            </form>
          ) : (
            <>
              <p className="mt-1.5 text-sm leading-relaxed text-navy-600">
                Hesabın sana ait olduğunu doğrulamak için önce giriş yap. Girişten sonra bu sayfaya
                dönersin.
              </p>
              <ButtonLink to="/login?redirect=%2Fdelete-account" className="mt-4">
                Giriş yap ve devam et
              </ButtonLink>
            </>
          )}
        </div>

        <p className="mt-6 text-sm leading-relaxed text-navy-600">
          Hesabına giremiyor musun? Kayıtlı e-posta adresinden{' '}
          <a
            className="font-semibold text-brand-700 hover:text-brand-800"
            href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Hesap silme talebi')}`}
          >
            {CONTACT_EMAIL}
          </a>{' '}
          adresine “Hesap silme talebi” konusuyla yaz.
        </p>
      </div>
    </div>
  );
}
