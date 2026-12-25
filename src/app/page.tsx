import Link from "next/link";
import { connection } from "next/server";
import { Wordmark } from "@/components/wordmark";
import { getDataMode } from "@/lib/env";
import { getStore } from "@/lib/store";

export default async function HomePage() {
  // Demo modu derleme anında değil, istek anındaki ortam değişkenlerine göre seçilsin.
  await connection();
  const isDemo = getDataMode() === "demo";

  return (
    <main
      lang="tr"
      className="mx-auto max-w-2xl px-5 pt-14 pb-[calc(3rem+env(safe-area-inset-bottom))]"
    >
      <h1>
        <Wordmark className="text-7xl" />
      </h1>
      <p className="mt-8 max-w-md text-lg leading-relaxed">
        Menüyü görmek ve sipariş vermek için masandaki QR kodu okut.
      </p>
      <p className="mt-2 text-muted">Liman Mahallesi, Konyaaltı, Antalya</p>

      {isDemo ? <DemoTables /> : null}

      <nav
        aria-label="Personel"
        className="mt-12 flex flex-wrap gap-x-6 border-t border-line pt-4"
      >
        <StaffLink href="/barista">Barista girişi</StaffLink>
        <StaffLink href="/admin">Yönetici girişi</StaffLink>
      </nav>
    </main>
  );
}

function StaffLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="inline-flex min-h-11 items-center text-harbor underline underline-offset-4"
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
        className="font-serif text-3xl font-medium text-harbor italic"
      >
        Demo masaları
      </h2>
      <p className="mt-2 max-w-md text-muted">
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
                className="flex min-h-11 items-center justify-center rounded-full border border-line tabular-nums hover:border-harbor hover:bg-mist"
              >
                {table.number}
              </Link>
            </li>
          ))}
      </ul>
    </section>
  );
}
