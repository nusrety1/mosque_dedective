-- Mescid Dedektifi - İstanbul Avrupa yakası AVM mescitleri (EK / kapsam genişletme)
-- Bu dosya 0021_seed_avm_avrupa.sql dosyasına EK'tir; orada yer almayan AVM'leri ekler.
-- Kaynak: OpenStreetMap shop=mall export (ODbL, www.openstreetmap.org) ve Nominatim
--         ters geokodlama. AVM adı, konumu ve ilçesi açık kaynaktan alınmıştır; UYDURMA VERİ YOKTUR.
--
-- KAPSAM:
--   * Avrupa yakasında tespit edilen ve 0021 dosyasında BULUNMAYAN 34 AVM ve bunların
--     mescit/ibadet odaları (place_type='prayer_room', venue_type='mall').
--   * Mescit varlığı ve kat bilgisi adres bazında resmi kaynakla doğrulanamadığı için
--     tüm kayıtlar verified = false olarak eklenmiştir. Doğrulanan kayıtlar zamanla
--     güncellenebilir.
--
-- ÖN KOŞUL: 0001_init.sql, 0004_directions.sql çalıştırılmış olmalı.
-- Supabase SQL Editor'de tek seferde çalıştırılabilir. Tekrar çalıştırmaya dayanıklıdır:
--   * isim (Türkçe büyük/küçük harf duyarsız, trim) ile tekilleştirme,
--   * on conflict (slug) do nothing.
--
-- AVM ENVANTERİ (bu dosyada eklenenler; önce AVM, parantez içinde ilçesi):
--   1) Forum İstanbul (Bayrampaşa)          18) LOCA İstanbul (Başakşehir)
--   2) Ataköy Plus (Bakırköy)                19) Maxi AVM (Silivri)
--   3) Ataköy Marina Park (Bakırköy)         20) Merkez Kayaşehir (Başakşehir)
--   4) Atrium (Bakırköy)                     21) Merter Platform (Güngören)
--   5) Beylicium (Beylikdüzü)                22) Metronom (Başakşehir)
--   6) Brand İstanbul Park (Beylikdüzü)      23) MİSSTANBUL (Başakşehir)
--   7) Ekinoks Beylikdüzü (Beylikdüzü)       24) Parkway (Esenyurt)
--   8) First Avenue (Büyükçekmece)           25) Prestige Mall (Başakşehir)
--   9) İstanbul Outlet Park (Büyükçekmece)   26) Real Merter (Güngören)
--  10) Paradise (Beylikdüzü)                 27) Show Center (Zeytinburnu)
--  11) Park Teras (Beylikdüzü)               28) Showland (Sultangazi)
--  12) White Corner (Beylikdüzü)             29) Sultantown (Sultangazi)
--  13) Beylik 2 (Beylikdüzü)                 30) Terasium (Başakşehir)
--  14) Collesium Mall (Güngören)             31) UNIQ İstanbul (Sarıyer)
--  15) Eyüp Park Residence (Eyüpsultan)      32) Medikule (Başakşehir)
--  16) Güngören Park (Güngören)              33) Grand Pera (Beyoğlu)
--  17) Ihlamur (Küçükçekmece)                34) Eskule (Esenyurt)
--
-- Mescit kayıtları (aşağıdaki insert): her AVM için bir ibadet alanı kaydı.

set search_path = public, extensions;

insert into mosques (
  slug, name, place_type, venue_type, status, location,
  street, district, city, description, directions, photos, amenities, capacity, verified
)
select
  v.slug,
  v.name,
  'prayer_room'::place_type,
  'mall'::venue_type,
  'open'::mosque_status,
  ST_SetSRID(ST_MakePoint(v.lon::double precision, v.lat::double precision), 4326)::geography,
  v.street,
  v.district,
  'İstanbul',
  v.description,
  v.directions,
  array[
    'https://pigmbstltwektorjxrmz.supabase.co/storage/v1/object/public/mosque-photos/mosques/6e9d970d-3ae9-440a-ae99-e2422f4b0f66.jpeg'
  ]::text[],
  '{}'::mosque_amenity[],
  0,
  false
