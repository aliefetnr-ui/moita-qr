import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LangSwitch } from "@/components/lang-switch";
import { CartProvider } from "@/components/menu/cart-provider";
import { CartSheet } from "@/components/menu/cart-sheet";
import { CategoryTabs } from "@/components/menu/category-tabs";
import { ProductRow } from "@/components/menu/product-row";
import { RecentOrders } from "@/components/menu/recent-orders";
import { Wordmark } from "@/components/wordmark";
import { fill, getDictionary, localize } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { getStore } from "@/lib/store";
import { isTableToken } from "@/lib/validation";

// Masa adresi gizli bir anahtar gibidir; arama motorlarına girmesin.
export const metadata: Metadata = { robots: { index: false, follow: false } };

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
      <div className="mx-auto max-w-2xl px-5 pb-[calc(7rem+env(safe-area-inset-bottom))]">
        <header className="pt-[calc(1.25rem+env(safe-area-inset-top))] pb-4">
          <div className="flex items-start justify-between gap-4">
            <h1>
              <Wordmark className="text-5xl" />
            </h1>
            <div className="-mt-1.5 -mr-2 flex flex-col items-end">
              <LangSwitch lang={lang} label={dict.language} />
              <p className="mr-3 font-serif text-2xl leading-tight font-semibold">
                {fill(dict.table, { n: table.number })}
              </p>
            </div>
          </div>
          <RecentOrders />
        </header>

        <CategoryTabs
          label={dict.categories}
          tabs={groups.map(({ slug, name }) => ({ slug, name }))}
        />

        <main id="menu_content" tabIndex={-1} className="outline-none">
          {groups.map((group) => (
            <section
              key={group.slug}
              id={group.slug}
              aria-labelledby={`${group.slug}_title`}
              className="pt-8"
            >
              <h2
                id={`${group.slug}_title`}
                className="font-serif text-4xl font-medium text-balance text-harbor italic"
              >
                {group.name}
              </h2>
              <ul className="mt-2 divide-y divide-line">
                {group.products.map((product) => (
                  <ProductRow
                    key={product.id}
                    product={product}
                    rating={ratingByProduct.get(product.id)}
                    lang={lang}
                    dict={dict}
                  />
                ))}
              </ul>
            </section>
          ))}
        </main>
      </div>
      <CartSheet />
    </CartProvider>
  );
}
