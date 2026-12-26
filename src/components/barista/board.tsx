"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { logout } from "@/app/staff-actions";
import { Wordmark } from "@/components/wordmark";
import type { Board as BoardData, BoardOrder } from "@/lib/board";
import { formatTime } from "@/lib/i18n";
import type { OrderStatus } from "@/lib/types";
import {
  ProductAvailability,
  type AvailabilityProduct,
} from "./product-availability";
import { OrderCard } from "./order-card";
import { useBoard } from "./use-board";
import { useNewOrderAlert, type SoundState } from "./use-new-order-alert";
import { useWakeLock } from "./use-wake-lock";

const COLUMNS = [
  { status: "new", title: "Yeni", empty: "Yeni sipariş yok." },
  {
    status: "preparing",
    title: "Hazırlanıyor",
    empty: "Hazırlanan sipariş yok.",
  },
  { status: "ready", title: "Hazır", empty: "Servis bekleyen sipariş yok." },
] as const;

const SOUND_LABELS: Record<SoundState, string> = {
  off: "Sesi aç",
  blocked: "Ses için dokun",
  on: "Ses açık",
};

const TICK_MS = 10_000;

/** Son sunucu saatinden beri geçen süreyi ekler; bağlantı kopsa da süre ilerler. */
function useServerNow(serverNow: number): number {
  const [extra, setExtra] = useState({ from: serverNow, ms: 0 });
  useEffect(() => {
    const startedAt = performance.now();
    const timer = setInterval(
      () =>
        setExtra({ from: serverNow, ms: performance.now() - startedAt }),
      TICK_MS,
    );
    return () => clearInterval(timer);
  }, [serverNow]);
  return serverNow + (extra.from === serverNow ? extra.ms : 0);
}

export function Board({
  initial,
  products,
  isAdmin,
}: {
  initial: BoardData;
  products: AvailabilityProduct[];
  isAdmin: boolean;
}) {
  const { board, pending, isOffline, error, change } = useBoard(initial);
  const { sound, toggleSound } = useNewOrderAlert(board);
  const wakeLock = useWakeLock();
  const now = useServerNow(board.now);

  return (
    <main
      lang="tr"
      className="mx-auto max-w-7xl px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(2rem+env(safe-area-inset-bottom))]"
    >
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex items-end gap-4">
          <Wordmark className="text-4xl" />
          <h1 className="text-muted">Barista panosu</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton isOn={sound === "on"} onClick={toggleSound}>
            {SOUND_LABELS[sound]}
          </ToggleButton>
          {wakeLock.isSupported ? (
            <ToggleButton isOn={wakeLock.isOn} onClick={wakeLock.toggle}>
              Ekran açık kalsın
            </ToggleButton>
          ) : null}
          <div className="flex">
            {isAdmin ? (
              <Link
                href="/admin"
                prefetch={false}
                className="inline-flex min-h-11 items-center px-3 text-harbor underline underline-offset-4 hover:text-ink"
              >
                Yönetim
              </Link>
            ) : null}
            <form action={logout}>
              <button
                type="submit"
                className="min-h-11 rounded-full px-4 text-muted hover:text-ink"
              >
                Çıkış
              </button>
            </form>
          </div>
        </div>
      </header>

      <div role="alert" className="font-semibold text-white">
        {isOffline ? (
          <p className="mt-4 rounded-2xl bg-danger px-4 py-3">
            Bağlantı yok. Yeni siparişler görünmüyor, yeniden deneniyor.
          </p>
        ) : null}
        {error ? (
          <p className="mt-4 rounded-2xl bg-danger px-4 py-3">{error}</p>
        ) : null}
      </div>

      <div className="mt-6 grid items-start gap-x-5 gap-y-8 md:grid-cols-3">
        {COLUMNS.map(({ status, title, empty }) => {
          const orders = board.active.filter((o) => o.status === status);
          return (
            <section key={status} aria-labelledby={`column-${status}`}>
              <h2
                id={`column-${status}`}
                className="flex items-baseline justify-between border-b-2 border-ink pb-2 font-serif text-3xl font-medium text-harbor italic"
              >
                {title}
                <span className="font-sans text-xl font-bold text-ink not-italic tabular-nums">
                  {orders.length}
                </span>
              </h2>
              {orders.length > 0 ? (
                <ul className="mt-4 space-y-4">
                  {orders.map((order) => (
                    <OrderCard
                      key={order.id}
                      order={order}
                      now={now}
                      isPending={pending.has(order.id)}
                      onChange={change}
                    />
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-muted">{empty}</p>
              )}
            </section>
          );
        })}
      </div>

      <ClosedOrders
        orders={board.closed}
        isPending={(id) => pending.has(id)}
        onChange={change}
      />
      <ProductAvailability products={products} />
    </main>
  );
}

function ToggleButton({
  isOn,
  onClick,
  children,
}: {
  isOn: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={isOn}
      onClick={onClick}
      className="min-h-11 rounded-full border border-harbor px-4 font-medium text-harbor hover:bg-mist aria-pressed:bg-harbor aria-pressed:text-white"
    >
      {children}
    </button>
  );
}

function ClosedOrders({
  orders,
  isPending,
  onChange,
}: {
  orders: BoardOrder[];
  isPending: (id: string) => boolean;
  onChange: (order: BoardOrder, to: OrderStatus) => void;
}) {
  return (
    <details className="mt-10 border-t border-line">
      <summary className="flex min-h-14 cursor-pointer items-center font-semibold">
        Son 2 saatte servis edilen ve iptal edilenler ({orders.length})
      </summary>
      {orders.length > 0 ? (
        <ul className="divide-y divide-line">
          {orders.map((order) => {
            const isCancelled = order.status === "cancelled";
            return (
              <li
                key={order.id}
                aria-label={`Masa ${order.tableNumber}, sipariş ${order.orderNo}`}
                className="flex items-center justify-between gap-4 py-3"
              >
                <div className="min-w-0">
                  <p>
                    <span className="font-semibold">
                      Masa {order.tableNumber}
                    </span>{" "}
                    <span className="text-muted tabular-nums">
                      #{order.orderNo}, {formatTime(order.updatedAt, "tr")}
                    </span>{" "}
                    <span className={isCancelled ? "text-danger" : ""}>
                      {isCancelled ? "İptal edildi" : "Servis edildi"}
                    </span>
                  </p>
                  <p className="truncate text-muted">
                    {order.items.map((i) => `${i.qty} ${i.name}`).join(", ")}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isPending(order.id)}
                  onClick={() => onChange(order, isCancelled ? "new" : "ready")}
                  className="min-h-11 shrink-0 rounded-full border border-harbor px-4 text-harbor hover:bg-mist disabled:opacity-60"
                >
                  Geri al
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="pb-4 text-muted">Henüz yok.</p>
      )}
    </details>
  );
}
