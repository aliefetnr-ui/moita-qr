"use client";

import { useRef } from "react";
import { fill } from "@/lib/i18n";
import { LIMITS } from "@/lib/limits";
import { useCart } from "./cart-provider";

const BUTTON =
  "flex h-10 w-11 shrink-0 items-center justify-center rounded-full touch-manipulation transition-transform active:scale-90";

/**
 * Menüde dikeydir ve "+" hep aynı yerde kalır; art arda dokunan müşteri adet
 * yazısına basmaz. Sepette hepsi seçili olduğu için yatay ve soluktur (`isQuiet`).
 */
export function QtyControl({
  id,
  name,
  isQuiet = false,
}: {
  id: number;
  name: string;
  isQuiet?: boolean;
}) {
  const { state, dict, changeQty } = useCart();
  const plusRef = useRef<HTMLButtonElement>(null);
  const qty = state.quantities[id] ?? 0;
  const isFull = qty >= LIMITS.qtyPerLine;
  const isFilled = qty > 0 && !isQuiet;
  const buttonColor = isFilled
    ? "text-white hover:bg-white/15 focus-visible:outline-white focus-visible:-outline-offset-4"
    : "text-(--tone) hover:bg-(--tone)/15";

  return (
    <div
      className={`flex shrink-0 items-center rounded-full ${isQuiet ? "bg-mist py-0.5" : `flex-col-reverse self-start py-0.5 ${isFilled ? "bg-(--tone) text-white" : "bg-white"}`}`}
    >
      {qty > 0 ? (
        <>
          <button
            type="button"
            aria-label={fill(dict.remove, { name })}
            className={`${BUTTON} ${buttonColor}`}
            onClick={() => {
              // Son adet silinince bu düğme kaybolur, odak ortada kalmasın.
              if (qty === 1) plusRef.current?.focus();
              changeQty({ id, name }, qty - 1);
            }}
          >
            <Icon path="M5 12h14" />
          </button>
          <span className="min-w-7 text-center leading-5 font-semibold tabular-nums">
            {qty}
          </span>
        </>
      ) : null}
      <button
        ref={plusRef}
        type="button"
        aria-label={fill(dict.add, { name })}
        aria-disabled={isFull}
        className={`${BUTTON} ${buttonColor} aria-disabled:opacity-40`}
        onClick={() => {
          if (!isFull) changeQty({ id, name }, qty + 1);
        }}
      >
        <Icon path="M5 12h14M12 5v14" />
      </button>
    </div>
  );
}

function Icon({ path }: { path: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-5 fill-none stroke-current stroke-2"
      strokeLinecap="round"
    >
      <path d={path} />
    </svg>
  );
}
