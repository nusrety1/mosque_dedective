-- Mescid Dedektifi - İstanbul Anadolu yakası AVM mescitleri (seed / başlangıç verisi)
-- Kaynak: web araştırması (AVM resmi hizmet sayfaları, Şikayetvar, mescit/bloga kayıtları).
-- Uydurma veri yoktur; doğrulanamayan alanlar açıkça belirtilmiştir.
--
-- ÖN KOŞUL: 0004_directions.sql çalıştırılmış olmalı (mosques.directions kolonu gerekir).
-- Supabase SQL Editor'de tek seferde çalıştırılabilir. Tekrar çalıştırmaya dayanıklıdır
-- (on conflict (slug) do nothing).
--
-- NOT: verified = true  -> mescit varlığı makul kaynakla doğrulandı.
--      verified = false -> varlık/kat doğrulanamadı; kullanıcı geri bildirimi bekliyor.
--      photos           -> metinden görsel üreten servis için yer tutucu URL'lerdir.

set search_path = public, extensions;

-- Metinden görsel üreten servis için URL yardımcısı (frontend'deki photo() ile aynı mantık).
-- Yalnızca bu seed içinde kullanılır; dosyanın sonunda tekrar silinir.
create or replace function _seed_photo(prompt text, size text default 'landscape_4_3')
returns text
language sql
immutable
as $$
  select 'https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt='
         || replace(prompt, ' ', '%20')
         || '&image_size=' || size;
$$;

insert into mosques (
  slug, name, place_type, venue_type, status, location,
  street, district, city, description, directions, photos, amenities, capacity, verified
)
values
  -- ============================ DOĞRULANMIŞ KAYITLAR ============================
  (
    'akasya-avm-mescit', 'Akasya AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.0549, 41.0016), 4326)::geography,
    'Acıbadem', 'Üsküdar', 'İstanbul',
    'Akasya AVM içindeki mescit. Kadın ve erkek bölümleri ayrı, bayan abdesthanesi mevcut; şadırvan ferah. Kat bilgisi kesin değil.',
    'AVM içi yönlendirmeleri ve tuvalet yakınını takip edin; mescide özel asansörle bir ara kat yukarıda ulaşılır.',
    array[
      _seed_photo('modern prayer room inside Akasya AVM Istanbul clean carpet women section realistic interior photo'),
      _seed_photo('clean ablution area with row of taps inside Akasya AVM Istanbul bright tiled interior realistic photo')
    ],
    array['wudu','womens_section','clean_carpet']::mosque_amenity[],
    0, true
  ),
  (
    'akyaka-park-avm-mescit', 'Akyaka Park AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.1128, 41.0334), 4326)::geography,
    'İnkılap Mah.', 'Ümraniye', 'İstanbul',
    'Akyaka Park AVM bünyesindeki mescit; AVM''nin resmi hizmetler listesinde yer alır. Kat bilgisi net değil.',
    'AVM hizmetlerinde mescit tanımlı; danışmaya sorup "Mescit" tabelalarını takip edin.',
    array[
      _seed_photo('modern prayer room inside Akyaka Park AVM Umraniye Istanbul clean carpet realistic interior photo'),
      _seed_photo('clean ablution area with row of taps inside Akyaka Park AVM Istanbul bright tiled realistic photo')
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'anatolium-marmara-avm-mescit', 'Anatolium Marmara AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.1758, 40.9184), 4326)::geography,
    'Soğanlık Yeni Mah.', 'Kartal', 'İstanbul',
    'Anatolium Marmara AVM''de kadın ve erkek için ayrı mescitler bulunur.',
    'Asansörle P4 katına çıkın; erkek ve kadın mescitleri P4 katındadır.',
    array[
      _seed_photo('modern prayer room inside Anatolium Marmara AVM Kartal Istanbul clean carpet realistic interior photo'),
      _seed_photo('clean ablution area with row of taps inside Anatolium Marmara AVM Istanbul bright tiled realistic photo')
    ],
    array['wudu','womens_section']::mosque_amenity[],
    0, true
  ),
  (
    'atlaspark-avm-mescit', 'Atlaspark AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.2554, 40.9695), 4326)::geography,
    'Abdurrahmangazi Mah.', 'Sultanbeyli', 'İstanbul',
    'Atlaspark AVM''nin en üst katındaki mescit. Ziyaretçiler ulaşımın ve havalandırmanın zayıf olduğunu bildiriyor.',
    'Yürüyen merdivenlerle en üst kata çıkın; mescit en üst kattadır.',
    array[
      _seed_photo('small prayer room on top floor of Atlaspark AVM Sultanbeyli Istanbul realistic interior photo'),
      _seed_photo('simple clean ablution taps inside Atlaspark AVM Istanbul realistic photo')
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'brandium-avm-mescit', 'Brandium AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.1325, 40.9826), 4326)::geography,
    'Kayışdağı Mah.', 'Ataşehir', 'İstanbul',
    'Brandium AVM içindeki mescit.',
    'AVM içindeki "Mescit" tabelalarını takip edin; bulamazsanız danışmaya sorun.',
    array[
      _seed_photo('modern prayer room inside Brandium AVM Atasehir Istanbul clean carpet realistic interior photo'),
      _seed_photo('clean ablution area inside Brandium AVM Istanbul bright tiled realistic photo')
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'buyaka-avm-mescit', 'Buyaka AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.1276, 41.0265), 4326)::geography,
    'Fatih Sultan Mehmet Mah.', 'Ümraniye', 'İstanbul',
    'Buyaka AVM içindeki mescit. Kadın-erkek ayrı bölümler, yaklaşık 40-50 kişilik kapasite.',
    '"Mescit" tabelalarını takip edin; abdesthane aynı katta yer alır.',
    array[
      _seed_photo('tidy modern prayer room inside Buyaka AVM Umraniye Istanbul clean carpet realistic interior photo'),
      _seed_photo('clean ablution area with taps inside Buyaka AVM Istanbul bright tiled realistic photo')
    ],
    array['wudu','womens_section']::mosque_amenity[],
    0, true
  ),
  (
    'canpark-avm-mescit', 'Canpark AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.1065, 41.0250), 4326)::geography,
    'Yamanevler Mah.', 'Ümraniye', 'İstanbul',
    'Canpark AVM''de kadın ve erkek için ayrı hazırlanmış mescit bulunur.',
    '"Mescit" tabelalarını takip edin; AVM hizmetlerinde kayıtlıdır.',
    array[
      _seed_photo('modern separate prayer rooms inside Canpark AVM Umraniye Istanbul clean carpet realistic interior photo'),
      _seed_photo('clean ablution area inside Canpark AVM Istanbul bright tiled realistic photo')
    ],
    array['wudu','womens_section']::mosque_amenity[],
    0, true
  ),
  (
    'capitol-avm-mescit', 'Capitol AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.0395, 41.0209), 4326)::geography,
    'Altunizade Mah.', 'Üsküdar', 'İstanbul',
    'Capitol Alışveriş Merkezi''nin -2. katındaki mescit.',
    'Asansörle -2. kata inin; mescit tabelasını takip edin.',
    array[
      _seed_photo('modern prayer room on minus second floor of Capitol AVM Altunizade Istanbul realistic interior photo'),
      _seed_photo('clean ablution taps inside Capitol AVM Istanbul bright tiled realistic photo')
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'emaar-square-mescit', 'Emaar Square Mall Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.0709, 41.0031), 4326)::geography,
    'Ünalan Mah.', 'Üsküdar', 'İstanbul',
    'Emaar Square Mall içinde "dua odası" olarak adlandırılan mescit. Bazı ziyaretçiler küçük ve havasız olduğunu bildiriyor.',
    '"Dua odası" tabelalarını takip edin; genellikle otopark/üst kat hattındadır.',
    array[
      _seed_photo('small modern prayer room inside Emaar Square Mall Istanbul clean carpet realistic interior photo'),
      _seed_photo('clean ablution area inside Emaar Square Mall Istanbul bright tiled realistic photo')
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'hilltown-avm-mescit', 'Hilltown AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.1220, 40.9527), 4326)::geography,
    'Aydınevler Mah.', 'Maltepe', 'İstanbul',
    'Hilltown AVM hizmetleri arasında mescit yer alır.',
    '"Mescit" tabelalarını takip edin.',
    array[
      _seed_photo('modern prayer room inside Hilltown AVM Maltepe Istanbul clean carpet realistic interior photo'),
      _seed_photo('clean ablution area inside Hilltown AVM Istanbul bright tiled realistic photo')
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'home-city-avm-mescit', 'Home City AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.3249, 40.8874), 4326)::geography,
    'Sanayi Mah.', 'Pendik', 'İstanbul',
    'Home City AVM''nin resmi hizmetler listesinde mescit yer alır.',
    'AVM içindeki "Mescit" yönlendirmelerini takip edin.',
    array[
      _seed_photo('modern prayer room inside Home City AVM Pendik Istanbul clean carpet realistic interior photo'),
      _seed_photo('clean ablution area inside Home City AVM Istanbul bright tiled realistic photo')
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'maltepe-park-avm-mescit', 'Maltepe Park AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.1645, 40.9195), 4326)::geography,
    'Cevizli Mah.', 'Maltepe', 'İstanbul',
    'Maltepe Park AVM içindeki mescit; küçük ve bulunması zor.',
    'Görevlilere sorun; "Mescit" tabelaları sınırlıdır.',
    array[
      _seed_photo('small prayer room inside Maltepe Park AVM Istanbul clean carpet realistic interior photo'),
      _seed_photo('clean ablution taps inside Maltepe Park AVM Istanbul realistic photo')
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'marinturk-avm-mescit', 'Marintürk AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.2357, 40.8712), 4326)::geography,
    'Aydınlı Mah.', 'Tuzla', 'İstanbul',
    'Marintürk AVM''nin zemin katında bay ve bayan mescit bulunur.',
    'Zemin kattaki bay/bayan mescit yönlendirmelerini takip edin.',
    array[
      _seed_photo('modern men and women prayer room on ground floor of Marinturk AVM Tuzla Istanbul realistic interior photo'),
      _seed_photo('clean ablution area inside Marinturk AVM Istanbul bright tiled realistic photo')
    ],
    array['wudu','womens_section']::mosque_amenity[],
    0, true
  ),
  (
    'metro-garden-avm-mescit', 'Metro Garden AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.1787, 41.0154), 4326)::geography,
    'Şerifali Mah.', 'Ümraniye', 'İstanbul',
    'Metro Garden (Suryapı) AVM içindeki mescit.',
    'AVM içi mescit; danışmaya sorup tabelaları takip edin.',
    array[
      _seed_photo('modern prayer room inside Metro Garden AVM Umraniye Istanbul clean carpet realistic interior photo'),
      _seed_photo('clean ablution area inside Metro Garden AVM Istanbul bright tiled realistic photo')
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'palladium-avm-mescit', 'Palladium AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.1004, 40.9862), 4326)::geography,
    'Barbaros Mah.', 'Ataşehir', 'İstanbul',
    'Palladium Ataşehir hizmetlerinde "dua odası" olarak yer alır.',
    'Giriş katındaki "Dua Odası" tabelalarını takip edin.',
    array[
      _seed_photo('modern prayer room inside Palladium AVM Atasehir Istanbul clean carpet realistic interior photo'),
      _seed_photo('clean ablution area inside Palladium AVM Istanbul bright tiled realistic photo')
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'piazza-avm-mescit', 'Piazza AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.1665, 40.9198), 4326)::geography,
    'Cevizli Mah.', 'Maltepe', 'İstanbul',
    'Piazza AVM''de mescit ve abdesthane birlikte bulunur.',
    'AVM içi yönlendirme tabelalarını takip edin.',
    array[
      _seed_photo('modern prayer room inside Piazza AVM Maltepe Istanbul clean carpet realistic interior photo'),
      _seed_photo('clean ablution area with taps inside Piazza AVM Istanbul bright tiled realistic photo')
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'plato-avm-mescit', 'Plato AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.2609, 40.9695), 4326)::geography,
    'Abdurrahmangazi Mah.', 'Sultanbeyli', 'İstanbul',
    'Plato AVM''de bay ve bayanlara ayrı mescit ve abdesthane bulunur.',
    'Kat planlarındaki mescit işaretlerini takip edin.',
    array[
      _seed_photo('separate men and women prayer rooms inside Plato AVM Sultanbeyli Istanbul realistic interior photo'),
      _seed_photo('clean ablution area inside Plato AVM Istanbul bright tiled realistic photo')
    ],
    array['wudu','womens_section']::mosque_amenity[],
    0, true
  ),
  (
    'tepe-nautilus-avm-mescit', 'Tepe Nautilus AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.0315, 40.9996), 4326)::geography,
    'Acıbadem', 'Kadıköy', 'İstanbul',
    'Tepe Nautilus AVM''nin 2. katındaki kompakt mescit (~30-40 kişi). Kadın-erkek bölümleri ayrı, mihrap var; abdest yeri temiz.',
    '2. kata çıkıp "Mescit" tabelasını takip edin.',
    array[
      _seed_photo('compact modern prayer room second floor Tepe Nautilus AVM Kadikoy Istanbul realistic interior photo'),
      _seed_photo('clean ablution area inside Tepe Nautilus AVM Istanbul bright tiled realistic photo')
    ],
    array['wudu','womens_section','clean_carpet']::mosque_amenity[],
    0, true
  ),
  (
    'viaport-asia-mescit', 'Viaport Asia Outlet Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.3249, 40.9377), 4326)::geography,
    'Yenişehir Mah.', 'Pendik', 'İstanbul',
    'Viaport Asia Outlet''in zemin katındaki mescit, yaklaşık 200 kişilik. Minber ve kitaplık mevcut; Cuma namazı kılınıyor.',
    'Zemin katta, kolay ulaşılabilir konumda; "Mescit" tabelalarını takip edin.',
    array[
      _seed_photo('large modern prayer hall with minbar inside Viaport Asia Outlet Pendik Istanbul realistic interior photo'),
      _seed_photo('clean ablution area inside Viaport Asia Outlet Istanbul bright tiled realistic photo')
    ],
    array['wudu','womens_section','clean_carpet']::mosque_amenity[],
    0, true
  ),
  (
    'watergarden-avm-mescit', 'Watergarden AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.0989, 40.9976), 4326)::geography,
    'Barbaros Mah.', 'Ataşehir', 'İstanbul',
    'Watergarden AVM''nin giriş katındaki, mimari projesi özel tasarlanmış mescit.',
    'Giriş kattaki "Mescit" tabelasını takip edin.',
    array[
      _seed_photo('specially designed modern prayer room ground floor Watergarden AVM Istanbul realistic interior photo'),
      _seed_photo('clean ablution area inside Watergarden AVM Istanbul bright tiled realistic photo')
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),
  (
    'zeruj-mall-mescit', 'Zeruj Mall Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.2323, 40.8816), 4326)::geography,
    'Yeni Mah.', 'Pendik', 'İstanbul',
    'Zeruj Mall Anatolia içindeki ibadet odası/mescit.',
    'AVM içi ibadet odası tabelalarını takip edin.',
    array[
      _seed_photo('modern prayer room inside Zeruj Mall Anatolia Pendik Istanbul clean carpet realistic interior photo'),
      _seed_photo('clean ablution area inside Zeruj Mall Istanbul bright tiled realistic photo')
    ],
    array['wudu']::mosque_amenity[],
    0, true
  ),

  -- ================= DOĞRULANMAMIŞ KAYITLAR (varlık/kat teyit edilemedi) =================
  -- İsterseniz bu bloğu silerek yalnızca doğrulanmış kayıtları ekleyebilirsiniz.
  (
    'citys-icerenkoy-mescit', 'City''s İçerenköy Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.0998, 40.9792), 4326)::geography,
    'İçerenköy Mah.', 'Ataşehir', 'İstanbul',
    'İçerenköy''deki alışveriş merkezi. Eski kaynaklar mescit olmadığını söylüyor, güncel durum doğrulanamadı.',
    'AVM içi "Mescit" yönlendirmelerini takip edin; doğrulanmış bir kat/bulma tarifi henüz yok.',
    array[
      _seed_photo('shopping mall interior Istanbul clean carpet realistic photo'),
      _seed_photo('clean tiled ablution area inside shopping mall Istanbul realistic photo')
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'camsan-park-avm-mescit', 'Çamsan Park AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.2007, 41.0074), 4326)::geography,
    'Sarıgazi Mah.', 'Sancaktepe', 'İstanbul',
    'Çamsan Park AVM''de mescit bulunduğu yalnızca dizin sitelerinde belirtiliyor; bağımsız teyit yok.',
    'AVM içi yönlendirmeleri takip edin; doğrulanmış bir tarif yok.',
    array[
      _seed_photo('shopping mall interior Istanbul clean carpet realistic photo'),
      _seed_photo('clean tiled ablution area inside shopping mall Istanbul realistic photo')
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'istmarina-avm-mescit', 'İstMarina AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.2058, 40.8846), 4326)::geography,
    'Kordonboyu Mah.', 'Kartal', 'İstanbul',
    'İstMarina AVM''nin mescit bilgisi doğrulanamadı.',
    'AVM içi yönlendirmeleri takip edin; doğrulanmış bir tarif yok.',
    array[
      _seed_photo('shopping mall interior Istanbul clean carpet realistic photo'),
      _seed_photo('clean tiled ablution area inside shopping mall Istanbul realistic photo')
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'kozzy-avm-mescit', 'Kozzy AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.0918, 40.9694), 4326)::geography,
    'Kozyatağı Mah.', 'Kadıköy', 'İstanbul',
    'Kozzy AVM''nin mescit bilgisi doğrulanamadı.',
    'AVM içi yönlendirmeleri takip edin; doğrulanmış bir tarif yok.',
    array[
      _seed_photo('shopping mall interior Istanbul clean carpet realistic photo'),
      _seed_photo('clean tiled ablution area inside shopping mall Istanbul realistic photo')
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'metro-corner-avm-mescit', 'Metro Corner AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.1629, 41.0162), 4326)::geography,
    'Yukarı Dudullu Mah.', 'Ümraniye', 'İstanbul',
    'Metro Corner AVM''nin mescit bilgisi hiçbir kaynakta bulunamadı.',
    'AVM içi yönlendirmeleri takip edin; doğrulanmış bir tarif yok.',
    array[
      _seed_photo('shopping mall interior Istanbul clean carpet realistic photo'),
      _seed_photo('clean tiled ablution area inside shopping mall Istanbul realistic photo')
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'metropol-istanbul-mescit', 'Metropol İstanbul Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.1218, 40.9942), 4326)::geography,
    'Atatürk Mah.', 'Ataşehir', 'İstanbul',
    'Metropol İstanbul''un mescit bilgisi yalnızca ikincil bir kaynakta geçiyor; resmi teyit yok.',
    'AVM içi yönlendirmeleri takip edin; doğrulanmış bir tarif yok.',
    array[
      _seed_photo('shopping mall interior Istanbul clean carpet realistic photo'),
      _seed_photo('clean tiled ablution area inside shopping mall Istanbul realistic photo')
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'meydan-istanbul-avm-mescit', 'Meydan İstanbul AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.1260, 41.0237), 4326)::geography,
    'Yukarı Dudullu Mah.', 'Ümraniye', 'İstanbul',
    'Meydan İstanbul AVM''nin mescit bilgisi güncel kaynakla doğrulanamadı.',
    'AVM içi yönlendirmeleri takip edin; doğrulanmış bir tarif yok.',
    array[
      _seed_photo('shopping mall interior Istanbul clean carpet realistic photo'),
      _seed_photo('clean tiled ablution area inside shopping mall Istanbul realistic photo')
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'neomarin-avm-mescit', 'Neomarin AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.2736, 40.8640), 4326)::geography,
    'Kaynarca Mah.', 'Pendik', 'İstanbul',
    'Neomarin AVM''nin mescit bilgisi resmi kaynakta bulunamadı.',
    'AVM içi yönlendirmeleri takip edin; doğrulanmış bir tarif yok.',
    array[
      _seed_photo('shopping mall interior Istanbul clean carpet realistic photo'),
      _seed_photo('clean tiled ablution area inside shopping mall Istanbul realistic photo')
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'novada-avm-mescit', 'Novada AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.1172, 40.9869), 4326)::geography,
    'Barbaros Mah.', 'Ataşehir', 'İstanbul',
    'Novada AVM''nin mescit bilgisi hiçbir kaynakta bulunamadı.',
    'AVM içi yönlendirmeleri takip edin; doğrulanmış bir tarif yok.',
    array[
      _seed_photo('shopping mall interior Istanbul clean carpet realistic photo'),
      _seed_photo('clean tiled ablution area inside shopping mall Istanbul realistic photo')
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'optimum-avm-mescit', 'Optimum AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.0857, 40.9888), 4326)::geography,
    'Yenisahra Mah.', 'Ataşehir', 'İstanbul',
    'Optimum Ataşehir''in mescit bilgisi bulunamadı; yakınında Kaptan Faruk Türker Camii var.',
    'AVM içi yönlendirmeleri takip edin; doğrulanmış bir tarif yok.',
    array[
      _seed_photo('shopping mall interior Istanbul clean carpet realistic photo'),
      _seed_photo('clean tiled ablution area inside shopping mall Istanbul realistic photo')
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'pendorya-avm-mescit', 'Pendorya AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.2751, 40.8661), 4326)::geography,
    'Çamçeşme Mah.', 'Pendik', 'İstanbul',
    'Pendorya AVM''nin mescit bilgisi bulunamadı.',
    'AVM içi yönlendirmeleri takip edin; doğrulanmış bir tarif yok.',
    array[
      _seed_photo('shopping mall interior Istanbul clean carpet realistic photo'),
      _seed_photo('clean tiled ablution area inside shopping mall Istanbul realistic photo')
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'rings-avm-mescit', 'Rings AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.2410, 40.9743), 4326)::geography,
    'Veysel Karani Mah.', 'Sancaktepe', 'İstanbul',
    'Rings AVM''nin mescit bilgisi bulunamadı.',
    'AVM içi yönlendirmeleri takip edin; doğrulanmış bir tarif yok.',
    array[
      _seed_photo('shopping mall interior Istanbul clean carpet realistic photo'),
      _seed_photo('clean tiled ablution area inside shopping mall Istanbul realistic photo')
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'ritim-istanbul-avm-mescit', 'Ritim İstanbul AVM Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.1586, 40.9219), 4326)::geography,
    'Cevizli Mah.', 'Maltepe', 'İstanbul',
    'Ritim İstanbul AVM''nin mescit bilgisi bulunamadı.',
    'AVM içi yönlendirmeleri takip edin; doğrulanmış bir tarif yok.',
    array[
      _seed_photo('shopping mall interior Istanbul clean carpet realistic photo'),
      _seed_photo('clean tiled ablution area inside shopping mall Istanbul realistic photo')
    ],
    '{}'::mosque_amenity[],
    0, false
  ),
  (
    'viaport-marina-mescit', 'Viaport Marina Mescidi', 'prayer_room', 'mall', 'open',
    ST_SetSRID(ST_MakePoint(29.3188, 40.8172), 4326)::geography,
    'Cami Mah.', 'Tuzla', 'İstanbul',
    'Viaport Marina''nın mescit bilgisi doğrulanamadı; bir rehber sitesinde "Mescit" listeleniyor ama teyit yok.',
    'AVM içi yönlendirmeleri takip edin; doğrulanmış bir tarif yok.',
    array[
      _seed_photo('shopping mall interior Istanbul clean carpet realistic photo'),
      _seed_photo('clean tiled ablution area inside shopping mall Istanbul realistic photo')
    ],
    '{}'::mosque_amenity[],
    0, false
  )
on conflict (slug) do nothing;

drop function if exists _seed_photo(text, text);
