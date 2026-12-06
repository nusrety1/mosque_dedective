-- Mescid Dedektifi - İstanbul Avrupa yakası AVM mescitleri (seed / başlangıç verisi)
-- Kaynak: web araştırması (AVM resmi hizmet/SSS sayfaları, Şikayetvar, Yandex/Apple Maps
--         özellik listeleri, AVM rehberleri). Uydurma veri yoktur; doğrulanamayan alanlar
--         açıkça belirtilmiştir.
--
-- KAPSAM:
--   * Avrupa yakasındaki 22 ilçede tespit edilen 53 açık AVM ve bunların mescit/ibadet odaları.
--   * Belediyelerin kayıtlı cami/mescitleri bu dosyada TEKRAR eklenmez; Avrupa yakası
--     cami/mescitleri zaten 0013_seed_osm_avrupa_yakasi.sql (1417 kayıt, OSM/ODbL) ile
--     sisteme aktarılmıştır. Muhtarlık/belediye kayıtlarındaki ek mescitler o OSM verisiyle
--     büyük ölçüde örtüşür.
--
-- ÖN KOŞUL: 0004_directions.sql ve 0007_amenities.sql çalıştırılmış olmalı.
-- Supabase SQL Editor'de tek seferde çalıştırılabilir. Tekrar çalıştırmaya dayanıklıdır
-- (on conflict (slug) do nothing) -> DB'de zaten kayıtlı kayıtlar yeniden eklenmez.
--
-- NOT: verified = true  -> mescit varlığı resmi/makul kaynakla doğrulandı.
--      verified = false -> AVM kapsamı eklendi; mescit varlığı/kat bilgisi doğrulanamadı,
--                          kullanıcı geri bildirimi bekliyor.
--      photos           -> Storage'daki gerçek mescit görseli (tüm kayıtlar için ortak yer tutucu).
--      Koordinatlar    -> bilanço gereği bazı noktalar AVM binasının kendisi değil,
--                          yakınındaki bir OSM node'undan alınmıştır (yaklaşık).

set search_path = public, extensions;

