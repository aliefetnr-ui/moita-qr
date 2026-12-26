# Moita Coffee — QR menü ve sipariş sistemi

Bu dosya projenin tek kaynak brifidir. Kod yazmadan önce baştan sona oku. Burada yazan bir kararı değiştirmen gerekirse önce kullanıcıya sor.

## İşletme

- **Moita Coffee**, Liman Mahallesi, Konyaaltı, Antalya. Instagram: @moita.coffee
- Kafe henüz açılmadı ("çok yakında"). Gerçek menü ve fiyatlar yok; örnek menüyle başlıyoruz (aşağıda).
- Logo: siyah-beyaz. Serif "Moita" yazısının üstünde küçük bir fincan çizimi, altında el yazısıyla "coffee". Logo dosyası henüz yok, metinle "wordmark" olarak taklit et (serif "Moita" + altında sağa yaslı italik "coffee").
- Instagram biyografisi Türkçe, İngilizce ve Rusça yazılmış. Bölgede çok sayıda Rusça konuşan müşteri var.

## Ne yapıyoruz

Masalara yapıştırılan QR kodlar telefonla okutulunca müşteri şunları yapar:
1. Menüyü görür (TR / EN / RU), sepete ekler, not yazar, siparişi gönderir.
2. Siparişinin durumunu canlı izler: Alındı → Hazırlanıyor → Hazır → Masanda.
3. Sipariş hazır olunca ya da masaya gelince içecekleri (ürün başına 1–5 yıldız) ve kafeyi (1–5 yıldız + isteğe bağlı yorum) değerlendirir.

Baristalar telefon veya kasadaki tablette:
1. Yeni siparişi sesli uyarıyla görür.
2. Durumunu ilerletir: Hazırlamaya başla → Hazır → Servis edildi (ya da İptal).
3. Biten ürünü "şu an yok" yapar. Fiyat ve menü düzenleme yalnızca yöneticidedir.

Yönetici:
1. Menüyü düzenler (kategori, ürün, 3 dilde ad/açıklama, fiyat, "şu an yok" anahtarı).
2. Masa sayısını ayarlar ve masaların QR kodlarını A4'e yazdırır.
3. Değerlendirmeleri ve ortalamaları görür.

## Kesinleşmiş kararlar (kullanıcı onayladı)

| Konu | Karar |
|---|---|
| Ödeme | Online ödeme YOK. Ödeme kasada ya da masada alınır; müşteri ekranında bu yazılır. |
| Altyapı | Next.js (App Router) + Supabase (Postgres) + Vercel |
| Barista ekranı | Sesli uyarı + durum güncelleme. Yazıcı ve "garson çağır" yok. |
| Diller | Türkçe (varsayılan), İngilizce, Rusça |
| Masa sayısı | 40 (sonra yönetim panelinden değişecek) |
| Menü | Örnek menüyle başla; yönetici sonra düzenler |

## Teknik yapı

- **Next.js 16, React 19, TypeScript (strict), Tailwind CSS v4.** Sürümleri `--save-exact` ile sabitle, `package-lock.json` commit edilsin.
  - Not: npm'deki son TypeScript 7.x (native). Next'in tip kontrolüyle sorun çıkarırsa `typescript@6` kullan.
- **Supabase**: `@supabase/supabase-js`, sadece sunucu tarafında.
- **QR**: `qrcode` paketi, sunucuda SVG üret.
- **Fontlar Kiril alfabesini desteklemeli** (Rusça menü). Öneri: başlıklar için **Cormorant Garamond** (logodaki serif hissi), metin için **Manrope**. `@fontsource` paketleriyle ya da `next/font` ile `cyrillic` + `latin-ext` alt kümeleriyle yükle.

### Güvenlik modeli (önemli)

