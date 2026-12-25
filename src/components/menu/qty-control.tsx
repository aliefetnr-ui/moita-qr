"use client";

import { useRef } from "react";
import { fill } from "@/lib/i18n";
import { LIMITS } from "@/lib/limits";
import { useCart } from "./cart-provider";

const BUTTON =
  "flex size-11 shrink-0 items-center justify-center rounded-full touch-manipulation";

export function QtyControl({ id, name }: { id: number; name: string }) {
  const { state, dict, changeQty } = useCart();
  const plusRef = useRef<HTMLButtonElement>(null);
  const qty = state.quantities[id] ?? 0;
  const isFull = qty >= LIMITS.qtyPerLine;

  return (
    <div
      className={`flex shrink-0 items-center rounded-full ${qty > 0 ? "bg-mist" : ""}`}
    >
      {qty > 0 ? (
        <>
          <button
            type="button"
            aria-label={fill(dict.remove, { name })}
            className={`${BUTTON} text-harbor hover:bg-harbor/10`}
            onClick={() => {
              // Son adet silinince bu düğme kaybolur, odak ortada kalmasın.
              if (qty === 1) plusRef.current?.focus();
              changeQty({ id, name }, qty - 1);
            }}
          >
            <Icon path="M5 12h14" />
          </button>
          <span className="min-w-7 text-center font-semibold tabular-nums">
            {qty}
          </span>
        </>
      ) : null}
      <button
        ref={plusRef}
        type="button"
        aria-label={fill(dict.add, { name })}
        aria-disabled={isFull}
        className={`${BUTTON} bg-harbor text-white hover:bg-harbor/85 aria-disabled:opacity-40`}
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
