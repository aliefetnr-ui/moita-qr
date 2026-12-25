import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackToMenu } from "@/components/back-to-menu";
import { OrderLive } from "@/components/order/order-live";
import { Ticket } from "@/components/order/ticket";
import { getDataMode } from "@/lib/env";
import { getDictionary, localize } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { getStore } from "@/lib/store";
import { isOrderId, isTableToken } from "@/lib/validation";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function OrderPage({
  params,
}: PageProps<"/t/[token]/o/[orderId]">) {
  const { token, orderId } = await params;
  if (!isTableToken(token) || !isOrderId(orderId)) notFound();

  const store = getStore();
  const [order, menu, rating, lang] = await Promise.all([
    store.getOrderForTable(token, orderId),
    store.getMenu(),
    store.getRatingForOrder(orderId),
    getLang(),
  ]);
  if (!order) notFound();

  const dict = getDictionary(lang);
  const orderedIds = new Set(order.items.map((item) => item.productId));
  const rateable = menu.products
    .filter((product) => orderedIds.has(product.id))
    .map(({ id, name }) => ({ id, name: localize(name, lang) }));

  return (
    <main className="mx-auto max-w-md px-5 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(3rem+env(safe-area-inset-bottom))]">
      <Ticket order={order} products={menu.products} lang={lang} dict={dict} />
      <OrderLive
        key={order.id}
        token={token}
        orderId={order.id}
        initialStatus={order.status}
        initiallyRated={rating !== null}
        products={rateable}
        lang={lang}
        dict={dict}
        isDemo={getDataMode() === "demo"}
      />
      <BackToMenu label={dict.backToMenu} />
    </main>
  );
}
