import { Wordmark } from "@/components/wordmark";
import {
  fill,
  formatPrice,
  formatTime,
  localize,
  type Dictionary,
} from "@/lib/i18n";
import type { Lang, Order, Product } from "@/lib/types";

export function Ticket({
  order,
  products,
  lang,
  dict,
}: {
  order: Order;
  products: Product[];
  lang: Lang;
  dict: Dictionary;
}) {
  const productById = new Map(products.map((p) => [p.id, p]));

  return (
    <article aria-labelledby="order-title">
      <div className="ticket-top rounded-t-panel bg-harbor px-7 pt-6 pb-7 text-paper">
        <Wordmark className="text-3xl" />
        <p className="mt-6 font-serif text-6xl leading-none font-semibold">
          {fill(dict.table, { n: order.tableNumber })}
        </p>
      </div>

      <div className="ticket-bottom rounded-b-panel bg-mist px-7 pb-7">
        <div className="border-t-2 border-dashed border-harbor/40 pt-6">
          <div className="flex items-baseline justify-between gap-4">
            <h1 id="order-title" className="text-lg font-semibold">
              {fill(dict.order, { n: order.orderNo })}
            </h1>
            <time dateTime={order.createdAt} className="tabular-nums">
              {formatTime(order.createdAt, lang)}
            </time>
          </div>

          <ul className="mt-4 space-y-2">
            {order.items.map((item) => {
              const product =
                item.productId === null
                  ? undefined
                  : productById.get(item.productId);
              return (
                <li key={item.id} className="flex items-baseline gap-3">
                  <span className="min-w-5 tabular-nums">{item.qty}</span>
                  <span className="min-w-0 flex-1 font-serif text-xl leading-tight font-semibold break-words">
                    {product ? localize(product.name, lang) : item.nameSnapshot}
                  </span>
                  <span className="tabular-nums">
                    {formatPrice(item.unitPriceKurus * item.qty, lang)}
                  </span>
                </li>
              );
            })}
          </ul>

          {order.note ? (
            <p className="mt-4 break-words whitespace-pre-line">
              <span className="font-semibold">{dict.noteShort}:</span>{" "}
              {order.note}
            </p>
          ) : null}

          <p className="mt-5 flex items-baseline justify-between border-t border-harbor/25 pt-4 text-lg font-semibold">
            <span>{dict.total}</span>
            <span className="tabular-nums">
              {formatPrice(order.totalKurus, lang)}
            </span>
          </p>
          <p className="mt-1 text-sm">{dict.payment}</p>
        </div>
      </div>
    </article>
  );
}
