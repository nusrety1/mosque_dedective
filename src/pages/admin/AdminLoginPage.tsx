import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';

/**
 * Yönetici girişi. Normal kullanıcı girişinden ayrıdır ve yalnızca
 * 'admin' rolüne sahip hesapların panele geçmesine izin verir.
 */
export function AdminLoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') ?? '/admin';
  const { login, logout } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!email.includes('@')) {
      setError('Geçerli bir e-posta adresi girin.');
      return;
    }
    if (password.length < 6) {
      setError('Şifre en az 6 karakter olmalı.');
      return;
    }
    setError(null);
    setPending(true);
    try {
      const user = await login(email, password);
      if (user.role !== 'admin') {
        await logout();
        setPending(false);
        setError('Bu hesabın yönetici yetkisi yok.');
        return;
      }
      setPending(false);
      navigate(redirect, { replace: true });
    } catch (cause) {
      setPending(false);
      setError(cause instanceof Error ? cause.message : 'Giriş yapılamadı.');
    }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-navy-950 px-4 py-10">
      <div className="w-full max-w-sm">
        <Link to="/" className="focus-ring mb-6 inline-flex items-center gap-1.5 rounded-full text-sm font-semibold text-navy-300 hover:text-white">
          <ArrowLeft className="h-4 w-4" />
          Siteye dön
        </Link>

        <div className="rounded-3xl border border-navy-800 bg-navy-900 p-6 shadow-lift">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-600/20 text-brand-300">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <h1 className="mt-4 font-display text-xl font-extrabold text-white">Yönetici Girişi</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-navy-300">
            Bu alan yalnızca yönetici yetkisine sahip hesaplar içindir.
          </p>

          {!isSupabaseConfigured ? (
            <p className="mt-4 rounded-2xl bg-navy-800 px-4 py-3 text-xs leading-relaxed text-navy-200">
              Demo modu etkin: <span className="font-semibold text-white">admin</span> ile başlayan bir
              e-posta ve en az 6 karakterli bir şifre ile giriş yapabilirsiniz.
            </p>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <Field label="E-posta" className="[&_span]:text-navy-200">
              <Input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="yonetici@eposta.com"
                autoComplete="email"
              />
            </Field>
            <Field label="Şifre" className="[&_span]:text-navy-200">
              <Input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </Field>

            {error ? (
              <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-300">{error}</p>
            ) : null}

            <Button type="submit" block size="lg" disabled={pending}>
              {pending ? 'Giriş yapılıyor...' : 'Panele giriş yap'}
              {!pending ? <ArrowRight className="h-4 w-4" /> : null}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
