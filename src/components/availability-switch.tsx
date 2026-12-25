"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setProductAvailability } from "@/app/barista/actions";

export function AvailabilitySwitch({
  id,
  name,
  isAvailable,
}: {
  id: number;
  name: string;
  isAvailable: boolean;
}) {
  const [shown, setShown] = useOptimistic(isAvailable);
  const [hasFailed, setHasFailed] = useState(false);
  const [isPending, startTransition] = useTransition();

  function toggle() {
    if (isPending) return;
    setHasFailed(false);
    startTransition(async () => {
      setShown(!shown);
      const result = await setProductAvailability(id, !shown).catch(
        () => "failed" as const,
      );
      if (result !== "ok") setHasFailed(true);
    });
  }

  return (
    <div className="shrink-0 text-right">
      <button
        type="button"
        role="switch"
        aria-checked={shown}
        aria-label={`${name} satışta`}
        onClick={toggle}
        className="group inline-flex min-h-11 items-center gap-2.5 touch-manipulation"
      >
        <span
          aria-hidden="true"
          className={`text-sm font-semibold ${shown ? "text-muted" : "text-danger"}`}
        >
          {shown ? "Var" : "Şu an yok"}
        </span>
        <span
          aria-hidden="true"
          className="flex h-7 w-12 items-center rounded-full bg-muted p-0.5 group-aria-checked:bg-harbor"
        >
          <span className="size-6 rounded-full bg-white transition-transform group-aria-checked:translate-x-5" />
        </span>
      </button>
      <p role="alert" className="text-sm text-danger">
        {hasFailed ? "Kaydedilemedi, tekrar dene." : null}
      </p>
    </div>
  );
}
