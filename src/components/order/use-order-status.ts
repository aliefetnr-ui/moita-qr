"use client";

import { useEffect, useState } from "react";
import type { OrderStatus } from "@/lib/types";
import { isOrderStatus } from "@/lib/validation";

const ACTIVE_POLL_MS = 5_000;
/** Barista iptali geri alabilir; bilet bir süre daha seyrek sorar. */
const CANCELLED_POLL_MS = 30_000;
const CANCELLED_LIMIT_MS = 15 * 60_000;
const TIMEOUT_MS = 10_000;

type Mode = "active" | "cancelled" | "finished";

function getMode(status: OrderStatus, isRated: boolean): Mode {
  if (status === "cancelled") return "cancelled";
  return status === "served" && isRated ? "finished" : "active";
}

/** Durumu düzenli sorar. Sekme gizliyken bekler, görünür olunca hemen sorar. */
export function useOrderStatus(
  url: string,
  initialStatus: OrderStatus,
  isRated: boolean,
) {
  const [status, setStatus] = useState(initialStatus);
  const [isStale, setIsStale] = useState(false);
  const mode = getMode(status, isRated);

  useEffect(() => {
    if (mode === "finished") return;
    const interval = mode === "cancelled" ? CANCELLED_POLL_MS : ACTIVE_POLL_MS;
    const deadline =
      mode === "cancelled" ? Date.now() + CANCELLED_LIMIT_MS : Infinity;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let isPolling = false;

    async function poll() {
      if (document.hidden || isPolling || Date.now() > deadline) return;
      isPolling = true;
      clearTimeout(timer);
      try {
        const response = await fetch(url, {
          cache: "no-store",
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(TIMEOUT_MS),
          ]),
        });
        if (!response.ok) throw new Error(String(response.status));
        const data: { status?: unknown } = await response.json();
        if (controller.signal.aborted) return;
        if (isOrderStatus(data.status)) setStatus(data.status);
        setIsStale(false);
      } catch {
        if (controller.signal.aborted) return;
        setIsStale(true);
      } finally {
        isPolling = false;
      }
      schedule();
    }

    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(poll, interval);
    }

    document.addEventListener("visibilitychange", poll);
    schedule();
    return () => {
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [url, mode]);

  return { status, isStale: isStale && mode === "active" };
}
