"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import {
  submitOrder,
  type SubmitOrderResult,
} from "@/app/t/[token]/actions";
import { fill, formatPrice, plural, type Dictionary } from "@/lib/i18n";
import { LIMITS } from "@/lib/limits";
import { useCart } from "./cart-provider";
import { QtyControl } from "./qty-control";

function errorMessage(
  code: Extract<SubmitOrderResult, { status: "error" }>["code"],
  dict: Dictionary,
): string {
  switch (code) {
    case "TOO_MANY_OPEN_ORDERS":
      return dict.errorTooManyOpen;
    case "INVALID_TABLE":
      return dict.errorTable;
    default:
      return dict.errorUnknown;
  }
}

export function CartSheet() {
  const { token, lang, dict, products, store, state, lines, changeCount } =
    useCart();
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const [message, setMessage] = useState("");
  const [sentNo, setSentNo] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();

  const total = lines.reduce((sum, l) => sum + l.priceKurus * l.qty, 0);
  const count = lines.reduce((sum, l) => sum + l.qty, 0);

  function open() {
    setMessage("");
    dialogRef.current?.showModal();
    titleRef.current?.focus();
  }

  function close() {
    dialogRef.current?.close();
  }

  function namesOf(ids: number[]): string {
    return products
      .filter((product) => ids.includes(product.id))
      .map((product) => product.name)
      .join(", ");
  }

  function send() {
    if (isPending) return;
    if (lines.length > LIMITS.linesPerOrder) {
      setMessage(dict.errorTooManyLines);
      return;
    }
    setMessage("");
    const clientKey = store.ensureClientKey();
    startTransition(async () => {
      let result: SubmitOrderResult;
      try {
        result = await submitOrder({
          token,
          clientKey,
          note: state.note,
          items: lines.map(({ id, qty, priceKurus }) => ({
            productId: id,
            qty,
            priceKurus,
          })),
        });
      } catch {
        setMessage(dict.errorNetwork);
        return;
      }

      if (result.status === "ok") {
        const { order } = result;
        setSentNo(order.no);
        store.completeOrder(order);
        router.push(`/t/${token}/o/${order.id}`);
        return;
      }
      if (result.status === "error") {
        setMessage(errorMessage(result.code, dict));
        return;
      }

      const { unavailable, repriced } = result.changes;
      const parts: string[] = [];
      if (unavailable.length > 0) {
        parts.push(
          fill(dict.changedUnavailable, { names: namesOf(unavailable) }),
        );
      }
      if (repriced.length > 0) {
        parts.push(fill(dict.changedPrice, { names: namesOf(repriced) }));
      }
      if (lines.some((line) => !unavailable.includes(line.id))) {
        parts.push(dict.changedAction);
      }
      store.removeProducts(unavailable);
      setMessage(parts.join(" "));
    });
  }

  return (
    <>
      {lines.length > 0 ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={open}
            className="pointer-events-auto mx-auto flex min-h-14 w-full max-w-2xl items-center justify-between gap-4 rounded-full bg-ink px-6 text-white transition-transform active:scale-[0.98] hover:bg-harbor"
          >
            <span>
              <span className="font-semibold">{dict.viewCart}</span> ·{" "}
              <span
                key={changeCount}
                className={`inline-block ${changeCount > 0 ? "count-changed" : ""}`}
              >
                {plural(dict.itemCount, count, lang)}
              </span>
            </span>
            <span className="font-semibold tabular-nums">
              {formatPrice(total, lang)}
            </span>
          </button>
        </div>
      ) : null}

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClick={(event) => {
          // İçerik diyaloğu tamamen kapladığı için hedef diyalogsa arka plandır.
          if (event.target === event.currentTarget) close();
        }}
        onClose={() => {
          // Sepet çubuğu kaybolduysa odağın döneceği yer kalmaz.
          if (lines.length === 0) document.getElementById("menu_content")?.focus();
        }}
        className="sheet mx-auto mt-auto mb-0 max-h-[88dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-t-panel bg-paper text-ink backdrop:bg-black/50"
      >
        <div className="px-5 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between gap-4">
            <h2
              ref={titleRef}
              id={titleId}
              tabIndex={-1}
              className="font-serif text-3xl font-medium text-harbor italic outline-none"
            >
              {dict.cart}
            </h2>
            <button
              type="button"
              onClick={close}
              className="-mr-3 min-h-11 rounded-full px-3 text-muted hover:text-ink"
            >
              {dict.close}
            </button>
          </div>

          {lines.length > 0 ? (
            <>
              <ul className="mt-2 divide-y divide-line">
                {lines.map((line) => (
                  <li key={line.id} className="flex items-center gap-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-serif text-xl leading-tight font-semibold break-words">
                        {line.name}
                      </p>
                      <p className="mt-0.5 text-muted tabular-nums">
                        {formatPrice(line.priceKurus * line.qty, lang)}
                      </p>
                    </div>
                    <QtyControl id={line.id} name={line.name} isQuiet />
                  </li>
                ))}
              </ul>

              <label className="mt-4 block">
                <span className="text-sm font-semibold">{dict.note}</span>
                <textarea
                  name="note"
                  rows={2}
                  autoComplete="off"
                  maxLength={LIMITS.noteLength}
                  placeholder={dict.notePlaceholder}
                  value={state.note}
                  onChange={(event) => store.setNote(event.target.value)}
                  className="mt-1.5 block w-full resize-none rounded-2xl border border-muted bg-white px-4 py-3 text-base placeholder:text-muted"
                />
              </label>

              <p className="mt-5 flex items-baseline justify-between text-lg font-semibold">
                <span>{dict.total}</span>
                <span className="tabular-nums">{formatPrice(total, lang)}</span>
              </p>
            </>
          ) : null}

          <p role="alert" className="text-danger not-empty:mt-4">
            {message}
          </p>
          <p role="status" className="text-lg not-empty:mt-4">
            {sentNo !== null
              ? `${dict.orderReceived} · #${sentNo}`
              : lines.length === 0
                ? dict.emptyCart
                : null}
          </p>

          {lines.length > 0 ? (
            <>
              <button
                type="button"
                aria-disabled={isPending}
                onClick={send}
                className="mt-4 min-h-14 w-full rounded-full bg-harbor px-6 text-lg font-semibold text-white transition-transform active:scale-[0.98] hover:bg-harbor/90 aria-disabled:opacity-60"
              >
                {isPending ? dict.submitting : dict.submit}
              </button>
              <p className="mt-3 text-center text-sm text-muted">
                {dict.payment}
              </p>
            </>
          ) : null}
        </div>
      </dialog>
    </>
  );
}
