import { Link } from 'react-router-dom';
import { Building2, Compass, MapPin, MessageSquare, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { IMAGES } from '@/data/images';
import { useSeo } from '@/hooks/useSeo';

const STEPS = [
  {
    icon: MapPin,
    title: '1. Keşfet',
    text: 'Haritadan yakınındaki mescidleri görüntüle. Kayıt olmadan da tüm içeriğe erişebilirsin.',
  },
  {
    icon: MessageSquare,
    title: '2. Değerlendir',
    text: 'Temizlik ve ulaşım kriterlerini puanla, gözlemlerini yorumla ve fotoğrafla belgele.',
  },
  {
    icon: ShieldCheck,
    title: '3. Talep oluştur',
    text: 'Eksikleri somut önerilere dönüştür. Destek arttıkça talep öncelik kazanır.',
  },
  {
    icon: Building2,
    title: '4. Kamuoyu oluştur',
    text: 'Yığılan veriler, yönetimlerin ve işletmelerin gündemine girmesi için baskı oluşturur.',
  },
];

export function AboutPage() {
  useSeo({
    title: 'Hakkında',
    description:
      'Mescid Dedektifi nedir, nasıl çalışır? Umuma açık alanlardaki mescidlerin durumunu topluluk verisiyle görünür kılıyoruz.',
    path: '/about',
  });

  return (
    <div>
      <section className="relative overflow-hidden">
        <img src={IMAGES.entranceSign} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-br from-navy-950/95 to-brand-900/80" />
        <div className="container-app relative py-14 sm:py-20">
          <h1 className="max-w-3xl font-display text-3xl font-extrabold leading-tight text-white sm:text-4xl">
            Umuma açık alanlardaki mescidler de görünür olmayı hak ediyor.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">
            AVM, hastane, otogar, havalimanı ve yol üstü tesislerdeki namaz alanlarının durumu genellikle
            kimsenin sorumluluğunda görünmez. Mescid Dedektifi bu boşluğu topluluk verisiyle kapatmayı
            hedefliyor.
          </p>
        </div>
      </section>

      <div className="container-app space-y-14 py-12">
        <section>
          <h2 className="font-display text-xl font-extrabold text-navy-950 sm:text-2xl">Nasıl çalışır?</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step) => (
              <div key={step.title} className="card p-5">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
                  <step.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3 text-base font-bold text-navy-950">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-navy-600">{step.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="card p-6">
            <h2 className="font-display text-lg font-extrabold text-navy-950">İlkelerimiz</h2>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-navy-600">
              <li className="flex gap-2">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                Yıkıcı değil yapıcı: eleştiri her zaman somut bir iyileştirme önerisiyle gelir.
              </li>
              <li className="flex gap-2">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                Şeffaflık: puanlar ve yorumlar herkese açık, kimse için özel muamele yok.
              </li>
              <li className="flex gap-2">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                Kişisel veri minimumda: katkı sağlamak için sadece temel bilgi yeterli.
              </li>
              <li className="flex gap-2">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                Sahte içerikle mücadele: yorumlar topluluk ve moderasyon kontrolünden geçer.
              </li>
            </ul>
          </div>

          <div className="card p-6">
            <h2 className="font-display text-lg font-extrabold text-navy-950">Neden önemli?</h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[
                { icon: Users, label: 'Topluluk katkısı' },
                { icon: Compass, label: 'Konum doğruluğu' },
                { icon: MessageSquare, label: 'Şeffaf geri bildirim' },
                { icon: ShieldCheck, label: 'Doğrulanmış kayıtlar' },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl bg-navy-50 p-4">
                  <item.icon className="h-5 w-5 text-navy-700" />
                  <p className="mt-2 text-sm font-semibold text-navy-800">{item.label}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-sm leading-relaxed text-navy-600">
              Toplanan veriler; abdesthane bakımı, yönlendirme eksikliği, temizlik sıklığı gibi
              tekrarlayan sorunları tespit etmeyi ve işletmelere geri bildirim kanalı açmayı mümkün kılar.
            </p>
          </div>
        </section>

        <section className="rounded-3xl bg-navy-950 p-6 sm:p-10">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <h2 className="font-display text-2xl font-extrabold text-white">Sıradaki adımlar</h2>
              <p className="mt-3 text-sm leading-relaxed text-white/70">
                Bu sürüm, ürünün arayüz ve akışlarını göstermek için hazırlanmış bir ön izlemedir.
                Aşağıdaki yetenekler backend devreye girdiğinde aktive edilecek.
              </p>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {[
                  'Gerçek kullanıcı hesapları ve doğrulama',
                  'Fotoğraf yükleme ve moderasyon kuyruğu',
                  'Yorum faydalılık oyları ve rozet sistemi',
                  'Yönetim paneli ve talep takibi',
                  'Bildirimler (yakınımdaki kötüleşme uyarısı)',
                  'Açık veri API’si ve harita entegrasyonu',
                ].map((item) => (
                  <li key={item} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/80">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col justify-center gap-3">
              <ButtonLink to="/register" variant="primary" size="lg" block>
                Hızlı Kayıt Ol
              </ButtonLink>
              <ButtonLink to="/map" variant="outline" size="lg" block className="bg-white/10 text-white">
                Haritayı Keşfet
              </ButtonLink>
              <Link to="/mosques/new" className="text-center text-sm font-semibold text-brand-300">
                Mescid ekle →
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
