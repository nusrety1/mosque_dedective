import { cn } from '@/lib/format';

interface Section {
  title: string;
  body: string;
}

/** KVKK kapsamında kişisel verilerin işlenmesine ilişkin okunabilir aydınlatma metni. */
const AYDINLATMA_SECTIONS: Section[] = [
  {
    title: 'Veri Sorumlusu',
    body: 'Kişisel verileriniz, veri sorumlusu olarak Mescid Dedektifi ("Uygulama") tarafından, 6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") kapsamında aşağıda açıklandığı şekilde işlenir.',
  },
  {
    title: 'İşlenen Kişisel Veriler',
    body: 'Ad-soyad (isteğe bağlı görünen ad), e-posta adresi, şehir ve ilgi alanları; katkı olarak gönderdiğiniz yorum, puan, öneri ve fotoğraflar; oturum ve temel kullanım bilgileri. Yakınızdaki mescidleri sıralamak için yalnızca izin vermeniz halinde konum bilgisi.',
  },
  {
    title: 'İşleme Amaçları',
    body: 'Hesabınızı oluşturmak ve oturum açmanızı sağlamak, gönderdiğiniz katkıları (yorum, puan, öneri, fotoğraf) yayınlamak ve moderasyondan geçirmek, içeriği geliştirmek ve uygulama içi bildirimleri iletmek.',
  },
  {
    title: 'Hukuki Sebep',
    body: 'Verileriniz, sözleşmenin kurulması ve ifası ile meşru menfaat hukuki sebeplerine dayanılarak; konum ve fotoğraf gibi veriler ise açık rızanıza dayanılarak işlenir.',
  },
  {
    title: 'Aktarım ve Gizlilik',
    body: 'Verileriniz güvenli bulut altyapısında (Supabase) saklanır ve pazarlama amacıyla üçüncü kişilerle paylaşılmaz. Yorum ve önerileriniz varsayılan olarak isminiz maskelenerek gösterilir; isminizi açıkça göstermeyi yalnızca siz seçebilirsiniz.',
  },
  {
    title: 'Saklama Süresi',
    body: 'Verileriniz hesabınız aktif olduğu sürece saklanır; talebiniz üzerine veya amaç ortadan kalktığında silinir.',
  },
  {
    title: 'Haklarınız',
    body: 'KVKK Madde 11 uyarınca; verilerinizin işlenip işlenmediğini öğrenme, düzeltilmesini, silinmesini veya anonimleştirilmesini isteme ve işlemeye itiraz etme haklarına sahipsiniz.',
  },
  {
    title: 'İletişim',
    body: 'Haklarınıza ilişkin taleplerinizi info@mesciddedektifi.app adresine iletebilirsiniz.',
  },
];

export function AydinlatmaMetni({ className }: { className?: string }) {
  return (
    <div className={cn('space-y-3 text-sm leading-relaxed text-navy-600', className)}>
      {AYDINLATMA_SECTIONS.map((section) => (
        <div key={section.title}>
          <h3 className="text-sm font-bold text-navy-900">{section.title}</h3>
          <p className="mt-1">{section.body}</p>
        </div>
      ))}
    </div>
  );
}
