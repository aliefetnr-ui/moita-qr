"use client";

import { useState, useTransition } from "react";
import { advanceDemoOrder } from "@/app/t/[token]/o/[orderId]/actions";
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
  isDemo,
}: {
  token: string;
  orderId: string;
  initialStatus: OrderStatus;
  initiallyRated: boolean;
  products: RateableProduct[];
  lang: Lang;
  dict: Dictionary;
  isDemo: boolean;
}) {
  const [isRated, setIsRated] = useState(initiallyRated);
  const { status, setStatus, isStale } = useOrderStatus(
    `/t/${token}/o/${orderId}/status`,
    initialStatus,
    isRated,
  );

  return (
    <>
      <section aria-label={dict.progress} className="mt-7">
        <p
          aria-live="polite"
          className="font-serif text-[1.625rem] leading-tight font-semibold text-balance"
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

      {isDemo && status !== "served" && status !== "cancelled" ? (
        <DemoAdvance
          token={token}
          orderId={orderId}
          onAdvance={setStatus}
        />
      ) : null}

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
              className={`mb-2 block h-2 rounded-full ${reached ? color : "bg-line"}`}
            />
            {dict.steps[step]}
          </li>
        );
      })}
    </ol>
  );
}

/** Geçici: barista panosu gelince (4. adım) kaldırılacak. */
function DemoAdvance({
  token,
  orderId,
  onAdvance,
}: {
  token: string;
  orderId: string;
  onAdvance: (status: OrderStatus) => void;
}) {
  const [isPending, startTransition] = useTransition();
  return (
    <button
      type="button"
      lang="tr"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const next = await advanceDemoOrder(token, orderId);
          if (next) onAdvance(next);
        })
      }
      className="mt-6 min-h-11 rounded-full border border-dashed border-muted px-5 text-muted hover:text-ink"
    >
      Demo: durumu ilerlet
    </button>
  );
}
