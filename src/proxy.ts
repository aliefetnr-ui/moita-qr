import { NextResponse } from "next/server";
import { getMissingSettings } from "@/lib/env";

// Sayfalar, sipariş gönderme ve durum sorguları dahil her istek buradan geçer.
export const config = {
  matcher: "/((?!_next/static|_next/image|favicon.ico).*)",
};

let hasLogged = false;

/** Yayında zorunlu bir ayar eksikse uygulama hiç açılmaz, hata sayfası gösterir. */
export function proxy() {
  const missing = getMissingSettings();
  if (missing.length === 0) return NextResponse.next();

  if (!hasLogged) {
    hasLogged = true;
    console.error(
      `Site açılmadı. Eksik ortam değişkeni: ${missing.join(", ")}`,
    );
  }
  return new NextResponse(SETUP_ERROR_PAGE, {
    status: 503,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

// Uygulamanın geri kalanına bağlı olmasın diye kendi başına yeten bir sayfa.
// Eksik değişkenin adı burada yazmaz, yalnızca sunucu günlüğüne düşer.
const SETUP_ERROR_PAGE = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Site ayarları eksik | Moita Coffee</title>
<style>
body { margin: 0; background: #f1f4f2; color: #000; font: 1.0625rem/1.6 system-ui, sans-serif; }
main { max-width: 32rem; margin: 0 auto; padding: 3.5rem 1.25rem; }
h1 { margin: 0 0 1.5rem; color: #0e5a54; font: italic 500 2.25rem/1.15 Georgia, serif; }
p { margin: 0 0 1rem; }
.staff { margin-top: 2rem; padding-top: 1rem; border-top: 1px solid #d3dad6; color: #56645f; }
</style>
</head>
<body>
<main>
<h1>Site ayarları eksik</h1>
<p>Menü şu an açılmıyor. Siparişini kasadan verebilirsin.</p>
<p lang="en">The menu is unavailable right now. Please order at the counter.</p>
<p lang="ru">Меню сейчас недоступно. Сделайте заказ на кассе.</p>
<p class="staff">Yöneticiysen: zorunlu bir ortam değişkeni eksik. Adı sunucu günlüğünde yazıyor. Değişkeni ekleyip siteyi yeniden yayınla.</p>
</main>
</body>
</html>
`;