from (values
  ('forum-istanbul-mescit', 'Forum İstanbul Mescidi', 'Kocatepe Mah.', 'Bayrampaşa', 28.897651, 41.046855,
   'Forum İstanbul, Avrupa yakasında Bayrampaşa ilçesinde yer alan büyük ölçekli bir alışveriş merkezidir. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('atakoy-plus-mescit', 'Ataköy Plus AVM Mescidi', 'Ataköy 2-5-6. Kısım Mah.', 'Bakırköy', 28.850444, 40.978465,
   'Ataköy Plus AVM, Avrupa yakasında Bakırköy ilçesinde yer alır. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('atakoy-marina-park-mescit', 'Ataköy Marina Park Mescidi', 'Zeytinlik Mah.', 'Bakırköy', 28.875703, 40.973019,
   'Ataköy Marina Park, Avrupa yakasında Bakırköy ilçesinde yer alan bir alışveriş merkezidir. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('atrium-mescit', 'Atrium AVM Mescidi', 'Ataköy 7-8-9-10. Kısım Mah.', 'Bakırköy', 28.845846, 40.988762,
   'Atrium AVM, Avrupa yakasında Bakırköy ilçesinde yer alır. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('beylicium-mescit', 'Beylicium AVM Mescidi', 'Büyükşehir Mah.', 'Beylikdüzü', 28.649171, 41.011579,
   'Beylicium AVM, Avrupa yakasında Beylikdüzü ilçesinde yer alır. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('brand-istanbul-park-mescit', 'Brand İstanbul Park Mescidi', 'Büyükşehir Mah.', 'Beylikdüzü', 28.646862, 41.012329,
   'Brand İstanbul Park, Avrupa yakasında Beylikdüzü ilçesinde yer alan bir outlet/alışveriş merkezidir. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('ekinoks-beylikduzu-mescit', 'Ekinoks Beylikdüzü Mescidi', 'Büyükşehir Mah.', 'Beylikdüzü', 28.644372, 41.012613,
   'Ekinoks Beylikdüzü, Avrupa yakasında Beylikdüzü ilçesinde yer alan bir alışveriş/yaşam merkezidir. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('first-avenue-mescit', 'First Avenue Mescidi', 'Cumhuriyet Mah.', 'Büyükçekmece', 28.626675, 41.020191,
   'First Avenue, Avrupa yakasında Büyükçekmece ilçesinde yer alan bir alışveriş merkezidir. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('istanbul-outlet-park-mescit', 'İstanbul Outlet Park Mescidi', 'Cumhuriyet Mah.', 'Büyükçekmece', 28.631888, 41.018259,
   'İstanbul Outlet Park, Avrupa yakasında Büyükçekmece ilçesinde yer alan bir outlet merkezidir. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('paradise-avm-mescit', 'Paradise AVM Mescidi', 'Adnan Kahveci Mah.', 'Beylikdüzü', 28.625325, 41.004034,
   'Paradise AVM, Avrupa yakasında Beylikdüzü ilçesinde yer alır. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('park-teras-mescit', 'Park Teras AVM Mescidi', 'Büyükşehir Mah.', 'Beylikdüzü', 28.637730, 41.003074,
   'Park Teras AVM, Avrupa yakasında Beylikdüzü ilçesinde yer alır. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('white-corner-mescit', 'White Corner AVM Mescidi', 'Büyükşehir Mah.', 'Beylikdüzü', 28.645018, 40.999997,
   'White Corner AVM, Avrupa yakasında Beylikdüzü ilçesinde yer alır. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('beylik-2-mescit', 'Beylik 2 AVM Mescidi', 'Barış Mah.', 'Beylikdüzü', 28.650632, 40.998984,
   'Beylik 2 AVM, Avrupa yakasında Beylikdüzü ilçesinde yer alır. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('collesium-mall-mescit', 'Collesium Mall Mescidi', 'Mehmet Nesih Özmen Mah.', 'Güngören', 28.887411, 41.011464,
   'Collesium Mall, Avrupa yakasında Güngören ilçesinde (Merter) yer alan bir alışveriş merkezidir. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('eyup-park-residence-mescit', 'Eyüp Park Residence Mescidi', 'Akşemsettin Mah.', 'Eyüpsultan', 28.927154, 41.080301,
   'Eyüp Park Residence bünyesindeki alışveriş alanı, Avrupa yakasında Eyüpsultan ilçesinde yer alır. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('gungoren-park-mescit', 'Güngören Park AVM Mescidi', 'Gençosman Mah.', 'Güngören', 28.883979, 41.031774,
   'Güngören Park AVM, Avrupa yakasında Güngören ilçesinde yer alır. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('ihlamur-avm-mescit', 'Ihlamur AVM Mescidi', 'Atakent Mah.', 'Küçükçekmece', 28.790460, 41.040418,
   'Ihlamur AVM, Avrupa yakasında Küçükçekmece ilçesinde yer alır. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('loca-istanbul-mescit', 'LOCA İstanbul Mescidi', 'Boğazköy Mah.', 'Başakşehir', 28.686449, 41.070535,
   'LOCA İstanbul, Avrupa yakasında Başakşehir ilçesinde yer alan bir alışveriş merkezidir. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('maxi-avm-silivri-mescit', 'Maxi AVM Mescidi', 'Mimar Sinan Mah.', 'Silivri', 28.203895, 41.082323,
   'Maxi AVM, Avrupa yakasında Silivri ilçesinde yer alır. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('merkez-kayasehir-mescit', 'Merkez Kayaşehir AVM Mescidi', 'Kayabaşı Mah.', 'Başakşehir', 28.757548, 41.107939,
   'Merkez Kayaşehir AVM, Avrupa yakasında Başakşehir ilçesinde yer alır. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('merter-platform-mescit', 'Merter Platform AVM Mescidi', 'Tozkoparan Mah.', 'Güngören', 28.894340, 41.008263,
   'Merter Platform AVM, Avrupa yakasında Güngören ilçesinde (Merter) yer alır. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('metronom-mescit', 'Metronom AVM Mescidi', 'Başak Mah.', 'Başakşehir', 28.803461, 41.104189,
   'Metronom AVM, Avrupa yakasında Başakşehir ilçesinde yer alır. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('misstanbul-mescit', 'MİSSTANBUL AVM Mescidi', 'Başak Mah.', 'Başakşehir', 28.805627, 41.093017,
   'MİSSTANBUL AVM, Avrupa yakasında Başakşehir ilçesinde yer alır. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('parkway-mescit', 'Parkway AVM Mescidi', 'Aşık Veysel Mah.', 'Esenyurt', 28.679570, 41.062476,
   'Parkway, Avrupa yakasında Esenyurt ilçesinde yer alan bir alışveriş merkezidir. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('prestige-mall-mescit', 'Prestige Mall Mescidi', 'Bahçeşehir 1. Kısım Mah.', 'Başakşehir', 28.690994, 41.067722,
   'Prestige Mall, Avrupa yakasında Başakşehir ilçesinde (Bahçeşehir) yer alır. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('real-merter-mescit', 'Real Merter AVM Mescidi', 'Sanayi Mah.', 'Güngören', 28.879970, 41.021435,
   'Real Merter AVM, Avrupa yakasında Güngören ilçesinde (Merter) yer alır. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('show-center-mescit', 'Show Center Mescidi', 'Seyitnizam Mah.', 'Zeytinburnu', 28.906691, 41.009109,
   'Show Center, Avrupa yakasında Zeytinburnu ilçesinde yer alan bir alışveriş merkezidir. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('showland-mescit', 'Showland Mescidi', 'Cebeci Mah.', 'Sultangazi', 28.860859, 41.106183,
   'Showland, Avrupa yakasında Sultangazi ilçesinde yer alan bir alışveriş merkezidir. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('sultantown-mescit', 'Sultantown AVM Mescidi', 'Uğur Mumcu Mah.', 'Sultangazi', 28.872481, 41.106243,
   'Sultantown AVM, Avrupa yakasında Sultangazi ilçesinde yer alır. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('terasium-mescit', 'Terasium AVM Mescidi', 'Başak Mah.', 'Başakşehir', 28.802891, 41.108637,
   'Terasium AVM, Avrupa yakasında Başakşehir ilçesinde yer alır. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('uniq-istanbul-mescit', 'UNIQ İstanbul Mescidi', 'Huzur Mah.', 'Sarıyer', 29.007823, 41.107982,
   'UNIQ İstanbul, Avrupa yakasında Sarıyer ilçesinde (Maslak) yer alan bir alışveriş ve yaşam merkezidir. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('medikule-avm-mescit', 'Medikule AVM Mescidi', 'Başakşehir Mah.', 'Başakşehir', 28.774873, 41.094122,
   'Medikule AVM, Avrupa yakasında Başakşehir ilçesinde yer alır. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('grand-pera-mescit', 'Grand Pera Mescidi', 'Hüseyinağa Mah.', 'Beyoğlu', 28.979675, 41.034577,
   'Grand Pera, Avrupa yakasında Beyoğlu ilçesinde (İstiklal Caddesi hattı) yer alan bir alışveriş ve kültür merkezidir. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.'),
  ('eskule-avm-mescit', 'Eskule AVM Mescidi', 'Sultaniye Mah.', 'Esenyurt', 28.680803, 41.034418,
   'Eskule AVM, Avrupa yakasında Esenyurt ilçesinde yer alır. Mescit varlığı ve kat bilgisi net kaynakla doğrulanamadı; kullanıcı katkısı bekleniyor.',
   'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat tarifi henüz yok.')
) as v(slug, name, street, district, lon, lat, description, directions)
where not exists (
  select 1 from mosques m
  where lower(trim(m.name)) = lower(trim(v.name))
)
on conflict (slug) do nothing;
