import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LangSwitch } from "@/components/lang-switch";
import { CartProvider } from "@/components/menu/cart-provider";
import { CartSheet } from "@/components/menu/cart-sheet";
import { CategoryTabs } from "@/components/menu/category-tabs";
import { ProductRow } from "@/components/menu/product-row";
import { RecentOrders } from "@/components/menu/recent-orders";
import { TicketStub } from "@/components/ticket-stub";
import { Wordmark } from "@/components/wordmark";
import { fill, getDictionary, localize } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { getStore } from "@/lib/store";
import { isTableToken } from "@/lib/validation";

// Masa adresi gizli bir anahtar gibidir; arama motorlarına girmesin.
export const metadata: Metadata = { robots: { index: false, follow: false } };

/** globals.css içindeki .tone-0 … .tone-4 */
const TONES = 5;

export default async function MenuPage({ params }: PageProps<"/t/[token]">) {
  const { token } = await params;
  if (!isTableToken(token)) notFound();

  const store = getStore();
  const [table, menu, ratings, lang] = await Promise.all([
    store.getTableByToken(token),
    store.getMenu(),
    store.getProductRatingSummary(),
    getLang(),
  ]);
  if (!table) notFound();

  const dict = getDictionary(lang);
  const ratingByProduct = new Map(ratings.map((r) => [r.productId, r]));
  const groups = menu.categories
    .map((category) => ({
      slug: category.slug,
      name: localize(category.name, lang),
      products: menu.products.filter((p) => p.categoryId === category.id),
    }))
    .filter((group) => group.products.length > 0);
  const cartProducts = groups.flatMap((group) =>
    group.products.map(({ id, name, priceKurus, isAvailable }) => ({
      id,
      name: localize(name, lang),
      priceKurus,
      isAvailable,
    })),
  );

  return (
    <CartProvider
      key={token}
      token={token}
      lang={lang}
      dict={dict}
      products={cartProducts}
    >
      <div>
        <header className="mx-auto max-w-2xl px-5 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-3">
          <TicketStub
            wordmark={
              <h1>
                <Wordmark className="text-3xl" />
              </h1>
            }
            table={fill(dict.table, { n: table.number })}
            action={<LangSwitch lang={lang} label={dict.language} />}
          >
            <RecentOrders />
          </TicketStub>
          <div className="mx-7 border-t-2 border-dashed border-harbor/40" />
        </header>

        <CategoryTabs
          label={dict.categories}
          tabs={groups.map(({ slug, name }) => ({ slug, name }))}
        />

        <main id="menu_content" tabIndex={-1} className="outline-none">
          {groups.map((group, index) => (
            <section
              key={group.slug}
              id={group.slug}
              aria-labelledby={`${group.slug}_title`}
              className={`tone-${index % TONES} bg-(--tint) pt-9 pb-4 last:pb-[calc(7rem+env(safe-area-inset-bottom))]`}
            >
              <div className="mx-auto max-w-2xl px-5">
              <h2
                id={`${group.slug}_title`}
                className="font-serif text-5xl leading-none font-medium text-balance text-(--tone) italic"
              >
                {group.name}
              </h2>
              <ul className="mt-3 divide-y divide-ink/10">
                {group.products.map((product) => (
                  <ProductRow
                    key={product.id}
                    product={product}
                    isSweet={group.slug.startsWith("tatli")}
                    rating={ratingByProduct.get(product.id)}
                    lang={lang}
                    dict={dict}
                  />
                ))}
              </ul>
              </div>
            </section>
          ))}
        </main>
      </div>
      <CartSheet />
    </CartProvider>
  );
}
