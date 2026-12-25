"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  changeOrderStatus,
  type ChangeStatusResult,
} from "@/app/barista/actions";
import type { Board, BoardOrder } from "@/lib/board";
import type { OrderStatus } from "@/lib/types";

/** Ağ gecikmesiyle birlikte yeni sipariş en geç 3 saniyede görünsün. */
const POLL_MS = 2_500;
const TIMEOUT_MS = 8_000;

const isClosed = (status: OrderStatus) =>
  status === "served" || status === "cancelled";

/** Bir siparişi yeni haliyle doğru listeye koyar. */
function place(board: Board, order: BoardOrder): Board {
  const without = (list: BoardOrder[]) => list.filter((o) => o.id !== order.id);
  const active = without(board.active);
  const closed = without(board.closed);
  if (isClosed(order.status)) closed.unshift(order);
  else {
    active.push(order);
    active.sort((a, b) => a.orderNo - b.orderNo);
  }
  return { ...board, active, closed };
}

export function useBoard(initial: Board) {
  const router = useRouter();
  const [board, setBoard] = useState(initial);
  /** Sunucudan yanıtı beklenen değişiklikler: sipariş → hedef durum */
  const [pending, setPending] = useState<ReadonlyMap<string, OrderStatus>>(
    new Map(),
  );
  const [isOffline, setIsOffline] = useState(false);
  const [error, setError] = useState("");
  // Bir değişiklikten önce yola çıkmış sorgu eski durumu geri getirmesin.
  const changesRef = useRef(0);
  const pollNowRef = useRef<() => void>(() => {});

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let isPolling = false;
    let isQueued = false;

    async function poll() {
      if (isPolling) {
        isQueued = true;
        return;
      }
      clearTimeout(timer);
      isPolling = true;
      isQueued = false;
      const startedAt = performance.now();
      const changes = changesRef.current;
      try {
        const response = await fetch("/barista/orders", {
          cache: "no-store",
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(TIMEOUT_MS),
          ]),
        });
        if (response.status === 401) {
          // Oturum bitti; sayfa yeniden çizilince şifre ekranı gelir.
          router.refresh();
        } else if (!response.ok) {
          throw new Error(String(response.status));
        } else {
          const next: Board = await response.json();
          if (controller.signal.aborted) return;
          if (changes === changesRef.current) setBoard(next);
          else isQueued = true;
        }
        setIsOffline(false);
      } catch {
        if (controller.signal.aborted) return;
        setIsOffline(true);
      } finally {
        isPolling = false;
      }
      const elapsed = performance.now() - startedAt;
      timer = setTimeout(poll, isQueued ? 0 : Math.max(0, POLL_MS - elapsed));
    }

    // Sekme gizliyken de sorar: sesli uyarı arka planda da çalışmalı.
    const pollNow = () => void poll();
    pollNowRef.current = pollNow;
    timer = setTimeout(poll, POLL_MS);
    window.addEventListener("online", pollNow);
    document.addEventListener("visibilitychange", pollNow);
    return () => {
      controller.abort();
      clearTimeout(timer);
      window.removeEventListener("online", pollNow);
      document.removeEventListener("visibilitychange", pollNow);
    };
  }, [router]);

  const change = useCallback(
    async (order: BoardOrder, to: OrderStatus) => {
      setError("");
      setPending((map) => new Map(map).set(order.id, to));
      let result: ChangeStatusResult | null = null;
      try {
        result = await changeOrderStatus(order.id, { from: order.status, to });
      } catch {
        // Aşağıda "kaydedilemedi" olarak ele alınır.
      }
      changesRef.current += 1;
      if (result?.status === "ok") {
        const saved = result.order;
        setBoard((current) => place(current, saved));
      } else if (result?.status === "unauthorized") {
        router.refresh();
      } else {
        const label = `Masa ${order.tableNumber}, #${order.orderNo}`;
        setError(
          result?.code === "STATUS_CONFLICT"
            ? `${label}: durumu başka bir ekranda değişti. Güncel hali gösteriliyor.`
            : `${label}: değişiklik kaydedilemedi. Bağlantıyı kontrol edip tekrar dene.`,
        );
      }
      setPending((map) => {
        const next = new Map(map);
        next.delete(order.id);
        return next;
      });
      pollNowRef.current();
    },
    [router],
  );

  let shown = board;
  for (const [id, status] of pending) {
    const order =
      board.active.find((o) => o.id === id) ??
      board.closed.find((o) => o.id === id);
    if (order) shown = place(shown, { ...order, status });
  }

  return { board: shown, pending, isOffline, error, change };
}
