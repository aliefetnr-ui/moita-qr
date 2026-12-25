import Link from "next/link";
import { formatAverage, formatDateTime } from "@/lib/i18n";
import type {
  CafeRatingSummary,
  Product,
  ProductRatingSummary,
  Rating,
} from "@/lib/types";

export function RatingsTab({
  cafe,
  summaries,
  ratings,
  products,
  isDescending,
}: {
  cafe: CafeRatingSummary;
  summaries: ProductRatingSummary[];
  ratings: Rating[];
  products: Product[];
  isDescending: boolean;
}) {
  if (cafe.average === null) {
    return (
      <p className="text-lg">
        Henüz değerlendirme yok. Müşteriler siparişleri hazır olunca puan
        verebilir.
      </p>
    );
  }

  const nameById = new Map(products.map((p) => [p.id, p.name.tr]));
  const sorted = summaries.toSorted(
    (a, b) => (a.average - b.average) * (isDescending ? -1 : 1),
  );

  return (
    <>
      <p className="font-serif text-5xl font-semibold">
        <span aria-hidden="true" className="text-cinema">
          ★
        </span>{" "}
        {formatAverage(cafe.average, "tr")}
      </p>
      <p className="mt-1 text-muted">
        Kafe ortalaması, {cafe.count} değerlendirme
      </p>

      <section aria-labelledby="product-averages" className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-x-4 border-b-2 border-ink">
          <h2
            id="product-averages"
            className="font-serif text-3xl font-medium text-harbor italic"
          >
            Ürün ortalamaları
          </h2>
          <Link
            href={`/admin?sekme=degerlendirmeler&sira=${isDescending ? "artan" : "azalan"}`}
            scroll={false}
            className="inline-flex min-h-11 items-center text-harbor underline underline-offset-4"
          >
            {isDescending
              ? "En düşük puan üstte olsun"
              : "En yüksek puan üstte olsun"}
          </Link>
        </div>
        {sorted.length > 0 ? (
          <ul className="divide-y divide-line">
            {sorted.map((summary) => (
              <li
                key={summary.productId}
                className="flex items-baseline justify-between gap-4 py-2.5"
              >
                <span className="min-w-0 break-words">
                  {nameById.get(summary.productId)}
                </span>
                <span className="shrink-0 tabular-nums">
                  <strong>{formatAverage(summary.average, "tr")}</strong>{" "}
                  <span className="text-muted">({summary.count})</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-3 text-muted">Henüz ürün puanı yok.</p>
        )}
      </section>

      <section aria-labelledby="latest-ratings" className="mt-10">
        <h2
          id="latest-ratings"
          className="border-b-2 border-ink pb-1 font-serif text-3xl font-medium text-harbor italic"
        >
          Son değerlendirmeler
        </h2>
        <ul className="divide-y divide-line">
          {ratings.map((rating) => (
            <li key={rating.id} className="py-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <Stars score={rating.cafeScore} />
                <p className="text-muted tabular-nums">
                  Masa {rating.tableNumber}, #{rating.orderNo},{" "}
                  <time dateTime={rating.createdAt}>
                    {formatDateTime(rating.createdAt)}
                  </time>
                </p>
              </div>
              {rating.comment ? (
                <p className="mt-1.5 max-w-prose text-lg break-words whitespace-pre-line">
                  {rating.comment}
                </p>
              ) : null}
              {rating.products.length > 0 ? (
                <p className="mt-1.5 text-muted">
                  {rating.products
                    .map((p) => `${nameById.get(p.productId)} ${p.score}/5`)
                    .join(", ")}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Stars({ score }: { score: number }) {
  return (
    <p role="img" aria-label={`5 üzerinden ${score}`} className="text-xl">
      <span className="text-cinema">{"★".repeat(score)}</span>
      <span className="text-line">{"★".repeat(5 - score)}</span>
    </p>
  );
}
