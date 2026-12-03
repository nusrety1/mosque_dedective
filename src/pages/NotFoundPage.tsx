import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { useSeo } from '@/hooks/useSeo';

export function NotFoundPage() {
  useSeo({
    title: 'Sayfa bulunamadı',
    description: 'Aradığın sayfa taşınmış veya kaldırılmış olabilir.',
    path: '/404',
    noindex: true,
  });

  return (
    <div className="container-app grid min-h-[60vh] place-items-center py-16 text-center">
      <div>
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-navy-100 text-navy-500">
          <Compass className="h-7 w-7" />
        </span>
        <h1 className="mt-4 font-display text-3xl font-extrabold text-navy-950">Sayfa bulunamadı</h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-navy-500">
          Aradığın adres taşınmış veya hiç var olmamış olabilir. Haritadan devam edebilirsin.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <ButtonLink to="/" variant="primary">
            Ana sayfaya dön
          </ButtonLink>
          <ButtonLink to="/map" variant="outline">
            Haritayı aç
          </ButtonLink>
        </div>
        <p className="mt-4 text-xs text-navy-400">
          Yardım için <Link to="/about" className="font-semibold text-brand-700">hakkında</Link> sayfasına göz at.
        </p>
      </div>
    </div>
  );
}
