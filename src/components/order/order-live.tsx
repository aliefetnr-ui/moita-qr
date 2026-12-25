"use client";

import { useState } from "react";
import type { Dictionary } from "@/lib/i18n";
import type { Lang, OrderStatus } from "@/lib/types";
import { RatingForm, type RateableProduct } from "./rating-form";
import { useOrderStatus } from "./use-order-status";

const STEPS = ["new", "preparing", "ready", "served"] as const;

export function OrderLive({
  token,
  orderId,
  initialStatus,
  initiallyRated,
  products,
  lang,
  dict,
}: {
  token: string;
  orderId: string;
  initialStatus: OrderStatus;
  initiallyRated: boolean;
  products: RateableProduct[];
  lang: Lang;
  dict: Dictionary;
}) {
  const [isRated, setIsRated] = useState(initiallyRated);
  const { status, isStale } = useOrderStatus(
    `/t/${token}/o/${orderId}/status`,
    initialStatus,
    isRated,
  );

  return (
    <>
      <section aria-label={dict.progress} className="mt-7">
        <p
          aria-live="polite"
          className="font-serif text-[2.125rem] leading-[1.1] font-semibold text-balance"
        >
          {dict.statusText[status]}
        </p>
        {status === "cancelled" ? null : (
          <Progress status={status} dict={dict} />
        )}
        <p role="status" className="text-danger not-empty:mt-4">
          {isStale ? dict.statusStale : null}
        </p>
      </section>

      {status === "ready" || status === "served" ? (
        <RatingForm
          token={token}
          orderId={orderId}
          products={products}
          lang={lang}
          dict={dict}
          isRated={isRated}
          onRated={() => setIsRated(true)}
        />
      ) : null}
    </>
  );
}

function Progress({
  status,
  dict,
}: {
  status: (typeof STEPS)[number];
  dict: Dictionary;
}) {
  const current = STEPS.indexOf(status);
  return (
    <ol className="mt-5 grid grid-cols-[1fr_1.35fr_1fr_1fr] gap-1.5">
      {STEPS.map((step, index) => {
        const reached = index <= current;
        const color = step === "ready" ? "bg-cinema" : "bg-harbor";
        return (
          <li
            key={step}
            aria-current={index === current ? "step" : undefined}
            className="text-[0.8125rem] text-muted aria-[current]:font-semibold aria-[current]:text-ink"
          >
            <span
              className="mb-2 block h-2 overflow-hidden rounded-full bg-line"
            >
              <span
                className={`block h-full origin-left rounded-full transition-transform duration-500 ease-out ${color} ${reached ? "scale-x-100" : "scale-x-0"}`}
              />
            </span>
            {dict.steps[step]}
          </li>
        );
      })}
    </ol>
  );
}