- Tarayıcı veritabanına **hiç doğrudan bağlanmaz**. Bütün okuma ve yazma Next.js sunucusunda (Server Actions / route handler) Supabase **secret key** (`sb_secret_...` ya da eski service_role) ile yapılır. Bu anahtar `NEXT_PUBLIC_` ile **asla** başlamaz, `import "server-only"` ile korunur.
- Bütün tablolarda RLS açık, politika yok. `anon` ve `authenticated` rollerinden tüm yetkiler `revoke` edilir. `service_role`'e tablolar ve RPC fonksiyonları için **açık `grant`** verilir. (Supabase'de "Automatically expose new tables" kapalıysa service_role da açık grant ister.)
- Fiyat ve toplam **her zaman sunucuda, veritabanındaki fiyattan** hesaplanır. İstemciden gelen fiyat kullanılmaz.
- Her masanın tahmin edilemeyen rastgele bir `token`'ı vardır (16 hex karakter). QR adresi `/t/{token}`; masa numarası adreste görünmez. Yönetici bir masanın token'ını yenileyebilir (eski QR çalışmaz olur).
- Sipariş adresi `/t/{token}/o/{orderId}` (orderId = uuid). Sunucu siparişin o masaya ait olduğunu kontrol eder.
- Kötüye kullanım sınırları: masa başına en fazla 5 açık sipariş (new + preparing), satır başına en fazla 20 adet, siparişte en fazla 30 satır, not en fazla 300, yorum en fazla 1000 karakter.
- **Personel girişi**: Supabase Auth yerine iki şifre kullan: `STAFF_PASSCODE` (barista) ve `ADMIN_PASSCODE` (yönetici). Girişte `SESSION_SECRET` ile HMAC imzalı, `httpOnly`, `sameSite=lax`, üretimde `secure` bir çerez (16 saat) ver. Şifre karşılaştırmasında `timingSafeEqual` kullan. IP başına 10 dakikada 8 hatalı deneme sınırı koy ve her hatada kısa bir gecikme ekle. Yönetici şifresi barista ekranını da açar.
  - Hatalı denemeler `login_attempts` tablosunda tutulur (Vercel'de sunucu belleği kalıcı ve ortak değildir); demo'da bellekte. 24 saatten eski kayıtlar temizlenir.
  - Kabul edilen risk (v1): sınır IP başına olduğu için kafe Wi-Fi'sindeki biri yanlış şifre deneyerek baristanın yeni girişini 10 dakika kilitleyebilir. Açık oturumlar etkilenmez.
- **Barista yetkisi**: sipariş durumunu değiştirir ve ürünün "var / şu an yok" anahtarını kullanır. Fiyat değiştirme, ürün/kategori ekleme, düzenleme ve silme, masa ve QR işlemleri, değerlendirmeler yalnızca yöneticidedir; barista oturumuyla gelen bu istekleri sunucu reddeder (`tests/http/permissions.test.ts`).
- Her Server Action kendi içinde yetki kontrolü yapar (sayfa korunuyor diye action'ı korumasız bırakma).

### Ürün fotoğrafları

- Yalnızca yönetici, ürün düzenleme ekranından ekler, değiştirir, kaldırır. Tarayıcı fotoğrafı ortadan kare keser, 640 piksele küçültür ve JPEG yapar; sunucu JPEG olduğunu ve boyutunu (en fazla 500 KB) denetler.
- Dosyalar Supabase Storage'da kapalı `urun-fotograflari` kovasındadır; sunucu yazar ve `/foto/{ad}` adresinden verir. Tarayıcı Supabase'e bağlanmaz. Demo'da bellekte tutulur.
- Örnek fotoğraflar `public/ornek/` içindedir, hepsi CC0'dır (`kaynaklar.txt`). Açılıştan önce kafenin kendi fotoğraflarıyla değişecek.

### Demo modu

`SUPABASE_URL` / `SUPABASE_SECRET_KEY` boşsa uygulama **bellek içi demo deposuyla** çalışsın. Böylece kullanıcı Supabase kurmadan `npm run dev` ile her şeyi deneyebilir.
- Veri erişimini tek bir `Store` arayüzünün arkasına koy; iki uygulaması olsun: `memory` ve `supabase`.
- Demo'da masa token'ları sabit olsun (`demo-masa-1` … `demo-masa-40`). Ana sayfa (`/`) demo modunda masa bağlantılarını listelesin.
- Demo'da şifreler env boşsa barista `1111`, yönetici `9999` olsun ve giriş ekranında bu yazsın. Gerçek modda env zorunlu; yoksa giriş "ayarlanmamış" hatası versin.
- **Yayında demo modu asla çalışmaz.** Üretimde (`NODE_ENV=production` ya da Vercel) `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `STAFF_PASSCODE`, `ADMIN_PASSCODE` veya `SESSION_SECRET` eksikse bütün istekler 503 ile "Site ayarları eksik" sayfası alır (`src/proxy.ts`), eksik değişkenin yalnızca adı günlüğe yazılır. Demo yalnızca `npm run dev` ve testlerde çalışır; testler izni süreç içinden verir, ortam değişkeniyle açılamaz.
- Bellek deposunu `globalThis` üzerinde tut (dev sunucusundaki hot reload'da kaybolmasın).

### Canlı güncelleme

- Barista paneli **2,5 saniyede bir** sunucudan siparişleri çeker (polling); yeni sipariş ağ gecikmesiyle birlikte en geç 3 saniyede görünsün. Barista sekmesi arka plandayken tarayıcı bunu yavaşlatabilir, tablette önde açık kalmalı. Neden: tarayıcı DB'ye bağlanmadığı için Supabase Realtime'ı anon role açmak gerekirdi. 40 masa ve tek barista cihazı için polling hem basit hem yeterli.
- Müşteri sipariş sayfası **5 saniyede bir** durumu çeker; sekme görünür değilken çekmez. Sipariş servis edilip değerlendirilince durur. İptalden sonra 30 saniyede bir, en fazla 15 dakika sormaya devam eder; sipariş geri alınırsa 5 saniyelik takibe döner.

## Veri modeli (Supabase / Postgres)

Şemayı `supabase/migrations/` altında SQL dosyası olarak yaz (kullanıcı Supabase SQL Editor'de çalıştıracak). Kimlikler `bigint generated always as identity`, siparişler `uuid`. Para birimi **kuruş, integer** (`price_kurus`). Yabancı anahtarlara index koy.

- `categories`: slug (benzersiz), name_tr / name_en / name_ru, sort
- `products`: category_id (silmede restrict), name_tr/en/ru, desc_tr/en/ru, price_kurus (>= 0), is_available, sort, image_path (`ornek/ad.jpg` ya da yüklenen dosyanın adı; boş olabilir)
- `cafe_tables`: number (benzersiz), token (benzersiz, rastgele varsayılan), is_active
- `orders`: id uuid, order_no (artan, müşteriye "#42" diye gösterilir), table_id, status (`new | preparing | ready | served | cancelled`), note, total_kurus, lang, client_key uuid (çift gönderimi önler; (table_id, client_key) benzersiz), created_at, updated_at (trigger ile)
- `order_items`: order_id (cascade), product_id (silmede set null), name_snapshot (Türkçe ad, barista Türkçe görür), unit_price_kurus, qty (1–20)
- `ratings`: order_id (benzersiz, sipariş başına bir değerlendirme), table_id, cafe_score (1–5), comment
- `login_attempts`: ip, created_at; (ip, created_at) index'i. Diğer tablolar gibi RLS açık, anon/authenticated yetkisiz, service_role'e açık grant
- `product_ratings`: rating_id, product_id, score (1–5); (rating_id, product_id) benzersiz. Ürün silinince puanları da silinir (cascade); eski siparişler ve kafe puanları kalır

RPC fonksiyonları (`security invoker`, `set search_path = ''`, sadece service_role çalıştırabilir):
- `place_order(p_token, p_items jsonb, p_note, p_lang, p_client_key uuid)`: masayı token'dan bul, aynı masada bu `client_key` ile sipariş varsa yenisini açmadan onu döndür (sınır kontrolünden önce), açık sipariş sınırını kontrol et, siparişi ve satırları tek işlemde oluştur. Fiyat ve ad `products`'tan alınır, sadece `is_available` ürünler. Hiç satır kalmazsa `EMPTY_ORDER` hatası.
- `reserve_login_attempt(p_ip)`: 24 saatten eski kayıtları siler; son 10 dakikada bu IP'den 8 kayıt varsa null, yoksa yeni kayıt açıp kimliğini döndürür (sayma ve yazma aynı işlemde, IP başına kilitle). Doğru şifrede kayıt silinir.
- `submit_rating(p_token, p_order_id, p_cafe_score, p_comment, p_products jsonb)`: siparişin masaya ait ve `ready`/`served` olduğunu denetler, kafe ve ürün puanlarını tek işlemde yazar.
- `cafe_rating_summary()`: kafe ortalaması ve değerlendirme sayısı.
- `product_rating_summary()`: ürün başına ortalama puan ve sayı.

Seed: 40 masa ve aşağıdaki örnek menü (ayrı bir seed SQL dosyası).

Kontrol: `supabase/kontrol.sql` hiçbir şeyi değiştirmeden RLS'i, yetkileri ve başlangıç verisini denetler; SQL Editor'de migration ve seed'den sonra çalıştırılır.

## Sayfalar

| Adres | Kim | İçerik |
|---|---|---|
| `/t/[token]` | Müşteri | Menü, sepet, sipariş gönderme |
| `/t/[token]/o/[orderId]` | Müşteri | Sipariş bileti, durum, değerlendirme |
| `/barista` | Barista | Şifre girişi → canlı sipariş panosu |
| `/admin` | Yönetici | Sekmeler: Menü, Masalar, Değerlendirmeler |
| `/admin/qr` | Yönetici | 40 masanın QR kartları, A4'e yazdırmaya hazır |
| `/` | Herkes | Liman yeşili zeminde açık renk bilet: üstte fincan çizimi ve büyük wordmark, yırtma çizgisinin altında kısa karşılama, adres, "Yol tarifi al" (kafenin Google Haritalar kaydını açar: `https://maps.app.goo.gl/KAJeVXHwQ9nvR4Sw5`) ve Instagram. Sağ üstte TR EN RU dil seçici; menüyle aynı `moita_lang` çerezini kullanır. Düğmeler liman yeşili, kategori renkleri burada kullanılmaz. Stok mekân fotoğrafı konmaz. En altta, biletin dışında küçük ve soluk "Personel girişi" bağlantısı `/barista`'ya gider (her dilde Türkçe); yönetici şifresi de orada geçer. `/admin` adresi ana sayfada gösterilmez, cihazda yer imi olarak saklanır (demo'da masa linkleri) |

### Müşteri menüsü (`/t/[token]`) — önce mobil (375px)
- Üstte biletin yeşil üst yarısı (`TicketStub`): beyaz wordmark, sağda dil seçici (TR EN RU), büyük serif "Masa 12", altında yarım daire delikler ve kesik çizgi. Sipariş gönderilince aynı parça, aynı yerde biletin tamamına dönüşür.
- Kaydırdıkça aktif kategoriyi gösteren, yatay kayan yapışkan kategori sekmeleri.
- Her kategori kendi renginde, ekranın enini kaplayan bir bölümdür. Ürün satırı: solda kare fotoğraf (yoksa beyaz zeminde fincan ya da pasta çizimi), ad (serif), kısa açıklama, fiyat; sağda beyaz yuvarlak "+" düğmesi. Sepete girince kategorinin koyu tonunda dikey sayaca dönüşür, "+" yerinden oynamaz. Stokta olmayan ürün üstü çizili ve "Şu an yok" yazılı, eklenemez. En az 3 puanı olan ürünlerde "★ 4.6 (12)".
- Sepet doluyken altta sabit siyah çubuk: "Sepeti gör · 3 ürün   ₺545". Müşteri adet değiştirince adet kısaca vurgulanır (sayfa açılırken değil).
- Sepet alt panel (bottom sheet): satırlar + sayaç, not alanı ("yulaf sütü, şekersiz" gibi), toplam, "Siparişi gönder", altında "Ödeme kasada ya da masada alınır." Esc ve arka plana dokunma kapatır, açılınca odak panele gider.
- Sepet ve son siparişler `localStorage`'da masa token'ına göre tutulur (try/catch ile; gizli modda hata vermesin). Daha önce sipariş verildiyse üstte "Siparişlerim · #42" bağlantısı.
- Dil seçimi `moita_lang` çerezine yazılır; ilk girişte `Accept-Language`'den tahmin edilir; telefon TR/EN/RU dışında bir dildeyse İngilizce, dil bilgisi yoksa Türkçe açılır. Çeviri eksikse Türkçeye düşülür. `<html lang>` güncellenir.
- Geçersiz token: "Bu QR kod geçerli değil…" mesajı (3 dilde).

### Sipariş bileti (`/t/[token]/o/[orderId]`)
- Tasarımın akılda kalan tek öğesi bilet; menü onun üst yarısıyla açılır, burada tamamlanır. Siparişi **sinema bileti** gibi göster. Yanlarda yarım daire delikler, ortada kesik çizgi (yırtma yeri). Üst kısımda wordmark ve büyük serif masa numarası; alt kısımda sipariş no, saat, ürünler, not, toplam.
- Altında durum cümlesi ("Baristalar siparişini hazırlıyor.") ve 4 adımlı ilerleme çubuğu. "Hazır" adımı amber renkte. Durum değişince yeni adım dolarak ilerler.
- Durum `ready` veya `served` olunca değerlendirme formu: her ürün için 5 yıldız, "Moita'yı puanla" 5 yıldız (zorunlu), yorum (isteğe bağlı), "Değerlendirmeyi gönder". Gönderilince teşekkür mesajı. Sipariş başına bir kez.
- İptal edilen siparişte açıklayıcı mesaj.

### Barista panosu (`/barista`)
- Telefonda tek sütun, tablet/masaüstünde 3 sütun: **Yeni / Hazırlanıyor / Hazır**, başlıkta adet.
- Sipariş kartı: büyük "Masa 12", "#42", geçen süre ("4 dk"; 10 dakikayı geçince kırmızı), ürünler büyük yazıyla, not amber arka planla vurgulu, müşteri dili TR değilse küçük "EN"/"RU" rozeti, toplam tutar.
- Kartta tek ana düğme: Hazırlamaya başla → Hazır → Servis edildi. Yeni ve hazırlanan siparişte onay soran "İptal". Tıklayınca iyimser güncelleme yap, hata olursa uyar.
- Yeni sipariş gelince: ses (Web Audio ile iki tonlu kısa bip; tarayıcılar ses için bir dokunuş istediğinden "Sesi aç" düğmesi, tercih localStorage'da; iPhone sessiz modunu aşmak için `navigator.audioSession.type = "playback"`, gerçek iPhone'da doğrulanana kadar README'deki uyarı kalır), titreşim, sekme başlığında "(2) Yeni sipariş", kartta belirgin çerçeve.
- "Ekran açık kalsın" düğmesi (Screen Wake Lock API, destekleniyorsa).
- Üstte "Yönetim" bağlantısı yalnızca yönetici oturumunda görünür, `/admin`'e gider.
- Bağlantı koparsa üstte "Bağlantı yok" uyarısı.
- Altta katlanır liste: son 2 saatte servis edilen veya iptal edilenler, "Geri al" ile bir önceki duruma döner: servis edildi → hazır, iptal → yeni. İptalden dönen sipariş yeniden kuyruğa girer ama ses, başlık uyarısı ve çerçeve çıkmaz; yalnızca kartı görünür (`status = new` ve `updated_at <> created_at`).
- Altta katlanır "Ürünler" bölümü: yalnızca "şu an yok / var" anahtarı.

### Yönetim (`/admin`)
- **Görünüm**: üstte liman yeşili bant (wordmark, sekmeler, barista panosu, çıkış). Menü sekmesinde kategoriler müşteri menüsündeki renklerinde, ürünler beyaz kartta; masalar ve yorumlar da kart. Bilgisayarda çok sütun.
- **Menü**: kategori ekle/düzenle/sil (içinde ürün varsa silinmez ve nedeni yazılır); ürün ekle/düzenle/sil; TR/EN/RU ad ve açıklama alanları (TR zorunlu); fiyat TL olarak girilir, kuruşa çevrilir; sıra; tek dokunuşla "şu an yok / var" anahtarı (en sık kullanılacak işlem bu, listede doğrudan görünsün).
- **Masalar**: masa sayısı (1–200) ayarı (azaltınca fazla masalar silinmez, kapatılır); liste (numara, aktif mi, QR bağlantısı); "QR'ı yenile"; "QR'ları yazdır" → `/admin/qr`.
- **QR çıktısı**: A4'te sayfa başına 6 kart. Kartta wordmark, "Masa 12", QR, altında "Menü ve sipariş için okutun · Scan to order · Сканируйте, чтобы заказать". QR adresi için önce `SITE_URL` env, yoksa isteğin host'u. `SITE_URL` boş ya da geçersizse veya adres yerel ağdaysa sayfa "bu QR'ları basma" diye uyarır. `@media print`'te düğmeler gizlensin.
- **Değerlendirmeler**: kafe ortalaması ve toplam sayı, kaç kişinin kaç yıldız verdiği (son 100 değerlendirmeden), ürün ortalamaları (düşükten yükseğe sıralanabilir), son 100 değerlendirme (tarih, masa, sipariş no, yıldızlar, yorum).

## Tasarım

Hedef: canlı, net ve Moita'ya ait (kullanıcı 25.12.2026'da canlı renkli seçeneği seçti). Genel geçer "kafe şablonu" gibi durmasın.

- **Renkler**
  - Kağıt `#F1F4F2` (serin, hafif yeşilimsi beyaz; krem DEĞİL)
  - Mürekkep `#000000` (logodaki saf siyah)
  - Liman yeşili `#006B5E` (vurgu ve ana düğmeler; kafenin iç duvarındaki yeşilden)
  - Soluk yeşil `#BFE9DC`
  - Kategori renkleri (`.tone-0` … `.tone-4`, menüdeki sıraya göre; koyu ton başlık ve sayaç, açık ton bölümün zemini): nane `#00574D`/`#A9E2D2`, leylak `#4A3590`/`#D6CCF7`, gök mavisi `#07507F`/`#A5D8F6`, limon yeşili `#485700`/`#DBEA94`, mercan `#8F2414`/`#FFC0AE`
  - Gri metin `#56645F`, çizgi `#D3DAD6`
  - Sinema amberi `#E8A93A` (sadece "Hazır" durumu, yıldızlar ve not vurgusu)
  - Hata `#B3261E`
- **Tipografi**: kategori başlıkları büyük, italik Cormorant (kategorinin koyu tonu); ürün adları Cormorant semibold; geri kalan her şey Manrope. Fiyatlarda `tabular-nums`.
- **Yerleşim**: müşteri ekranlarında kart yığını yok (yönetimde kart kullanılır). Menü ince çizgilerle ayrılmış liste, sola hizalı. Tek yuvarlatma dili: düğmeler tam yuvarlak (pill), paneller büyük köşe.
- **Kaçınılacaklar**: emoji, TÜMÜ BÜYÜK HARF etiketler, başlıklarda tek kelimeyi renklendirme, her kartta gölge, giriş animasyonları, gradyan süsler, düğme metninin sonuna "→". Hareket yalnızca müşterinin dokunuşuna ya da sipariş durumunun değişmesine tepki olarak kullanılır.
- **Erişilebilirlik**: dokunma hedefleri en az 40px, görünür klavye odağı, `prefers-reduced-motion`'a uy, form alanlarında etiket, durum değişimlerinde `aria-live`, iPhone çentiği için `env(safe-area-inset-bottom)`.
- **Metin dili**: sade, etken çatı, ne olacağını söyleyen düğmeler ("Siparişi gönder", "Değerlendirmeyi gönder"). Hata mesajı ne olduğunu ve ne yapılacağını söylesin, özür dilemesin.

## Örnek menü (fiyatlar TL, örnektir)

Açıklamaları da 3 dile çevir; Rusçayı doğal yaz.

| Kategori | Ürün (TR / EN / RU) | Fiyat | Açıklama (TR) |
|---|---|---|---|
| Espresso bazlı | Espresso / Espresso / Эспрессо | 120 | Tek shot, günün çekirdeği. |
| | Americano / Americano / Американо | 150 | Çift shot ve sıcak su. |
| | Cortado / Cortado / Кортадо | 160 | Eşit oranda espresso ve süt. |
| | Flat White / Flat White / Флэт уайт | 185 | Çift ristretto, ince köpüklü süt. |
| | Cappuccino / Cappuccino / Капучино | 185 | Espresso, süt ve bol köpük. |
| | Latte / Latte / Латте | 190 | Yumuşak içimli, bol sütlü. |
| | Mocha / Mocha / Мокко | 210 | Bitter çikolata, espresso ve süt. |
| Demleme | V60 / V60 / V60 | 200 | Tek kökenli çekirdekle filtre demleme. |
| | Chemex (2 kişilik) / Chemex (for two) / Кемекс (на двоих) | 360 | Paylaşmak için temiz ve berrak bir demleme. |
| | Türk kahvesi / Turkish coffee / Кофе по-турецки | 130 | Közde, yanında lokum ve su. |
| Soğuk | Cold Brew / Cold Brew / Колд брю | 200 | 18 saat soğuk demleme. |
| | Iced Latte / Iced Latte / Айс латте | 200 | Buz, süt ve çift shot. |
| | Iced Americano / Iced Americano / Айс американо | 160 | Buz üzerine çift shot. |
| | Espresso Tonic / Espresso Tonic / Эспрессо-тоник | 220 | Tonik, buz ve portakal kabuğu. |
| | Ev yapımı limonata / House lemonade / Домашний лимонад | 170 | Taze sıkım limon ve nane. |
| Çay ve diğerleri | Çay / Turkish tea / Турецкий чай | 60 | İnce belli bardakta. |
| | Matcha Latte / Matcha Latte / Матча латте | 230 | Seremonik matcha ve süt. |
| | Chai Latte / Chai Latte / Чай латте | 210 | Baharatlı siyah çay ve süt. |
| | Sıcak çikolata / Hot chocolate / Горячий шоколад | 200 | Bitter çikolata, sıcak süt. |
| Tatlı ve atıştırmalık | San Sebastian / San Sebastian cheesecake / Чизкейк Сан-Себастьян | 260 | Yanık yüzeyli cheesecake. |
| | Brownie / Brownie / Брауни | 190 | Yoğun çikolatalı, cevizli. |
| | Kurabiye / Cookie / Печенье | 110 | Tuzlu karamel ve çikolata parçalı. |
| | Tereyağlı kruvasan / Butter croissant / Круассан | 150 | Günlük, fırından. |

Kategori adları: Espresso bazlı / Espresso / На основе эспрессо · Demleme / Brewed / Альтернатива · Soğuk / Cold / Холодные напитки · Çay ve diğerleri / Tea & more / Чай и другое · Tatlı ve atıştırmalık / Sweets & bites / Десерты и выпечка

## Ortam değişkenleri (`.env.example` oluştur)

```
SUPABASE_URL=
SUPABASE_SECRET_KEY=      # sadece sunucu
STAFF_PASSCODE=           # barista, en az 8 karakter önerilir
ADMIN_PASSCODE=           # yönetici, baristadan farklı
SESSION_SECRET=           # 40+ karakter rastgele
SITE_URL=                 # QR kodlardaki adres, örn. https://menu.moitacoffee.com
```

## Yapım sırası

Her adımın sonunda `npm run build` hatasız geçsin ve adımı kullanıcıya kısaca göster.

1. **Kurulum**: Next.js + Tailwind + fontlar, `Store` arayüzü, bellek içi demo deposu, örnek menü, doğrulama yardımcıları.
2. **Müşteri menüsü ve sepet**: demo'da `/t/demo-masa-5` üzerinden sipariş verilebilsin.
3. **Sipariş bileti ve değerlendirme**.
4. **Barista panosu**: iki tarayıcı sekmesiyle dene (birinde sipariş ver, diğerinde 3 saniye içinde görünsün, durum değişince müşteri ekranı güncellensin).
5. **Yönetim paneli ve QR çıktısı**.
6. **Supabase**: migration + seed SQL, `supabase` deposu, kurulum talimatı.
7. **Uçtan uca test**: `webapp-testing` skill'i ile Playwright. Senaryo: menüyü aç → 2 ürün ekle → not yaz → gönder → barista girişi → durumu ilerlet → müşteri ekranında "Hazır" → değerlendir → yönetimde değerlendirmeyi gör. Ayrıca geçersiz token, stokta olmayan ürün, yanlış şifre, başka masanın siparişine erişim denemesi (reddedilmeli). Ekran görüntülerini mobil (375px) ve tablet boyutunda kontrol et.
   - Kalıcı testler `tests/e2e/` altında, `@playwright/test` ile (geliştirme paketi). Üç proje: bilgisayardaki Edge, WebKit (Safari motoru) ve iPhone emülasyonu. Test WebKit'inde ses ve PDF yok; barista sesi iPhone'da elle denenir. Komut: `npm run test:e2e` (önce derler). Yetki testleri: `npm run test:http`, birim testleri: `npm test`.
   - **Testler yalnızca demo modunda çalışır, gerçek Supabase'e asla bağlanmaz.** `.env.local` içindeki Supabase değişkenleri yok sayılır. Bu değişkenler terminalde ya da sistemde tanımlıysa testler başlamadan durur ve uyarır. Sunucu açan her test `tests/support/demo-server.ts` üzerinden açar; bu koruma `tests/demo-guard.test.ts` ile denetlenir.
8. **README.md (Türkçe)**: demo modda çalıştırma, Supabase kurulumu (SQL Editor'de migration'ları çalıştırma, anahtarları alma), Vercel'e yükleme, QR yazdırma, şifreleri belirleme.
9. **Yayına alma**, bu sırayla:
   1. Vercel'e yükle. Bölge `vercel.json` içinde sabit: `dub1` (Supabase projesi İrlanda'da, `eu-west-1`). İkisi aynı bölgede kalmalı. Ön gösterim ücretsiz (Hobby) planda yapılır; kafe gerçek sipariş almaya başlamadan Pro'ya geçilir, çünkü Hobby ticari kullanıma kapalı.
   2. Ortam değişkenlerini Vercel'e gir (`.env.example` listesindekiler; gizli değerler git'e ya da sohbete yazılmaz).
   3. Alan adını bağla ve `SITE_URL`'i bu adrese ayarla.
   4. Yayındaki sitede kısa bir duman testi yap.
   5. Hepsi tamamsa QR'ları bas.

