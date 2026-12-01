import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Info, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { Logo } from '@/components/layout/Header';

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') ?? '/';
  const { login } = useAuth();

  const [email, setEmail] = useState(isSupabaseConfigured ? '' : 'yusuf.kaya@example.com');
  const [password, setPassword] = useState(isSupabaseConfigured ? '' : 'demo1234');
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
      await login(email, password);
      setPending(false);
      navigate(redirect, { replace: true });
    } catch (cause) {
      setPending(false);
      setError(cause instanceof Error ? cause.message : 'Giriş yapılamadı. Bilgilerini kontrol et.');
    }
  };

  return (
    <div className="container-app grid gap-10 py-10 lg:grid-cols-2 lg:items-center lg:py-16">
      <div className="mx-auto w-full max-w-md">
        <Logo />
        <h1 className="mt-6 font-display text-2xl font-extrabold text-navy-950 sm:text-3xl">
          Tekrar hoş geldin
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-navy-500">
          Yorum yazmak ve öneri göndermek için giriş yap. Kayıt olmadan da her şeyi görüntüleyebilirsin.
        </p>

        {!isSupabaseConfigured ? (
          <div className="mt-6 flex items-start gap-2 rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-sky-800">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Bu bir demo sürümüdür. Kimlik doğrulama backend'i hazır olana kadar girişler cihaz üzerinde
              saklanır; önceden doldurulmuş bilgilerle deneyebilirsin.
            </span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Field label="E-posta">
            <Input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="ornek@eposta.com"
              autoComplete="email"
            />
          </Field>
          <Field label="Şifre">
            <Input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
            />
          </Field>

          {error ? <p className="text-sm font-medium text-rose-600">{error}</p> : null}

          <Button type="submit" block size="lg" disabled={pending}>
            {pending ? 'Giriş yapılıyor...' : 'Giriş yap'}
            {!pending ? <ArrowRight className="h-4 w-4" /> : null}
          </Button>
        </form>

        <div className="mt-6 space-y-3 text-center text-sm">
          <p className="text-navy-500">
            Hesabın yok mu?{' '}
            <Link
              to={`/register?redirect=${encodeURIComponent(redirect)}`}
              className="font-semibold text-brand-700"
            >
              Hızlı kayıt ol
            </Link>
          </p>
          <button
            type="button"
            onClick={() => navigate(redirect || '/')}
            className="focus-ring rounded-full text-sm font-semibold text-navy-500 underline-offset-4 hover:underline"
          >
            Misafir olarak devam et
          </button>
        </div>
      </div>

      <div className="hidden lg:block">
        <div className="card space-y-5 p-8">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <h2 className="font-display text-xl font-extrabold text-navy-950">
            Katkı sağlamak saniyeler sürer
          </h2>
          <ul className="space-y-3 text-sm leading-relaxed text-navy-600">
            <li className="flex gap-2">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              E-posta ile hızlı kayıt ve doğrulama desteği.
            </li>
            <li className="flex gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              Sadece katkı yaparken oturum gerekir; keşfetmek her zaman ücretsiz.
            </li>
          </ul>
          {!isSupabaseConfigured ? (
            <div className="rounded-2xl bg-navy-50 p-4 text-sm text-navy-600">
              <p className="font-semibold text-navy-800">Demo giriş bilgileri</p>
              <p className="mt-1 font-mono text-xs">yusuf.kaya@example.com / demo1234</p>
            </div>
          ) : null}
          <ButtonLink to="/register" variant="outline" block>
            Yeni kayıt akışını gör
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
