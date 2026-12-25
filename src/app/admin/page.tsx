import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "@/app/staff-actions";
import { AdminLogin } from "@/components/admin/admin-login";
import { MenuTab } from "@/components/admin/menu-tab";
import { RatingsTab } from "@/components/admin/ratings-tab";
import { TablesTab } from "@/components/admin/tables-tab";
import { CONTAINER } from "@/components/admin/ui";
import { Wordmark } from "@/components/wordmark";
import { getRole } from "@/lib/auth/current";
import { getStore } from "@/lib/store";

export const metadata: Metadata = {
  title: "Yönetim",
  robots: { index: false, follow: false },
};

const TABS = [
  { slug: "menu", title: "Menü" },
  { slug: "masalar", title: "Masalar" },
  { slug: "degerlendirmeler", title: "Değerlendirmeler" },
] as const;

const LATEST_RATINGS = 100;

export default async function AdminPage({
  searchParams,
}: PageProps<"/admin">) {
  const role = await getRole();
  if (role !== "admin") return <AdminLogin role={role} />;

  const { sekme, sira } = await searchParams;
  const active = TABS.find((tab) => tab.slug === sekme) ?? TABS[0];

  return (
    <div lang="tr" className="min-h-dvh">
      <header className="bg-harbor text-white [&_:focus-visible]:outline-white">
        <div className={`${CONTAINER} pt-[calc(1.25rem+env(safe-area-inset-top))] pb-4`}>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <div className="flex items-end gap-4">
              <Wordmark className="text-5xl" />
              <h1 className="text-mist">Yönetim</h1>
            </div>
            <div className="-mx-3 flex items-center">
              <Link
                href="/barista"
                prefetch={false}
                className="inline-flex min-h-11 items-center px-3 underline underline-offset-4 hover:text-mist"
              >
                Barista panosu
              </Link>
              <form action={logout}>
                <button
                  type="submit"
                  className="min-h-11 rounded-full px-3 text-mist hover:text-white"
                >
                  Çıkış
                </button>
              </form>
            </div>
          </div>
          <nav aria-label="Yönetim bölümleri" className="mt-5">
            <ul className="-mx-2 flex flex-wrap gap-1">
              {TABS.map((tab) => (
                <li key={tab.slug}>
                  <Link
                    href={`/admin?sekme=${tab.slug}`}
                    aria-current={tab === active ? "page" : undefined}
                    className="flex min-h-11 items-center rounded-full px-3.5 text-mist hover:bg-white/15 hover:text-white aria-[current]:bg-white aria-[current]:font-semibold aria-[current]:text-harbor"
                  >
                    {tab.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main>
        {active.slug === "menu" ? <MenuSection /> : null}
        {active.slug === "masalar" ? <TablesSection /> : null}
        {active.slug === "degerlendirmeler" ? (
          <RatingsSection isDescending={sira === "azalan"} />
        ) : null}
      </main>
    </div>
  );
}

async function MenuSection() {
  return <MenuTab {...await getStore().getMenu()} />;
}

async function TablesSection() {
  const store = getStore();
  const [tables, orders] = await Promise.all([
    store.listTables(),
    store.listActiveOrders(),
  ]);
  const openOrders = new Map<number, number>();
  for (const { tableId } of orders) {
    openOrders.set(tableId, (openOrders.get(tableId) ?? 0) + 1);
  }
  return (
    <TablesTab
      tables={tables.map((table) => ({
        ...table,
        openOrders: openOrders.get(table.id) ?? 0,
      }))}
    />
  );
}

async function RatingsSection({ isDescending }: { isDescending: boolean }) {
  const store = getStore();
  const [cafe, summaries, ratings, menu] = await Promise.all([
    store.getCafeRatingSummary(),
    store.getProductRatingSummary(),
    store.listRatings(LATEST_RATINGS),
    store.getMenu(),
  ]);
  return (
    <RatingsTab
      cafe={cafe}
      summaries={summaries}
      ratings={ratings}
      menu={menu}
      isDescending={isDescending}
    />
  );
}
