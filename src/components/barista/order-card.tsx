"use client";

import { useEffect, useRef, useState } from "react";
import { isFreshOrder, type BoardOrder } from "@/lib/board";
import { formatPrice } from "@/lib/i18n";
import type { OrderStatus } from "@/lib/types";

const LATE_MINUTES = 10;

const NEXT_STEP: Partial<
  Record<OrderStatus, { to: OrderStatus; label: string }>
> = {
  new: { to: "preparing", label: "Hazırlamaya başla" },
  preparing: { to: "ready", label: "Hazır" },
  ready: { to: "served", label: "Servis edildi" },
};

function formatElapsed(minutes: number): string {
  if (minutes < 60) return `${minutes} dk`;
  return `${Math.floor(minutes / 60)} sa ${minutes % 60} dk`;
}

export function OrderCard({
  order,
  now,
  isPending,
  onChange,
}: {
  order: BoardOrder;
  now: number;
  isPending: boolean;
  onChange: (order: BoardOrder, to: OrderStatus) => void;
}) {
  const minutes = Math.max(
    0,
    Math.floor((now - Date.parse(order.createdAt)) / 60_000),
  );
  const next = NEXT_STEP[order.status];
  const canCancel = order.status === "new" || order.status === "preparing";

  return (
    <li
      aria-label={`Masa ${order.tableNumber}, sipariş ${order.orderNo}`}
      className={`rounded-3xl bg-white p-4 ${
        isFreshOrder(order)
          ? "outline-4 -outline-offset-1 outline-harbor"
          : "outline outline-line"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-serif text-4xl leading-none font-semibold">
          Masa {order.tableNumber}
        </h3>
        <p
          className={`shrink-0 text-lg font-semibold tabular-nums ${minutes > LATE_MINUTES ? "text-danger" : ""}`}
        >
          {formatElapsed(minutes)}
        </p>
      </div>
      <p className="mt-1.5 flex items-center gap-2 text-muted tabular-nums">
        #{order.orderNo}
        {order.lang !== "tr" ? (
          <span
            title="Müşterinin dili"
            className="rounded-full bg-mist px-2 py-0.5 text-sm font-semibold text-harbor"
          >
            {order.lang.toUpperCase()}
          </span>
        ) : null}
      </p>

      <ul className="mt-3 space-y-1.5 text-xl leading-snug font-medium">
        {order.items.map((item) => (
          <li key={item.id} className="flex gap-2.5">
            <span className="min-w-5 font-bold tabular-nums">{item.qty}</span>
            <span className="min-w-0 break-words">{item.name}</span>
          </li>
        ))}
      </ul>
      {order.note ? (
        <p className="mt-3 rounded-2xl bg-cinema px-3.5 py-2.5 text-lg leading-snug font-medium break-words whitespace-pre-line">
          {order.note}
        </p>
      ) : null}
      <p className="mt-3 text-muted tabular-nums">
        Toplam {formatPrice(order.totalKurus, "tr")}
      </p>

      {next ? (
        <button
          type="button"
          disabled={isPending}
          onClick={() => onChange(order, next.to)}
          className="mt-3 min-h-14 w-full rounded-full bg-harbor px-4 text-lg font-semibold text-white touch-manipulation hover:bg-harbor/90 disabled:opacity-60"
        >
          {next.label}
        </button>
      ) : null}
      {canCancel ? (
        <CancelButton
          isPending={isPending}
          onConfirm={() => onChange(order, "cancelled")}
        />
      ) : null}
    </li>
  );
}

function CancelButton({
  isPending,
  onConfirm,
}: {
  isPending: boolean;
  onConfirm: () => void;
}) {
  const [isAsking, setIsAsking] = useState(false);
  const keepRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (isAsking) keepRef.current?.focus();
  }, [isAsking]);

  const buttonClass =
    "min-h-11 rounded-full px-4 touch-manipulation disabled:opacity-60";
  if (!isAsking) {
    return (
      <button
        type="button"
        disabled={isPending}
        onClick={() => setIsAsking(true)}
        className={`${buttonClass} mt-1.5 w-full text-muted hover:text-danger`}
      >
        İptal
      </button>
    );
  }
  return (
    <div role="group" aria-label="İptal onayı" className="mt-3">
      <p className="text-center font-semibold">Sipariş iptal edilsin mi?</p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <button
          ref={keepRef}
          type="button"
          onClick={() => setIsAsking(false)}
          className={`${buttonClass} border border-muted`}
        >
          Vazgeç
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={onConfirm}
          className={`${buttonClass} bg-danger font-semibold text-white`}
        >
          Evet, iptal et
        </button>
      </div>
    </div>
  );
}
