import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Logo } from '@/components/layout/Header';

export function Footer() {
  const { isAdmin } = useAuth();
  return (
    <footer className="mt-16 border-t border-navy-100 bg-white">
      <div className="container-app grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-sm leading-relaxed text-navy-500">
            Umuma açık alanlardaki mescidlerin durumunu şeffaf biçimde görünür kılıyor, iyileştirme
            taleplerini kamuoyuna taşıyoruz.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold text-navy-900">Keşfet</h3>
          <ul className="mt-3 space-y-2 text-sm text-navy-500">
            <li>
              <Link className="hover:text-brand-700" to="/map">
                Harita
              </Link>
            </li>
            <li>
              <Link className="hover:text-brand-700" to="/mosques">
                Tüm Mescidler
              </Link>
            </li>
            <li>
              <Link className="hover:text-brand-700" to="/leaderboard">
                Sıralamalar
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold text-navy-900">Katkı Sağla</h3>
          <ul className="mt-2 space-y-2 text-sm text-navy-500">
            <li>
              <Link className="hover:text-brand-700" to="/mosques/new">
                Yeni Mescid Ekle
              </Link>
            </li>
            <li>
              <Link className="hover:text-brand-700" to="/register">
                Hızlı Kayıt Ol
              </Link>
            </li>
            <li>
              <Link className="hover:text-brand-700" to="/about">
                Amaç ve Kapsam
              </Link>
            </li>
            <li>
              <Link className="hover:text-brand-700" to="/delete-account">
                Hesap Silme
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-navy-100 pt-4 pb-28 lg:pb-4">
        <div className="container-app flex flex-col items-center justify-between gap-2 sm:flex-row">
          <p className="text-center text-xs text-navy-400">
            © {new Date().getFullYear()} Mescid Dedektifi · Topluluk katkısıyla geliştiriliyor
          </p>
          <Link
            to={isAdmin ? '/admin' : '/admin/login'}
            className="focus-ring inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium text-navy-300 transition-colors hover:text-navy-600"
          >
            <Lock className="h-3.5 w-3.5" />
            {isAdmin ? 'Yönetim Paneli' : 'Yönetici Girişi'}
          </Link>
        </div>
      </div>
    </footer>
  );
}
