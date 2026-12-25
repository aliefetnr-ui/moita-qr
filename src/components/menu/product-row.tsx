import {
  fill,
  formatAverage,
  formatPrice,
  localize,
  type Dictionary,
} from "@/lib/i18n";
import type { Lang, Product, ProductRatingSummary } from "@/lib/types";
import { QtyControl } from "./qty-control";

const MIN_RATINGS_TO_SHOW = 3;

export function ProductRow({
  product,
  rating,
  lang,
  dict,
}: {
  product: Product;
  rating: ProductRatingSummary | undefined;
  lang: Lang;
  dict: Dictionary;
}) {
  const name = localize(product.name, lang);
  const desc = localize(product.desc, lang);
  const isAvailable = product.isAvailable;

  return (
    <li className="py-3.5">
      <div
        className={`flex items-baseline justify-between gap-4 ${isAvailable ? "" : "text-muted line-through"}`}
      >
        <h3 className="min-w-0 font-serif text-[1.375rem] leading-tight font-semibold break-words">
          {name}
        </h3>
        <p className="shrink-0 font-medium tabular-nums">
          {formatPrice(product.priceKurus, lang)}
        </p>
      </div>
      <div className="mt-0.5 flex min-h-11 items-start justify-between gap-4">
        <div className="min-w-0 text-[0.9375rem] leading-snug text-muted">
          {desc ? <p className="text-pretty break-words">{desc}</p> : null}
          {rating && rating.count >= MIN_RATINGS_TO_SHOW ? (
            <RatingLine rating={rating} lang={lang} dict={dict} />
          ) : null}
        </div>
        {isAvailable ? (
          <QtyControl id={product.id} name={name} />
        ) : (
          <p className="shrink-0 text-[0.9375rem] font-medium">
            {dict.soldOut}
          </p>
        )}
      </div>
    </li>
  );
}

function RatingLine({
  rating,
  lang,
  dict,
}: {
  rating: ProductRatingSummary;
  lang: Lang;
  dict: Dictionary;
}) {
  const average = formatAverage(rating.average, lang);
  return (
    <p className="mt-0.5 tabular-nums">
      <span aria-hidden="true">
        <span className="text-cinema">★</span> {average} ({rating.count})
      </span>
      <span className="sr-only">
        {fill(dict.ratingLabel, { average, n: rating.count })}
      </span>
    </p>
  );
}
