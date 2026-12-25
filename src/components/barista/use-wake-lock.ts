"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Sekme gizlenince tarayıcı kilidi bırakır; geri dönünce yeniden istenir. */
export function useWakeLock() {
  const isSupported = useSyncExternalStore(
    subscribe,
    () => "wakeLock" in navigator,
    () => false,
  );
  const [isOn, setIsOn] = useState(false);

  useEffect(() => {
    if (!isOn) return;
    let lock: WakeLockSentinel | null = null;
    let isDisposed = false;

    async function request() {
      if (document.hidden) return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (isDisposed) await next.release();
        else lock = next;
      } catch {
        // Pil tasarrufu modu gibi durumlarda tarayıcı izin vermez.
        if (!isDisposed) setIsOn(false);
      }
    }

    void request();
    document.addEventListener("visibilitychange", request);
    return () => {
      isDisposed = true;
      document.removeEventListener("visibilitychange", request);
      lock?.release().catch(() => {});
    };
  }, [isOn]);

  return { isSupported, isOn, toggle: () => setIsOn((value) => !value) };
}
