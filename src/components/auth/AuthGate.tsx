import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ButtonLink } from '@/components/ui/Button';

interface AuthGateProps {
  title: string;
  description: string;
  children: ReactNode;
}

/** Kayıt olmadan görüntüleme serbest; katkı (yorum/öneri) için oturum gerekir. */
export function AuthGate({ title, description, children }: AuthGateProps) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (isAuthenticated) return <>{children}</>;

  const redirect = encodeURIComponent(location.pathname);

  return (
    <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-5 text-center">
      <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-brand-100 text-brand-700">
        <Lock className="h-5 w-5" />
      </span>
      <h3 className="mt-3 text-base font-bold text-navy-950">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-navy-600">{description}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <ButtonLink to={`/login?redirect=${redirect}`} variant="primary" size="sm">
          Giriş yap
        </ButtonLink>
        <ButtonLink to={`/register?redirect=${redirect}`} variant="outline" size="sm">
          Hızlı kayıt ol
        </ButtonLink>
      </div>
      <p className="mt-3 text-xs text-navy-500">
        Kayıt olmadan da tüm mescidleri ve yorumları görüntüleyebilirsin.
      </p>
    </div>
  );
}
