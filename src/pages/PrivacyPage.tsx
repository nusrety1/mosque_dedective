import { useSeo } from '@/hooks/useSeo';

interface Section {
  title: string;
  body: string;
}

/** Uygulamanın gizlilik sözleşmesi (gizlilik politikası) metni. */
const PRIVACY_SECTIONS: Section[] = [
  {
    title: '1. Genel Bilgi',
    body: 'Bu Gizlilik Sözleşmesi, Mescid Dedektifi uygulamasını ("Uygulama") kullanırken kişisel verilerinizin nasıl toplandığını, kullanıldığını, saklandığını ve korunduğunu açıklar. Uygulamayı kullanarak bu sözleşmeyi kabul etmiş sayılırsınız.',
  },
  {
    title: '2. Toplanan Bilgiler',
    body: 'Hesap oluştururken verdiğiniz ad-soyad (isteğe bağlı), e-posta adresi, şehir ve ilgi alanları; gönderdiğiniz yorum, puan, öneri ve fotoğraflar; oturum ve temel kullanım bilgileri. Yakınınızdaki mescidleri sıralayabilmek için yalnızca onay vermeniz halinde konum bilgisi toplanır.',
  },
  {
    title: '3. Bilgilerin Kullanımı',
    body: 'Toplanan bilgiler; hesabınızı oluşturmak ve oturum açmanızı sağlamak, gönderdiğiniz katkıları yayınlamak ve moderasyondan geçirmek, uygulamayı geliştirmek ve size bilgilendirme iletmek amacıyla kullanılır.',
  },
  {
    title: '4. Bilgilerin Paylaşımı',
    body: 'Kişisel verileriniz pazarlama amacıyla üçüncü kişilerle paylaşılmaz veya satılmaz. Veriler güvenli bulut altyapısında (Supabase) saklanır; yalnızca yasal zorunluluk halinde yetkili kurumlarla paylaşılabilir.',
  },
  {
    title: '5. Konum Bilgisi',
    body: 'Konum bilgisi yalnızca yakınınızdaki mescidleri göstermek için, cihaz izni vermeniz halinde ve anlık olarak kullanılır. Konum verisi arka planda takip edilmez ve konum iznini dilediğiniz zaman cihaz ayarlarından kapatabilirsiniz.',
  },
  {
    title: '6. Görünürlük ve Gizlilik Ayarları',
    body: 'Yorum ve önerileriniz varsayılan olarak isminiz maskelenerek gösterilir. İsminizi açıkça göstermeyi yalnızca siz seçebilirsiniz.',
  },
  {
    title: '7. Veri Güvenliği',
    body: 'Verilerinizi yetkisiz erişime karşı korumak için şifreleme ve erişim kontrolü gibi uygun teknik ve idari önlemler uygulanır. Ancak internet üzerinden hiçbir iletim yönteminin %100 güvenli olmadığını hatırlatırız.',
  },
  {
    title: '8. Saklama Süresi',
    body: 'Verileriniz hesabınız aktif olduğu sürece saklanır; talebiniz üzerine veya işleme amacı ortadan kalktığında silinir veya anonimleştirilir.',
  },
  {
    title: '9. Çocukların Gizliliği',
    body: 'Uygulama 13 yaşından küçük çocuklara yönelik değildir ve bilerek onlardan kişisel veri toplamayız.',
  },
  {
    title: '10. Haklarınız',
    body: '6698 sayılı KVKK Madde 11 uyarınca; verilerinizin işlenip işlenmediğini öğrenme, düzeltilmesini, silinmesini veya anonimleştirilmesini isteme ve işlemeye itiraz etme haklarına sahipsiniz.',
  },
  {
    title: '11. Değişiklikler',
    body: 'Bu sözleşme zaman zaman güncellenebilir. Önemli değişiklikler uygulama içinde duyurulur. Güncel sürüm her zaman bu ekranda yayınlanır.',
  },
  {
    title: '12. İletişim',
    body: 'Sözleşme veya verilerinizle ilgili taleplerinizi info@mesciddedektifi.app adresine iletebilirsiniz.',
  },
];

export function PrivacyPage() {
  useSeo({
    title: 'Gizlilik Sözleşmesi',
    description:
      'Mescid Dedektifi gizlilik sözleşmesi: kişisel verilerin toplanması, kullanımı, paylaşımı ve korunmasına ilişkin koşullar.',
    path: '/privacy',
  });

  return (
    <div className="container-app py-10 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <h1 className="font-display text-2xl font-extrabold text-navy-950 sm:text-3xl">
          Gizlilik Sözleşmesi
        </h1>
        <p className="mt-2 text-sm text-navy-500">
          Son güncelleme: Aralık 2026
        </p>

        <div className="card mt-6 space-y-5 p-6 sm:p-8">
          {PRIVACY_SECTIONS.map((section) => (
            <div key={section.title}>
              <h2 className="text-base font-bold text-navy-900">{section.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-navy-600">{section.body}</p>
            </div>
          ))}
        </div>

        <p className="mt-6 text-sm leading-relaxed text-navy-600">
          Kişisel verilerinizin işlenmesine ilişkin detaylı bilgi için uygulama içindeki
          Aydınlatma Metni’ni de inceleyebilirsiniz.
        </p>
      </div>
    </div>
  );
}