insert into mosques (
  slug, name, place_type, venue_type, status, location,
  street, district, city, description, directions, photos, amenities, capacity, verified
)
values
  -- ============================ DOĞRULANMIŞ KAYITLAR ============================
  (
    'zorlu-center-mescit', 'Zorlu Center Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.0180366, 41.0664860), 4326)::geography,
    'Levazım Mah.', 'Beşiktaş', 'İstanbul',
    'Zorlu Center içinde bay ve bayan için ayrı mescitler bulunur; Köprü Katı''ında yer alır (resmi web sitesi).',
    'Köprü Katı''ındaki mescit yönlendirmelerini takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu','womens_section']::mosque_amenity[],
    0, true
  ),
  (
    'istinyepark-mescit', 'İstinyePark Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.0326416, 41.1103291), 4326)::geography,
    'İstinye Mah.', 'Sarıyer', 'İstanbul',
    'İstinyePark''ta "Dua Odası" olarak adlandırılan mescit; erkek bölümü ~80-100, kadın bölümü ~30 kişilik kapasiteli ve yenilenmiş.',
    'Dua odası yönlendirmelerini takip edin; mescit otopark hattına yakın konumdadır.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu','womens_section','clean_carpet']::mosque_amenity[],
    0, true
  ),
  (
    'kanyon-mescit', 'Kanyon AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.0112099, 41.0781323), 4326)::geography,
    'Levent Mah.', 'Şişli', 'İstanbul',
    'Kanyon AVM''nin B3 bodrum katındaki "Dua Odası"; ayrı abdesthaneleri bulunur.',
    'Asansörle B3 bodrum katına inin; dua odası tabelasını takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'istanbul-cevahir-mescit', 'İstanbul Cevahir Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.9929943, 41.0626036), 4326)::geography,
    'Mecidiyeköy Mah.', 'Şişli', 'İstanbul',
    'İstanbul Cevahir''in 2. katındaki mescit; yaklaşık 140-150 erkek ve 40-50 kadın kapasiteli.',
    '2. kata çıkıp mescit tabelasını takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu','womens_section']::mosque_amenity[],
    0, true
  ),
  (
    'marmara-forum-mescit', 'Marmara Forum Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.8859104, 40.9967762), 4326)::geography,
    'Cevizlik Mah.', 'Bakırköy', 'İstanbul',
    'Marmara Forum''un resmi hizmetler listesinde mescit yer alır.',
    'AVM içi mescit yönlendirmelerini takip edin; danışmaya da sorabilirsiniz.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'mall-of-istanbul-mescit', 'Mall of İstanbul Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.8075572, 41.0632322), 4326)::geography,
    'Ziya Gökalp Mah.', 'Başakşehir', 'İstanbul',
    'Mall of İstanbul''da iki ibadet odası bulunur: Zemin Kat ve 4. Kat (resmi SSS).',
    'Zemin Kat ve 4. Kat''taki ibadet odaları yönlendirmelerini takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'akmerkez-mescit', 'Akmerkez Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.0269200, 41.0768194), 4326)::geography,
    'Etiler Mah.', 'Beşiktaş', 'İstanbul',
    'Akmerkez''de "Dua Odası" bulunur (resmi web sitesi).',
    'Dua odası tabelalarını takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'galleria-atakoy-mescit', 'Galleria Ataköy Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.8692709, 40.9744561), 4326)::geography,
    'Ataköy 7-8-9-10. Kısım Mah.', 'Bakırköy', 'İstanbul',
    'Galleria Ataköy''de mescit ve ibadet alanı mevcut.',
    'AVM içi mescit yönlendirmelerini takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu','womens_section']::mosque_amenity[],
    0, true
  ),
  (
    'atirus-mescit', 'Atirus AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.5837615, 41.0211953), 4326)::geography,
    'Fatih Mah.', 'Büyükçekmece', 'İstanbul',
    'Atirus AVM''nin 2. katındaki mescit.',
    '2. kattaki mescit tabelasını takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'kale-outlet-center-mescit', 'Kale Outlet Center Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.8780138, 41.0156473), 4326)::geography,
    'Güven Mah.', 'Güngören', 'İstanbul',
    'Kale Outlet Center''ın 1. katındaki mescit.',
    '1. kattaki mescit tabelasını takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'deposite-outlet-mescit', 'Deposite Outlet Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.8095989, 41.0710076), 4326)::geography,
    'İkitelli OSB Mah.', 'Başakşehir', 'İstanbul',
    'Deposite Outlet''in 1. katındaki mescit.',
    '1. kattaki mescit tabelasını takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'flyinn-avm-mescit', 'Flyinn AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.8043463, 40.9728409), 4326)::geography,
    'Şenlikköy Mah.', 'Bakırköy', 'İstanbul',
    'Flyinn AVM''nin mescidi; haftada yaklaşık 1500 kişi tarafından kullanılıyor.',
    'AVM içi mescit yönlendirmelerini takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    '212-outlet-mescit', '212 İstanbul Outlet Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.8102844, 41.0477874), 4326)::geography,
    'Mahmutbey Mah.', 'Bağcılar', 'İstanbul',
    '212 İstanbul Outlet''te mescit, -1. kat (otopark) hattında bulunur; ziyaretçilerin bir kısmı konumunun ücra ve havasız olduğunu bildiriyor.',
    '-1. kat/otopark hattındaki mescit tabelasını takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'marmara-park-mescit', 'Marmara Park Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.6593352, 41.0096781), 4326)::geography,
    'Mevlana Mah.', 'Esenyurt', 'İstanbul',
    'Marmara Park''ın resmi hizmetler listesinde mescit yer alır.',
    'AVM içi mescit yönlendirmelerini takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'aqua-florya-mescit', 'Aqua Florya Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.7958912, 40.9663536), 4326)::geography,
    'Şenlikköy Mah.', 'Bakırköy', 'İstanbul',
    'Aqua Florya''nın üst katındaki mescit; abdest alma alanı mevcut.',
    'Üst kattaki mescit tabelasını takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'olimpa-avm-mescit', 'Olimpa AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.7887229, 41.1094780), 4326)::geography,
    'Başakşehir Mah.', 'Başakşehir', 'İstanbul',
    'Olimpa AVM içindeki mescit, ziyaretçilerin ibadetlerini huzurla gerçekleştirmeleri için hizmet verir (resmi web sitesi).',
    'AVM içi mescit yönlendirmelerini takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'torium-mescit', 'Torium AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.6882402, 41.0038942), 4326)::geography,
    'Turgut Özal Mah.', 'Esenyurt', 'İstanbul',
    'Torium AVM''nin resmi hizmetler listesinde mescit yer alır.',
    'AVM içi mescit yönlendirmelerini takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'vialand-mescit', 'Vialand AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.9230127, 41.0742605), 4326)::geography,
    'Yeşilpınar Mah.', 'Eyüpsultan', 'İstanbul',
    'Vialand AVM''de dua odası bulunur.',
    'AVM içi dua odası yönlendirmelerini takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'venezia-mega-outlet-mescit', 'Venezia Mega Outlet Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.8778410, 41.0801201), 4326)::geography,
    'Karadeniz Mah.', 'Gaziosmanpaşa', 'İstanbul',
    'Venezia Mega Outlet''te bay ve bayan mescit bulunur.',
    'AVM içi bay/bayan mescit yönlendirmelerini takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu','womens_section']::mosque_amenity[],
    0, true
  ),
  (
    'metrocity-mescit', 'Metrocity Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.0136668, 41.0762212), 4326)::geography,
    'Levent Mah.', 'Beşiktaş', 'İstanbul',
    'Metrocity AVM''nin resmi hizmetler listesinde mescit yer alır; ziyaretçilerin bir kısmı otopark yanındaki konumundan şikayetçi.',
    'Otopark hattındaki mescit tabelasını takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'galataport-mescit', 'Galataport Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.9828657, 41.0257757), 4326)::geography,
    'Kemankeş Karamustafa Paşa Mah.', 'Beyoğlu', 'İstanbul',
    'Galataport İstanbul içinde bir adet mescit bulunur (resmi SSS); ziyaretçilerin bir kısmı mescit ve şadırvan alanını küçük buluyor.',
    'B bloktaki mescit yönlendirmelerini takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'biz-cevahir-halic-mescit', 'Biz Cevahir Haliç Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.9452186, 41.0758458), 4326)::geography,
    'Alibeyköy Mah.', 'Eyüpsultan', 'İstanbul',
    'Biz Cevahir Haliç AVM''nin -1. katında bay ve bayan için 2 ayrı mescit bulunur (resmi hizmetler).',
    '-1. kattaki bay/bayan mescitleri kullanın.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu','womens_section']::mosque_amenity[],
    0, true
  ),
  (
    'axis-kagithane-mescit', 'Axis Kağıthane Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.9821142, 41.0863670), 4326)::geography,
    'Merkez Mah.', 'Kağıthane', 'İstanbul',
    'Axis Kağıthane AVM''nin -1. katında bay ve bayan mescit bulunur (resmi web sitesi).',
    '-1. kattaki bay/bayan mescit yönlendirmelerini takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu','womens_section']::mosque_amenity[],
    0, true
  ),
  (
    'historia-mescit', 'Historia AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.9452695, 41.0144443), 4326)::geography,
    'Molla Gürani Mah.', 'Fatih', 'İstanbul',
    'Historia AVM''de mescit, oto yıkama, eczane gibi hizmetler sunulur.',
    'AVM içi mescit yönlendirmelerini takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'trump-avm-mescit', 'Trump AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.9923249, 41.0684206), 4326)::geography,
    'Kuştepe Mah.', 'Şişli', 'İstanbul',
    'Trump AVM''de mescit ve ibadet alanı bulunur.',
    'AVM içi mescit yönlendirmelerini takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'kadir-has-avm-mescit', 'Kadir Has AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.8643173, 40.9960407), 4326)::geography,
    'Bahçelievler Mah.', 'Bahçelievler', 'İstanbul',
    'Kadir Has AVM bünyesinde ibadet alanı/cami bulunur.',
    'AVM içi mescit/cami yönlendirmelerini takip edin.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, true
  ),

  -- ================= DOĞRULANMAMIŞ KAYITLAR (varlık/kat teyit edilemedi) =================
  -- AVM kapsamı tam olsun diye eklenmiştir; mescit varlığı net kaynakla doğrulanamadı.
  -- İsterseniz bu bloğu silerek yalnızca doğrulanmış kayıtları ekleyebilirsiniz.
  (
    'avlu34-mescit', 'Avlu34 Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.7346361, 41.1834805), 4326)::geography,
    'Arnavutköy Merkez Mah.', 'Arnavutköy', 'İstanbul',
    'Arnavutköy''deki Avlu34 AVM''nin mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'pelican-mall-mescit', 'Pelican Mall Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.7148808, 40.9911686), 4326)::geography,
    'Merkez Mah.', 'Avcılar', 'İstanbul',
    'Avcılar''daki Pelican Mall''ın mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'guneslipark-mescit', 'Güneşlipark Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.8243930, 41.0322089), 4326)::geography,
    'Güneşli Mah.', 'Bağcılar', 'İstanbul',
    'Güneşlipark AVM''nin mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'oasis-cadde-mescit', 'Oasis Cadde Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.8112799, 41.0403352), 4326)::geography,
    'Güneşli Mah.', 'Bağcılar', 'İstanbul',
    'Oasis Cadde AVM''nin mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'metroport-mescit', 'MetroPort Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.8626087, 40.9955472), 4326)::geography,
    'Bahçelievler Merkez Mah.', 'Bahçelievler', 'İstanbul',
    'MetroPort AVM''nin mescit bilgisi resmi kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'starcity-outlet-mescit', 'Starcity Outlet Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.8160850, 41.0113930), 4326)::geography,
    'Yenibosna Merkez Mah.', 'Bahçelievler', 'İstanbul',
    'Starcity Outlet''in mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'airport-outlet-center-mescit', 'Airport Outlet Center Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.8307000, 40.9914420), 4326)::geography,
    'Çobançeşme Mah.', 'Bakırköy', 'İstanbul',
    'Airport Outlet Center''ın mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'capacity-avm-mescit', 'Capacity AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.8712904, 40.9775006), 4326)::geography,
    'Osmaniye Mah.', 'Bakırköy', 'İstanbul',
    'Capacity AVM''nin mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'carousel-avm-mescit', 'Carousel AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.8735940, 40.9777262), 4326)::geography,
    'Zuhuratbaba Mah.', 'Bakırköy', 'İstanbul',
    'Carousel AVM''nin mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'koru-florya-mescit', 'Koru Florya Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.7834510, 40.9842677), 4326)::geography,
    'Florya Mah.', 'Bakırköy', 'İstanbul',
    'Koru Florya''nın mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'beylikduzu-migros-avm-mescit', 'Beylikdüzü Migros AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.6587800, 41.0067255), 4326)::geography,
    'Cumhuriyet Mah.', 'Beylikdüzü', 'İstanbul',
    'Beylikdüzü Migros AVM''nin mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'perlavista-mescit', 'Perlavista Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.6274792, 41.0160135), 4326)::geography,
    'Yakuplu Mah.', 'Beylikdüzü', 'İstanbul',
    'Perlavista AVM''nin mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'istiklal-avm-mescit', 'İstiklal AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.9800917, 41.0350410), 4326)::geography,
    'Şahkulu Mah.', 'Beyoğlu', 'İstanbul',
    'İstiklal Caddesi üzerindeki İstiklal AVM''nin mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'akbati-mescit', 'Akbatı Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.6676512, 41.0564904), 4326)::geography,
    'Koza Mah.', 'Esenyurt', 'İstanbul',
    'Akbatı AVM''nin mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'city-center-outlet-mescit', 'City Center Outlet Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.6873592, 41.0196552), 4326)::geography,
    'İstiklal Mah.', 'Esenyurt', 'İstanbul',
    'City Center Outlet''in mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'axis-istanbul-mescit', 'Axis İstanbul Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.9205944, 41.0353585), 4326)::geography,
    'Topçular Mah.', 'Eyüpsultan', 'İstanbul',
    'Axis İstanbul AVM''nin mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'florentia-village-mescit', 'Florentia Village Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.8085240, 41.2463867), 4326)::geography,
    'İhsaniye Mah.', 'Eyüpsultan', 'İstanbul',
    'Florentia Village''ın mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'white-hill-mescit', 'White Hill Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.9313516, 41.0794339), 4326)::geography,
    'Karadolap Mah.', 'Eyüpsultan', 'İstanbul',
    'White Hill AVM''nin mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'arenapark-mescit', 'ArenaPark Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.7909204, 41.0538727), 4326)::geography,
    'Atakent Mah.', 'Küçükçekmece', 'İstanbul',
    'ArenaPark AVM''nin mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'armonipark-mescit', 'ArmoniPark Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.7972860, 41.0068979), 4326)::geography,
    'Tevfikbey Mah.', 'Küçükçekmece', 'İstanbul',
    'ArmoniPark Outlet Center''ın mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'vadistanbul-mescit', 'Vadistanbul Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.9884311, 41.1075562), 4326)::geography,
    'Ayazağa Mah.', 'Sarıyer', 'İstanbul',
    'Vadistanbul AVM''nin mescit bilgisi resmi hizmetler listesinde belirtilmedi; doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'kipa-avm-silivri-mescit', 'Kipa AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.2517732, 41.0774391), 4326)::geography,
    'Alibey Mah.', 'Silivri', 'İstanbul',
    'Silivri''deki Kipa AVM''nin mescit bilgisi net kaynakla doğrulanamadı; Apple Maps''te "Kipa - Vega AVM" olarak geçer.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'vega-istanbul-mescit', 'Vega İstanbul Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.9035172, 41.0927489), 4326)::geography,
    'Yunus Emre Mah.', 'Sultangazi', 'İstanbul',
    'Vega İstanbul AVM''nin mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'citys-nisantasi-mescit', 'City''s Nişantaşı Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.9927692, 41.0508884), 4326)::geography,
    'Teşvikiye Mah.', 'Şişli', 'İstanbul',
    'City''s Nişantaşı AVM''nin mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'ozdilekpark-istanbul-mescit', 'ÖzdilekPark İstanbul Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.0109791, 41.0773250), 4326)::geography,
    'Levent Mah.', 'Şişli', 'İstanbul',
    'ÖzdilekPark İstanbul''un mescit bilgisi resmi hizmetler listesinde belirtilmedi; doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'olivium-outlet-mescit', 'Olivium Outlet Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.9097641, 40.9953354), 4326)::geography,
    'Kazlıçeşme Mah.', 'Zeytinburnu', 'İstanbul',
    'Olivium Outlet Center''ın mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'zeruj-port-mescit', 'Zeruj Port Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(28.9140459, 41.0028709), 4326)::geography,
    'Maltepe Mah.', 'Zeytinburnu', 'İstanbul',
    'Zeruj Port AVM''nin mescit bilgisi net kaynakla doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.',
    array[
      'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
    ],
    '{}'::mosque_amenity[],
    0, false
  )
on conflict (slug) do nothing;
