import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Award, Lightbulb, LogOut, MessageSquare, Settings, Sparkles, TrendingUp } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { AuthGate } from '@/components/auth/AuthGate';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Tabs } from '@/components/ui/Tabs';
import { EmptyState } from '@/components/ui/EmptyState';
import { ReviewCard } from '@/components/mosque/ReviewCard';
import { SuggestionCard } from '@/components/mosque/SuggestionCard';
import { fetchMyReviews, fetchMySuggestions } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { findMosqueById } from '@/data/mosques';
import { useSeo } from '@/hooks/useSeo';
import { formatDate, formatNumber, ROLE_LABELS } from '@/lib/format';

type TabValue = 'reviews' | 'suggestions' | 'settings';

export function ProfilePage() {
  const { user, isAuthenticated, logout } = useAuth();
  const [tab, setTab] = useState<TabValue>('reviews');

  const { data: myReviews = [] } = useQuery({
    queryKey: queryKeys.myReviews,
    queryFn: fetchMyReviews,
    enabled: isAuthenticated,
  });

  const { data: mySuggestions = [] } = useQuery({
    queryKey: queryKeys.mySuggestions,
    queryFn: fetchMySuggestions,
    enabled: isAuthenticated,
  });

  useSeo({
    title: 'Profilim',
    description: 'Yorumların, önerilerin ve topluluk puanların.',
    path: '/profile',
    noindex: true,
  });

  return (
    <div className="container-app py-8">
      <header className="mb-6">
        <h1 className="font-display text-2xl font-extrabold text-navy-950 sm:text-3xl">Profil</h1>
        <p className="mt-1.5 text-sm text-navy-500">Katkıların, puanların ve hesap tercihlerin.</p>
      </header>

      <AuthGate
        title="Profilini görmek için giriş yap"
        description="Katkılarını takip etmek, puan kazanmak ve tercihlerini yönetmek için hızlıca kayıt ol."
      >
        {isAuthenticated && user ? (
          <div className="space-y-6">
            {/* Profil kartı */}
            <div className="card overflow-hidden">
              <div className="h-24 bg-gradient-to-br from-navy-900 via-navy-800 to-brand-800" />
              <div className="flex flex-wrap items-end justify-between gap-4 px-5 pb-5">
                <div className="flex items-end gap-4">
                  <Avatar name={user.name} size="lg" className="-mt-8 ring-4 ring-white" />
                  <div className="pb-1">
                    <h2 className="font-display text-lg font-extrabold text-navy-950">{user.name}</h2>
                    <p className="text-sm text-navy-500">{user.email}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <Badge tone="brand">
                        <Award className="h-3.5 w-3.5" />
                        {ROLE_LABELS[user.role]}
                      </Badge>
                      <Badge tone="neutral">Katılım: {formatDate(user.joinedAt)}</Badge>
                    </div>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={logout}>
                  <LogOut className="h-4 w-4" />
                  Çıkış yap
                </Button>
              </div>
            </div>

            {/* İstatistikler */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Katkı puanı', value: formatNumber(user.points), icon: Sparkles },
                { label: 'Yorum', value: formatNumber(myReviews.length), icon: MessageSquare },
                { label: 'Öneri', value: formatNumber(mySuggestions.length), icon: Lightbulb },
                { label: 'Şehir', value: user.city, icon: TrendingUp },
              ].map((stat) => (
                <div key={stat.label} className="card p-4">
                  <stat.icon className="h-5 w-5 text-brand-600" />
                  <p className="mt-2 font-display text-xl font-extrabold text-navy-950">{stat.value}</p>
                  <p className="text-xs text-navy-500">{stat.label}</p>
                </div>
              ))}
            </div>

            {/* Sekmeler */}
            <Tabs
              items={[
                { value: 'reviews', label: 'Yorumlarım', count: myReviews.length },
                { value: 'suggestions', label: 'Önerilerim', count: mySuggestions.length },
                { value: 'settings', label: 'Tercihler' },
              ]}
              value={tab}
              onChange={setTab}
              className="max-w-lg"
            />

            {tab === 'reviews' ? (
              myReviews.length === 0 ? (
                <EmptyState
                  icon={MessageSquare}
                  title="Henüz yorumun yok"
                  description="Bir mescidi ziyaret et ve deneyimini paylaşarak katkı sağla."
                  action={<ButtonLink to="/mosques">Mescidleri keşfet</ButtonLink>}
                />
              ) : (
                <div className="grid gap-3 lg:grid-cols-2">
                  {myReviews.map((review) => {
                    const mosque = findMosqueById(review.mosqueId);
                    return (
                      <div key={review.id} className="space-y-2">
                        {mosque ? (
                          <Link
                            to={`/mosques/${mosque.slug}`}
                            className="text-sm font-bold text-brand-700 hover:text-brand-800"
                          >
                            {mosque.name} →
                          </Link>
                        ) : null}
                        <ReviewCard review={review} />
                      </div>
                    );
                  })}
                </div>
              )
            ) : null}

            {tab === 'suggestions' ? (
              mySuggestions.length === 0 ? (
                <EmptyState
                  icon={Lightbulb}
                  title="Henüz önerin yok"
                  description="Eksik gördüğün bir konuyu somut talebe dönüştür."
                  action={<ButtonLink to="/mosques">Mescidleri keşfet</ButtonLink>}
                />
              ) : (
                <div className="grid gap-3 lg:grid-cols-2">
                  {mySuggestions.map((suggestion) => {
                    const mosque = findMosqueById(suggestion.mosqueId);
                    return (
                      <div key={suggestion.id} className="space-y-2">
                        {mosque ? (
                          <Link
                            to={`/mosques/${mosque.slug}`}
                            className="text-sm font-bold text-brand-700 hover:text-brand-800"
                          >
                            {mosque.name} →
                          </Link>
                        ) : null}
                        <SuggestionCard suggestion={suggestion} />
                      </div>
                    );
                  })}
                </div>
              )
            ) : null}

            {tab === 'settings' ? (
              <div className="card space-y-5 p-5">
                <div className="flex items-start gap-3">
                  <Settings className="mt-0.5 h-5 w-5 text-navy-400" />
                  <div>
                    <h3 className="text-base font-bold text-navy-950">Hesap tercihleri</h3>
                    <p className="mt-1 text-sm text-navy-500">
                      Bildirim ve gizlilik ayarları backend devreye girdiğinde yönetilebilir olacak.
                    </p>
                  </div>
                </div>
                <ul className="divide-y divide-navy-100 text-sm">
                  {[
                    { label: 'E-posta bildirimleri', value: 'Açık' },
                    { label: 'Konum paylaşımı', value: 'Yalnızca uygulama açıkken' },
                    { label: 'Profil görünürlüğü', value: 'Ad ve rozet görünür' },
                    { label: 'Veri indirme talebi', value: 'Backend ile gelecek' },
                  ].map((row) => (
                    <li key={row.label} className="flex items-center justify-between py-3">
                      <span className="text-navy-700">{row.label}</span>
                      <span className="font-medium text-navy-500">{row.value}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline">Bilgilerimi düzenle</Button>
                  <Button variant="danger" onClick={logout}>
                    <LogOut className="h-4 w-4" />
                    Çıkış yap
                  </Button>
                  <ButtonLink to="/delete-account" variant="ghost">
                    Hesabımı sil
                  </ButtonLink>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </AuthGate>
    </div>
  );
}
