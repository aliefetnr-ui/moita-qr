import type { Viewport } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { LangSwitch } from "@/components/lang-switch";
import { Wordmark } from "@/components/wordmark";
import { getDataMode } from "@/lib/env";
import { getDictionary } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { getStore } from "@/lib/store";
import type { Lang } from "@/lib/types";

export const viewport: Viewport = {
  themeColor: "#006b5e",
  viewportFit: "cover",
};

const MAP_URL = "https://maps.app.goo.gl/KAJeVXHwQ9nvR4Sw5";

const TEXT: Record<
  Lang,
  { welcome: string; address: string; directions: string }
> = {
  tr: {
    welcome: "Masandaki QR kodu okut, menüyü gör, siparişini masandan ver.",
    address: "Liman Mahallesi, Konyaaltı, Antalya",
    directions: "Yol tarifi al",
  },
  en: {
    welcome:
      "Scan the QR code on your table to see the menu and order from your seat.",
    address: "Liman Mahallesi, Konyaaltı, Antalya",
    directions: "Get directions",
  },
  ru: {
    welcome:
      "Отсканируйте QR-код на своём столе: откроется меню, и заказ можно сделать прямо с телефона.",
    address: "Район Лиман, Коньяалты, Анталья",
    directions: "Как добраться",
  },
};

export default async function HomePage() {
  // Demo modu derleme anında değil, istek anındaki ortam değişkenlerine göre seçilsin.
  await connection();
  const isDemo = getDataMode() === "demo";
  const lang = await getLang();
  const text = TEXT[lang];

  return (
    <main className="flex min-h-dvh flex-col bg-harbor text-white [&_:focus-visible]:outline-white">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-5 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div className="flex justify-end">
          <LangSwitch lang={lang} label={getDictionary(lang).language} />
        </div>

        <div className="mt-[5dvh] text-ink [&_:focus-visible]:outline-harbor">
          <div className="ticket-top rounded-t-panel bg-paper px-7 pt-10 pb-11">
            <Cup />
            <h1 className="mt-4">
              <Wordmark className="text-8xl sm:text-9xl" />
            </h1>
          </div>
          <div className="ticket-bottom rounded-b-panel bg-paper px-7 pb-8">
            <div className="border-t-2 border-dashed border-muted pt-7">
              <p className="text-lg leading-relaxed">{text.welcome}</p>
              <p className="mt-1.5 text-muted">{text.address}</p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <a
                  href={MAP_URL}
                  className="inline-flex min-h-12 items-center rounded-full bg-harbor px-6 font-semibold text-white hover:bg-ink"
                >
                  {text.directions}
                </a>
                <a
                  href="https://www.instagram.com/moita.coffee/"
                  className="inline-flex min-h-12 items-center rounded-full border border-harbor px-6 font-semibold text-harbor hover:bg-mist"
                >
                  Instagram
                </a>
              </div>
            </div>
          </div>
        </div>

        {isDemo ? <DemoTables /> : null}

        {/* Personel ekranları Türkçedir; bağlantılar da her dilde Türkçe kalır. */}
        <div lang="tr" className="mt-auto flex justify-center gap-4 pt-10">
          <StaffLink href="/barista">Barista girişi</StaffLink>
          <StaffLink href="/admin">Yönetici girişi</StaffLink>
        </div>
      </div>
    </main>
  );
}

function StaffLink({
  href,
  children,
}: {
  href: "/barista" | "/admin";
  children: string;
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="inline-flex min-h-11 items-center px-3 text-sm text-mist hover:underline"
    >
      {children}
    </Link>
  );
}

/** Logo dosyası gelene kadar, logodaki fincanın yerine. */
function Cup() {
  return (
    <svg
      viewBox="4 0 52 58"
      aria-hidden="true"
      className="w-18 fill-none stroke-harbor stroke-[1.8]"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 22h30v12a13 13 0 0 1-13 13h-4a13 13 0 0 1-13-13zM42 26h5a6 6 0 0 1 0 12h-5.6M8 53h40M20 14c-4-4 4-6 0-10M29 14c-4-4 4-6 0-10" />
    </svg>
  );
}

async function DemoTables() {
  const tables = await getStore().listTables();

  return (
    <section lang="tr" aria-labelledby="demo-tables" className="mt-12">
      <h2
        id="demo-tables"
        className="font-serif text-3xl font-medium italic"
      >
        Demo masaları
      </h2>
      <p className="mt-2 max-w-md text-mist">
        Uygulama demo modunda. QR okutmuş gibi denemek için bir masa seç.
        Sunucu yeniden başlayınca siparişler silinir.
      </p>
      <ul className="mt-5 grid grid-cols-5 gap-2 sm:grid-cols-8">
        {tables
          .filter((table) => table.isActive)
          .map((table) => (
            <li key={table.id}>
              <Link
                href={`/t/${table.token}`}
                prefetch={false}
                aria-label={`Masa ${table.number}`}
                className="flex min-h-11 items-center justify-center rounded-full border border-white/40 tabular-nums hover:bg-white/15"
              >
                {table.number}
              </Link>
            </li>
          ))}
      </ul>
    </section>
  );
}
