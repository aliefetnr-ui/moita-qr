import {
  fill,
  formatAverage,
  formatPrice,
  localize,
  type Dictionary,
} from "@/lib/i18n";
import type { Lang, Product, ProductRatingSummary } from "@/lib/types";
import { ProductPhoto } from "@/components/product-photo";
import { QtyControl } from "./qty-control";

const MIN_RATINGS_TO_SHOW = 3;

export function ProductRow({
  product,
  isSweet,
  rating,
  lang,
  dict,
}: {
  product: Product;
  isSweet: boolean;
  rating: ProductRatingSummary | undefined;
  lang: Lang;
  dict: Dictionary;
}) {
  const name = localize(product.name, lang);
  const desc = localize(product.desc, lang);
  const isAvailable = product.isAvailable;

  return (
    <li className="flex gap-3 py-4 min-[360px]:gap-3.5">
      <ProductPhoto
        path={product.imagePath}
        isSweet={isSweet}
        className={`size-22 rounded-2xl min-[360px]:size-25 ${isAvailable ? "" : "opacity-60 grayscale"}`}
      />
      <div className="min-w-0 flex-1 self-center">
        <div className={isAvailable ? "" : "text-ink/65 line-through"}>
          <h3 className="font-serif text-[1.4375rem] leading-tight font-semibold break-words">
            {name}
          </h3>
          {desc ? (
            <p className="mt-0.5 text-[0.9375rem] leading-snug text-pretty break-words text-ink/75">
              {desc}
            </p>
          ) : null}
        </div>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-3">
          <p
            className={`font-semibold tabular-nums ${isAvailable ? "" : "text-ink/65 line-through"}`}
          >
            {formatPrice(product.priceKurus, lang)}
          </p>
          {isAvailable ? null : (
            <p className="text-[0.9375rem] font-semibold">{dict.soldOut}</p>
          )}
          {rating && rating.count >= MIN_RATINGS_TO_SHOW ? (
            <RatingLine rating={rating} lang={lang} dict={dict} />
          ) : null}
        </div>
      </div>
      {isAvailable ? <QtyControl id={product.id} name={name} /> : null}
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
    <p className="text-[0.9375rem] tabular-nums">
      <span aria-hidden="true">
        <span className="text-cinema">★</span> {average} ({rating.count})
      </span>
      <span className="sr-only">
        {fill(dict.ratingLabel, { average, n: rating.count })}
      </span>
    </p>
  );
}
