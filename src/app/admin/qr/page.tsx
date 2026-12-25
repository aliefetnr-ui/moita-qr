import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import QRCode from "qrcode";
import { AdminLogin } from "@/components/admin/admin-login";
import { PrintButton } from "@/components/admin/print-button";
import { Wordmark } from "@/components/wordmark";
import { getRole } from "@/lib/auth/current";
import { resolveSiteUrl } from "@/lib/site-url";
import { getStore } from "@/lib/store";

export const metadata: Metadata = {
  title: "Masa QR kodları",
  robots: { index: false, follow: false },
};

const CARDS_PER_PAGE = 6;

export default async function QrPage() {
  const role = await getRole();
  if (role !== "admin") return <AdminLogin role={role} />;

  const [tables, list] = await Promise.all([
    getStore().listTables(),
    headers(),
  ]);
  const protocol = list.get("x-forwarded-proto")?.split(",")[0] ?? "https";
  const site = resolveSiteUrl(
    process.env.SITE_URL,
    `${protocol}://${list.get("host")}`,
  );
  const cards = await Promise.all(
    tables
      .filter((table) => table.isActive)
      .map(async (table) => ({
        number: table.number,
        svg: await QRCode.toString(`${site.base}/t/${table.token}`, {
          type: "svg",
          errorCorrectionLevel: "M",
          margin: 4,
        }),
      })),
  );
  const pages = Array.from(
    { length: Math.ceil(cards.length / CARDS_PER_PAGE) },
    (_, i) => cards.slice(i * CARDS_PER_PAGE, (i + 1) * CARDS_PER_PAGE),
  );

  return (
    <main
      lang="tr"
      className="mx-auto max-w-[210mm] px-5 py-6 print:max-w-none print:p-0"
    >
      <div className="print:hidden">
        <h1 className="font-serif text-4xl font-medium text-harbor italic">
          Masa QR kodları
        </h1>
        <p className="mt-2">
          {cards.length} masa, A4 kâğıtta {pages.length} sayfa. QR’lar şu
          adrese gider:{" "}
          <strong className="break-all">{site.base}</strong>
        </p>
        {site.warning ? (
          <p
            role="alert"
            className="mt-4 rounded-2xl bg-danger px-4 py-3 font-semibold text-white"
          >
            Bu QR’ları henüz basma. {site.warning}
          </p>
        ) : null}
        <div className="mt-5 mb-8 flex flex-wrap items-center gap-4">
          <PrintButton />
          <Link
            href="/admin?sekme=masalar"
            className="inline-flex min-h-11 items-center text-harbor underline underline-offset-4"
          >
            Masalara dön
          </Link>
        </div>
      </div>

      {pages.map((page, index) => (
        <ul
          key={index}
          className="grid sm:grid-cols-2 print:grid-cols-2 print:not-last:break-after-page"
        >
          {page.map((card) => (
            <li
              key={card.number}
              className="flex h-[92mm] break-inside-avoid flex-col items-center justify-between border border-dashed border-line bg-white px-4 py-[4mm] text-center text-ink"
            >
              <div className="flex w-full items-center justify-between px-2">
                <Wordmark className="text-3xl" />
                <h2 className="font-serif text-4xl font-semibold">
                  Masa {card.number}
                </h2>
              </div>
              <div
                role="img"
                aria-label={`Masa ${card.number} QR kodu`}
                className="size-[54mm] [&>svg]:size-full"
                // Kaynak kullanıcı girdisi değil, yukarıda üretilen SVG.
                dangerouslySetInnerHTML={{ __html: card.svg }}
              />
              <div className="text-[3.1mm] leading-snug">
                <p className="font-semibold">Menü ve sipariş için okutun</p>
                <p lang="en">Scan to order</p>
                <p lang="ru">Сканируйте, чтобы заказать</p>
              </div>
            </li>
          ))}
        </ul>
      ))}
    </main>
  );
}
