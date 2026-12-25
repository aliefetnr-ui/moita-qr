import Link from "next/link";
import { ProductPhoto } from "@/components/product-photo";
import { formatAverage, formatDateTime } from "@/lib/i18n";
import type {
  CafeRatingSummary,
  Menu,
  ProductRatingSummary,
  Rating,
} from "@/lib/types";
import { CONTAINER, SECTION_TITLE } from "./ui";

export function RatingsTab({
  cafe,
  summaries,
  ratings,
  menu,
  isDescending,
}: {
  cafe: CafeRatingSummary;
  summaries: ProductRatingSummary[];
  ratings: Rating[];
  menu: Menu;
  isDescending: boolean;
}) {
  if (cafe.average === null) {
    return (
      <p className={`${CONTAINER} py-8 text-lg`}>
        Henüz değerlendirme yok. Müşteriler siparişleri hazır olunca puan
        verebilir.
      </p>
    );
  }

  const productById = new Map(menu.products.map((p) => [p.id, p]));
  const sweetCategories = new Set(
    menu.categories.filter((c) => c.slug.startsWith("tatli")).map((c) => c.id),
  );
  const sorted = summaries.toSorted(
    (a, b) => (a.average - b.average) * (isDescending ? -1 : 1),
  );

  return (
    <div
      className={`${CONTAINER} pt-6 pb-[calc(3rem+env(safe-area-inset-bottom))]`}
    >
      <div className="grid gap-7 rounded-panel bg-harbor p-6 text-white sm:grid-cols-2 sm:items-center sm:p-8">
        <div>
          <p className="font-serif text-8xl leading-none font-semibold">
            <span aria-hidden="true" className="text-[0.7em] text-cinema">
              ★
            </span>{" "}
            {formatAverage(cafe.average, "tr")}
          </p>
          <p className="mt-2 text-mist">
            Kafe ortalaması, {cafe.count} değerlendirme
          </p>
        </div>
        <Distribution ratings={ratings} total={cafe.count} />
      </div>

      <div className="mt-9 grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="product-averages">
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <h2 id="product-averages" className={SECTION_TITLE}>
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
            <ul className="mt-2 divide-y divide-line">
              {sorted.map((summary) => {
                const product = productById.get(summary.productId);
                return (
                  <li
                    key={summary.productId}
                    className="flex items-center gap-3.5 py-2.5"
                  >
                    <ProductPhoto
                      path={product?.imagePath ?? null}
                      isSweet={sweetCategories.has(product?.categoryId ?? 0)}
                      className="size-12 rounded-xl"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-baseline justify-between gap-4">
                        <span className="min-w-0 break-words">
                          {product?.name.tr}
                        </span>
                        <span className="shrink-0 tabular-nums">
                          <strong>{formatAverage(summary.average, "tr")}</strong>{" "}
                          <span className="text-muted">({summary.count})</span>
                        </span>
                      </p>
                      <Bar
                        ratio={summary.average / 5}
                        className="mt-1.5 bg-line *:bg-harbor"
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-3 text-muted">Henüz ürün puanı yok.</p>
          )}
        </section>

        <section aria-labelledby="latest-ratings">
          <h2 id="latest-ratings" className={SECTION_TITLE}>
            Son değerlendirmeler
          </h2>
          <ul className="mt-3 space-y-2.5">
            {ratings.map((rating) => (
              <li key={rating.id} className="rounded-3xl bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-x-4">
                  <Stars score={rating.cafeScore} />
                  <p className="text-[0.9375rem] text-muted tabular-nums">
                    Masa {rating.tableNumber}, #{rating.orderNo},{" "}
                    <time dateTime={rating.createdAt}>
                      {formatDateTime(rating.createdAt)}
                    </time>
                  </p>
                </div>
                {rating.comment ? (
                  <p className="mt-1.5 text-lg leading-snug break-words whitespace-pre-line">
                    {rating.comment}
                  </p>
                ) : null}
                {rating.products.length > 0 ? (
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {rating.products.map(({ productId, score }) => (
                      <li
                        key={productId}
                        className="rounded-full bg-mist px-3 py-1 text-sm text-harbor"
                      >
                        {`${productById.get(productId)?.name.tr} ${score}/5`}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

/** Kafe puanlarının dağılımı; eldeki son değerlendirmelerden hesaplanır. */
function Distribution({
  ratings,
  total,
}: {
  ratings: Rating[];
  total: number;
}) {
  return (
    <div>
      <ul className="space-y-1.5">
        {[5, 4, 3, 2, 1].map((score) => {
          const count = ratings.filter((r) => r.cafeScore === score).length;
          return (
            <li key={score} className="flex items-center gap-3 tabular-nums">
              <span className="w-16 shrink-0">{score} yıldız</span>
              <Bar
                ratio={count / ratings.length}
                className="flex-1 bg-white/20 *:bg-cinema"
              />
              <span className="w-14 shrink-0 text-right">{count} kişi</span>
            </li>
          );
        })}
      </ul>
      {total > ratings.length ? (
        <p className="mt-2 text-sm text-mist">
          Son {ratings.length} değerlendirmenin dağılımı
        </p>
      ) : null}
    </div>
  );
}

/** Değeri yanında yazdığı için ekran okuyucuya ayrıca okunmaz. */
function Bar({ ratio, className }: { ratio: number; className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block h-2 overflow-hidden rounded-full ${className}`}
    >
      <span
        className="block h-full rounded-full"
        style={{ width: `${ratio * 100}%` }}
      />
    </span>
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
