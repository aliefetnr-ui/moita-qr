import type { Viewport } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Wordmark } from "@/components/wordmark";
import { getDataMode } from "@/lib/env";
import { getStore } from "@/lib/store";

export const viewport: Viewport = {
  themeColor: "#006b5e",
  viewportFit: "cover",
};

// Kesin adres belli olunca kafenin kendi harita bağlantısıyla değişecek.
const MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Liman Mahallesi, Konyaaltı, Antalya")}`;

export default async function HomePage() {
  // Demo modu derleme anında değil, istek anındaki ortam değişkenlerine göre seçilsin.
  await connection();
  const isDemo = getDataMode() === "demo";

  return (
    <main
      lang="tr"
      className="min-h-dvh bg-harbor text-white [&_:focus-visible]:outline-white"
    >
      <div className="mx-auto max-w-5xl px-5 pt-[calc(2.25rem+env(safe-area-inset-top))] pb-[calc(2rem+env(safe-area-inset-bottom))]">
        <div className="md:grid md:min-h-[70dvh] md:grid-cols-2 md:items-center md:gap-12">
          <h1 className="md:self-end">
            <Wordmark className="text-8xl lg:text-9xl" />
          </h1>
          <img
            src="/ornek/mekan.jpg"
            alt=""
            width={1024}
            height={683}
            fetchPriority="high"
            className="mt-6 h-[42dvh] max-h-96 min-h-56 w-full rounded-panel object-cover md:row-span-2 md:mt-0 md:h-full md:max-h-[34rem]"
          />
          <div className="mt-6 md:mt-0 md:self-start">
            <p className="max-w-md text-lg leading-relaxed">
              Masandaki QR kodu okut, menüyü gör, siparişini masandan ver.
            </p>
            <p className="mt-1.5 text-mist">
              Liman Mahallesi, Konyaaltı, Antalya
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <a
                href={MAP_URL}
                className="tone-4 inline-flex min-h-12 items-center rounded-full bg-(--tint) px-6 font-semibold text-(--tone) hover:bg-white"
              >
                Yol tarifi al
              </a>
              <a
                href="https://www.instagram.com/moita.coffee/"
                className="tone-2 inline-flex min-h-12 items-center rounded-full bg-(--tint) px-6 font-semibold text-(--tone) hover:bg-white"
              >
                Instagram
              </a>
            </div>
          </div>
        </div>

        {isDemo ? <DemoTables /> : null}

        <nav
          aria-label="Personel"
          className="mt-8 flex flex-wrap gap-x-6 text-[0.9375rem]"
        >
          <StaffLink href="/barista">Barista girişi</StaffLink>
          <StaffLink href="/admin">Yönetici girişi</StaffLink>
        </nav>
      </div>
    </main>
  );
}

function StaffLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="inline-flex min-h-11 items-center text-mist underline underline-offset-4"
    >
      {children}
    </Link>
  );
}

async function DemoTables() {
  const tables = await getStore().listTables();

  return (
    <section aria-labelledby="demo-tables" className="mt-12">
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
