# Moita Coffee: QR menü ve sipariş

Müşteri masadaki QR kodu telefonuyla okutur, menüyü görür, sipariş verir ve siparişinin durumunu izler. Baristalar siparişleri panodan yönetir. Yönetici menüyü, masaları ve QR kodları düzenler, değerlendirmeleri okur. Ödeme kasada ya da masada alınır.

- Kafe sahibi ya da baristaysan: [Günlük kullanım](#günlük-kullanım)
- Geliştiriciysen: [Geliştirici için kurulum](#geliştirici-için-kurulum)
- Açılıştan önce herkes: [Kafe açılmadan önce](#kafe-açılmadan-önce)

---

## Günlük kullanım

Aşağıda **site adresin** diye geçen yer, menünün açıldığı adrestir. Örnek: `https://menu.moitacoffee.com`

### Barista: güne başlarken

1. Tablette ya da telefonda **site adresin/barista** sayfasını aç. Ana sayfanın en altındaki **Barista girişi** bağlantısı da buraya gelir. İlk açışta **tablete yer imi olarak kaydet**, sonra hep oradan aç.
2. Barista şifresini yaz, **Giriş yap**'a dokun. Giriş 16 saat geçerlidir, sonra yeniden sorulur.
3. **Sesi aç** düğmesine dokun. Kısa bir bip duyarsın ve düğmede **Ses açık** yazar.
4. **Ekran açık kalsın** düğmesine dokun. Düğme yeşile döner ve ekran kendiliğinden kapanmaz.
5. Bu sayfayı gün boyu **önde açık bırak**. Başka bir uygulamaya geçersen yeni siparişi geç duyabilirsin.

Dikkat edilecekler:

- Düğmede **Ses için dokun** yazıyorsa ses kapalıdır, bir kez dokun.
- **Pano için en güvenli cihaz Android tablet ya da kasa bilgisayarıdır.**
- **iPhone ve iPad sessiz moddayken ses çıkmayabilir.** Yandaki sessiz anahtarını ya da Denetim Merkezi'ndeki sessiz modu kapat, sesi yükselt. Ses açıkken aynı cihazda çalan müzik durabilir.
- **Ekran açık kalsın** düğmesi görünmüyorsa cihazın bunu desteklemiyordur. Ekranın kapanma süresini cihazın ayarlarından uzat. Düğme kendiliğinden kapanıyorsa pil tasarrufunu kapat.
- Üstte **Bağlantı yok** yazarsa yeni siparişler görünmez. İnternet gelince pano kendiliğinden devam eder.

### Siparişi ilerletme

Yeni sipariş birkaç saniye içinde **Yeni** bölümüne düşer, ses çalar ve kartın çevresinde kalın bir çerçeve olur. Turuncu kutudaki yazı müşterinin notudur. Karttaki yeşil düğmeye sırayla dokun:

| Düğme | Ne zaman | Müşteri ne görür |
|---|---|---|
| **Hazırlamaya başla** | Hazırlamaya başlarken | Baristalar siparişini hazırlıyor. |
| **Hazır** | İçecekler hazır olunca | Siparişin hazır, birazdan masanda. |
| **Servis edildi** | Masaya bırakınca | Siparişin masanda. Afiyet olsun. |

- Sağ üstteki süre 10 dakikayı geçince kırmızı olur.
- **EN** ya da **RU** yazıyorsa müşteri menüyü İngilizce ya da Rusça kullanıyordur.
- Bir masada en fazla 5 sipariş aynı anda bekleyebilir. Yeni sipariş veremeyen masa olursa bekleyen siparişleri ilerlet.

### İptal ve geri alma

- **İptal etmek için** kartta **İptal**'e, sonra **Evet, iptal et**'e dokun. Hazır olan sipariş iptal edilmez.
- **Yanlış dokunduysan** altta **Son 2 saatte servis edilen ve iptal edilenler** satırını aç, siparişin yanındaki **Geri al**'a dokun. İptal edilen sipariş **Yeni** bölümüne, servis edilen sipariş **Hazır** bölümüne döner. Geri alınan sipariş için ses çalmaz.

### Biten ürünü "şu an yok" yapma

1. Barista panosunun en altında **Ürünler** satırını aç.
2. Biten ürünün anahtarına dokun, **Şu an yok** yazar.
3. Ürün gelince aynı anahtara yeniden dokun, **Var** yazar.

Müşteri ürünü menüde üstü çizili görür ve sipariş edemez. Yönetici aynı anahtarı **Menü** sekmesinde de bulur.

### Yönetici: menü ve fiyatlar

**site adresin/admin** sayfasını aç, yönetici şifresiyle gir. **Menü** sekmesindesin. Bu sayfayı kendi cihazına yer imi olarak kaydet. Ana sayfanın en altındaki **Yönetici girişi** bağlantısı da buraya gelir. Barista panosuna üstteki **Barista panosu** bağlantısından geçer, panodaki **Yönetim** bağlantısıyla dönersin. **Yönetim** bağlantısı barista şifresiyle girenlere görünmez.

- **Fiyat değiştirmek için** ürünün altındaki **Düzenle**'ye dokun, fiyatı `185` ya da `185,50` gibi yaz, **Kaydet**'e dokun. Önceden verilmiş siparişlerin tutarı değişmez.
- **Fotoğraf eklemek için** **Düzenle**'ye dokun, **Fotoğraf seç** ile telefonundan ya da bilgisayarından bir fotoğraf seç, **Kaydet**'e dokun. Fotoğraf ortasından kare kesilir ve kendiliğinden küçültülür. Fotoğrafı olmayan ürün küçük bir çizimle görünür.
- **Ürün eklemek için** kategorinin altındaki **Ürün ekle**'ye dokun. Türkçe ad ve fiyat zorunludur. İngilizce ya da Rusça boşsa müşteri Türkçesini görür.
- **Sırayı değiştirmek için** ürünü düzenle, **Sıra** alanına sayı yaz. Küçük sayı üstte görünür.
- **Silmek için** **Sil**'e dokun. Ürünle birlikte ona verilen puanlar da silinir, eski siparişler kalır. Ürün geçici olarak bittiyse silme, **Şu an yok** yap.
- **Kategori silmek için** önce içindeki ürünleri sil ya da başka kategoriye taşı.

Müşterilerin yorumları ve yıldızları **Değerlendirmeler** sekmesindedir.

### QR çalınır ya da kopyalanırsa

Biri kafede olmadığı halde bir masadan sipariş veriyorsa o masanın QR'ını yenile:

1. Yönetim sayfasında **Masalar** sekmesini aç.
2. Masanın yanındaki **QR'ı yenile**'ye dokun ve onayla. **Eski QR o anda çalışmaz olur.**
3. **QR'ları yazdır**'a dokun. Açılan sayfada **Yazdır**'a bas ve yalnızca o masanın olduğu sayfayı seç. Her sayfada 6 masa vardır: 1–6 birinci, 7–12 ikinci sayfadadır.
4. Yeni kartı kesip masaya yapıştır, eskisini at.

Masada bekleyen sipariş varsa müşteri durumunu artık göremez. Sipariş barista panosunda kalır.

QR kartının kendisi çalındıysa ve kimse kötüye kullanmıyorsa aynı kartı yeniden basman da yeter. Emin değilsen yenile.

### Masa sayısını değiştirme

**Masalar** sekmesinde sayıyı yazıp **Kaydet**'e dokun. Sayıyı azaltırsan fazla masalar kapanır ama silinmez. Yeniden artırırsan aynı QR'larla açılırlar.

### Şifre değiştirme

Barista işten ayrılınca ya da şifre başkasının eline geçince değiştir. Şifreler sitenin kurulu olduğu Vercel hesabında durur:

1. [vercel.com](https://vercel.com) adresinde projeyi aç, **Settings**, sonra **Environment Variables** bölümüne gir.
2. Barista şifresi için `STAFF_PASSCODE`, yönetici şifresi için `ADMIN_PASSCODE` satırını düzenle, yeni şifreyi yaz ve kaydet. Eski şifre güvenlik gereği orada görünmeyebilir.
3. **Deployments** bölümünde en üstteki kaydın menüsünden **Redeploy**'u seç. **Bunu yapmazsan eski şifre geçerli kalır.**
4. Birkaç dakika sonra yeni şifreyle gir.

- Yeni şifre geçerli olunca eski şifreyle açılmış bütün oturumlar kapanır. Baristalara yeni şifreyi önceden ver.
- Şifre en az 8 karakter olsun. İki şifre aynı olamaz, aynıysa kimse giriş yapamaz.
- 8 yanlış denemeden sonra o internet bağlantısından giriş 10 dakika kapanır. Açık olan pano çalışmaya devam eder.

---

## Geliştirici için kurulum

Next.js (App Router), React, TypeScript, Tailwind CSS ve Supabase (Postgres). Kararların ve kuralların tamamı [CLAUDE.md](CLAUDE.md) dosyasındadır.

Gerekenler: Node.js 22.18 ya da üstü, npm.

### Demo modu

```
npm install
npm run dev
```

`SUPABASE_URL` ve `SUPABASE_SECRET_KEY` boşsa uygulama bellek içi örnek veriyle açılır. http://localhost:3000 masa bağlantılarını listeler. Barista şifresi `1111`, yönetici şifresi `9999`. Sunucu kapanınca veriler silinir.

Demo modu yalnızca `npm run dev` ile çalışır. Yayında ya da `npm start` ile açılan sürümde zorunlu değişkenlerden biri eksikse site "Site ayarları eksik" sayfasını gösterir ve eksik değişkenin adını sunucu günlüğüne yazar.

Safari `http://localhost` üzerinde `npm start` ile açılan üretim sürümünde oturumu tutmaz, çünkü oturum çerezi yalnızca HTTPS'te gönderilir. Yayındaki site bundan etkilenmez.

### Supabase kurulumu

1. [supabase.com](https://supabase.com) adresinde boş bir proje aç. Bölge proje açılırken belirlenir, sonradan değişmez. Yeni kurulumda **Central EU (Frankfurt)** seç ve `vercel.json` içindeki bölgeyi `fra1` yap. Mevcut Moita projesi **İrlanda**'dadır (`eu-west-1`), bu yüzden dosyada `dub1` yazar. İkisi aynı bölgede olmazsa her istek yavaşlar.
2. **SQL Editor**'de şu dosyaların **içeriğini** sırayla, her birini ayrı sorguda çalıştır:

   | Sıra | Dosya | Ne yapar |
   |---|---|---|
   | 1 | `supabase/migrations/20261225120000_schema.sql` | Tablolar, RLS, yetkiler |
   | 2 | `supabase/migrations/20261225120100_functions.sql` | Fonksiyonlar |
   | 3 | `supabase/seed.sql` | 40 masa ve örnek menü |
   | 4 | `supabase/migrations/20261225190000_product_photos.sql` | Ürün fotoğrafları ve örnek fotoğraflar |
   | 5 | `supabase/kontrol.sql` | Yalnızca okur; 13 satırın hepsi `TAMAM` olmalı |

3. **Settings > API Keys** bölümünden `sb_secret_` ile başlayan secret key'i al.

İlk dört dosya bir kez çalıştırılır. Hata olursa hiçbir değişiklik kalmaz. `already exists` hatası o dosyanın daha önce çalıştığını gösterir, sıradakine geç. `kontrol.sql` içindeki masa, kategori, ürün ve sipariş sayıları yeni kurulum içindir; menü düzenlendikten ya da sipariş alındıktan sonra bu satırların `HATA` göstermesi normaldir.

Tarayıcı veritabanına hiç bağlanmaz. Bütün okuma ve yazma sunucuda secret key ile yapılır.

### Ortam değişkenleri

`.env.example` dosyasını `.env.local` adıyla kopyala ve doldur. Bu dosya git'e girmez.

| Değişken | Açıklama |
|---|---|
| `SUPABASE_URL` | `https://PROJE-KODUN.supabase.co` |
| `SUPABASE_SECRET_KEY` | `sb_secret_...` Yalnızca sunucu. Başına `NEXT_PUBLIC_` ekleme. |
| `STAFF_PASSCODE` | Barista şifresi, en az 8 karakter |
| `ADMIN_PASSCODE` | Yönetici şifresi, baristanınkinden farklı |
| `SESSION_SECRET` | 40 ya da daha fazla rastgele karakter. Değişirse bütün oturumlar kapanır. |
| `SITE_URL` | QR kodlardaki adres, örnek: `https://menu.moitacoffee.com` |

`SESSION_SECRET` üretmek için:

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

İki Supabase değişkeninden yalnızca biri doluysa uygulama sessizce demo moduna düşmez, hata verir. `.env.local` doluyken `npm run dev` **gerçek veritabanını** kullanır.

### Testler

| Komut | Ne yapar |
|---|---|
| `npm test` | Birim testleri |
| `npm run test:http` | Yetki ve yayın ayarı testleri. Önce `npm run build` gerekir. |
| `npm run test:e2e` | Derler, sonra Edge, Safari motoru ve iPhone ekranında bütün akışı dener |
| `npm run typecheck` | Tip kontrolü |

`test:e2e` bilgisayardaki Microsoft Edge'i kullanır. Safari motorunu bir kez kur:

```
npx playwright install webkit
```

Tek tarayıcıda denemek için: `npx playwright test --project=edge` (diğerleri `safari`, `iphone`). Ekran görüntüleri `test-results/` klasörüne yazılır.

**Gerçek veritabanı koruması.** Testler sipariş verir, ürün siler ve masa kapatır, bu yüzden yalnızca demo modunda çalışır:

- `.env.local` içindeki Supabase değişkenleri yok sayılır.
- `SUPABASE_URL` ya da `SUPABASE_SECRET_KEY` terminalde veya sistemde tanımlıysa testler başlamadan durur ve `TESTLER DURDURULDU` yazar. Değişkeni terminalden kaldırıp yeniden dene.
- Sunucu açılınca demo modunda olduğu doğrulanır, değilse hiçbir test başlamaz.

Sunucu açan yeni bir test yazarsan sunucuyu `tests/support/demo-server.ts` ile aç.

Testler Safari'nin kendisini değil motorunu kullanır. Windows'taki sürümünde ses yoktur, barista sesini gerçek iPhone'da elle dene.

### Vercel'e yükleme

1. Kodu **özel (private)** bir GitHub deposuna gönder.
2. [vercel.com](https://vercel.com) adresinde bu depoyu yeni proje olarak içe aktar.
3. **Settings > Environment Variables** bölümüne yukarıdaki altı değişkeni **Production** için gir. Gizli olanları **Secret** olarak kaydet. Alan adı kesinleşmediyse `SITE_URL` boş kalabilir, diğer beşi zorunludur. Site "Site ayarları eksik" derse eksik değişkenin adına **Logs** bölümünden bak.
4. Bölge için panelde bir şey seçme. `vercel.json` içindeki `regions` panel ayarının yerine geçer.
5. **Settings > Domains** bölümünden alan adını bağla, `SITE_URL` değerini bu adrese ayarla.
6. **Deployments** bölümünden yeniden yayınla (**Redeploy**). Ortam değişkeni değişiklikleri ancak yeni yayında geçerli olur.

Ücretsiz planların kısıtları:

- **Vercel Hobby** yalnızca kişisel ve ticari olmayan kullanım içindir ([kullanım koşulları](https://vercel.com/legal/terms)). Kafe için ücretli plan gerekir.
- **Supabase Free** projesi 7 gün az kullanılırsa duraklatılır ([ayrıntı](https://supabase.com/docs/guides/platform/free-project-pausing)). Duraklatılırsa menü açılmaz. Ücretli planda duraklatma yoktur.

---

## Kafe açılmadan önce

Sırayla yap ve işaretle:

- [ ] **Şifreler.** Güçlü ve birbirinden farklı barista ve yönetici şifreleri ile uzun bir `SESSION_SECRET` belirle. Deneme sırasında paylaşılan şifreleri kullanma.
- [ ] **Vercel planı.** Ön gösterim ücretsiz planda yapıldıysa gerçek sipariş almadan önce Pro plana geç.
- [ ] **Menü.** Örnek ürünlerin yerine gerçek menüyü ve fiyatları gir. **Örnek fotoğrafları kafenin kendi fotoğraflarıyla değiştir**. Üç dilde de bir kez baştan sona oku. Masa sayısını kontrol et.
- [ ] **Site adresi.** Alan adını kesinleştir, `SITE_URL` değerini gir ve yeniden yayınla. QR sayfasındaki kırmızı "Bu QR'ları henüz basma" uyarısı kaybolmalı. Adres sonradan değişirse bütün QR'lar yeniden basılır.
- [ ] **Telefon denemesi.** Yayındaki sitede hem iPhone hem Android ile dene:
  - [ ] Menü açılıyor, diller değişiyor
  - [ ] Sipariş gidiyor ve panoya düşüyor
  - [ ] Barista cihazında yeni siparişin sesi duyuluyor
  - [ ] **Ekran açık kalsın** açıkken ekran kapanmıyor
- [ ] **Yedek internet.** Kafenin Wi-Fi'si kesilirse barista tabletinin neye bağlanacağını belirle: tabletin kendi mobil verisi ya da bir telefonun hotspot'u. Tableti hotspot'a önceden bir kez bağla ki şifresi kayıtlı kalsın. Wi-Fi'yi kapatıp dene: **Bağlantı yok** uyarısı kaybolmalı ve yeni sipariş panoya düşmeli.
- [ ] **Tek sayfa QR baskısı.** Önce yalnızca bir QR sayfası bas. Yazdırma ayarında ölçek **%100** olsun, "sayfaya sığdır" kapalı olsun. Kartları telefonla okut, doğru masa açılmalı. Sonra hepsini bas.
- [ ] **Test siparişlerini sil ve numarayı sıfırla.** Bütün denemeler bittikten sonra, açılıştan hemen önce yap.

### Test siparişlerini silme ve numarayı sıfırlama

> **Uyarı: Kafe açıldıktan sonra çalıştırma.** İlk komut **bütün** siparişleri ve değerlendirmeleri kalıcı olarak siler, geri alınamaz.

Supabase'de **SQL Editor**'ü aç.

1. Bütün siparişleri sil. Değerlendirmeler ve puanlar da birlikte silinir. Menü ve masalar kalır:

   ```sql
   delete from public.orders;
   ```

2. Sipariş kalmadığını kontrol et. Sonuç `0` olmalı:

   ```sql
   select count(*) from public.orders;
   ```

3. Sonuç `0` ise numarayı sıfırla. İlk sipariş #1 olur:

   ```sql
   alter table public.orders alter column order_no restart with 1;
   ```

> **Uyarı: Sipariş varken numarayı sıfırlama.** Her numara bir kez kullanılabilir. Eski siparişler dururken sayaç 1'e dönerse yeni siparişler eski numaralarla çakışır ve müşteriler sipariş veremez.
