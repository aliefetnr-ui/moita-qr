import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Wordmark } from "@/components/wordmark";
import { fill, formatPrice, getDictionary } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { getStore } from "@/lib/store";
import { isOrderId, isTableToken } from "@/lib/validation";

export const metadata: Metadata = { robots: { index: false, follow: false } };

// Geçici onay ekranı. 3. adımda yerini sipariş bileti alacak.
export default async function OrderPage({
  params,
}: PageProps<"/t/[token]/o/[orderId]">) {
  const { token, orderId } = await params;
  if (!isTableToken(token) || !isOrderId(orderId)) notFound();

  const [order, lang] = await Promise.all([
    getStore().getOrderForTable(token, orderId),
    getLang(),
  ]);
  if (!order) notFound();
  const dict = getDictionary(lang);

  return (
    <main className="mx-auto max-w-md px-5 py-14">
      <Wordmark className="text-5xl" />
      <h1 className="mt-8 font-serif text-4xl font-semibold">
        {dict.orderReceived} · #{order.orderNo}
      </h1>
      <p className="mt-3 text-lg">
        {fill(dict.table, { n: order.tableNumber })}
      </p>
      <p className="mt-6 flex items-baseline justify-between border-t border-line pt-4 text-lg font-semibold">
        <span>{dict.total}</span>
        <span className="tabular-nums">
          {formatPrice(order.totalKurus, lang)}
        </span>
      </p>
      <p className="mt-2 text-muted">{dict.payment}</p>
      <Link
        href={`/t/${token}`}
        className="mt-8 inline-flex min-h-12 items-center rounded-full bg-harbor px-6 font-semibold text-white hover:bg-harbor/90"
      >
        {dict.backToMenu}
      </Link>
    </main>
  );
}