## Hangi skill ne zaman

Proje klasöründe `.claude/skills/` altında kurulu:
- `frontend-design`: müşteri ekranları ve bilet tasarımı. Yukarıdaki tasarım kararlarını bozma.
- `vercel-react-best-practices`: Server Components / Server Actions, gereksiz istemci JS'inden kaçınma, paralel veri çekme (`Promise.all`), action'larda yetki kontrolü.
- `web-design-guidelines`: bitmiş ekranları erişilebilirlik ve kullanım açısından gözden geçir.
- `supabase` ve `supabase-postgres-best-practices`: şema, RLS, grant'ler, index'ler, RPC. Supabase sık değişiyor; uygulamadan önce güncel dokümana bak.
- `webapp-testing`: 7. adım.

## Kapsam dışı (v1)

Online ödeme, fiş yazıcı, garson çağırma, ürün seçenekleri/ekstralar (yulaf sütü +₺, ekstra shot; şimdilik sipariş notuyla), müşteri hesabı, raporlama/ciro ekranı. Bunlar istenirse sonraki sürüm.

## Kullanıcıdan beklenenler (açık konular)

- Gerçek menü ve fiyatlar (yönetim panelinden girilecek)
- Kesin masa sayısı (şimdilik 40)
- Alan adı (QR'lar basılmadan önce `SITE_URL` kesinleşmeli; sonradan değişirse QR'lar yeniden basılır)
- Ürün ve mekân fotoğrafları (şimdilik örnek)
- Logo dosyası (SVG ya da yüksek çözünürlüklü PNG), gelirse wordmark yerine kullanılır
- Supabase projesi ve Vercel hesabı
