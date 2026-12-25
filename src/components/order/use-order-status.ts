"use client";

import { useEffect, useState } from "react";
import type { OrderStatus } from "@/lib/types";
import { isOrderStatus } from "@/lib/validation";

const POLL_MS = 5_000;

/** Durumu 5 saniyede bir sorar. Sekme gizliyken bekler, görünür olunca hemen sorar. */
export function useOrderStatus(
  url: string,
  initialStatus: OrderStatus,
  isRated: boolean,
) {
  const [status, setStatus] = useState(initialStatus);
  const [isStale, setIsStale] = useState(false);
  const isFinished =
    status === "cancelled" || (status === "served" && isRated);

  useEffect(() => {
    if (isFinished) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let isPolling = false;

    async function poll() {
      if (document.hidden || isPolling) return;
      isPolling = true;
      clearTimeout(timer);
      try {
        const response = await fetch(url, {
          cache: "no-store",
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(POLL_MS * 2),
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
      timer = setTimeout(poll, POLL_MS);
    }

    document.addEventListener("visibilitychange", poll);
    schedule();
    return () => {
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [url, isFinished]);

  return { status, setStatus, isStale: isStale && !isFinished };
}
