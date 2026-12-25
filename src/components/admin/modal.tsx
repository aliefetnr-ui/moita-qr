"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

/**
 * Açılmış halde eklenir. `close` diyaloğu kapatır; tarayıcı odağı açan düğmeye
 * geri verdikten sonra `onClose` ile kaldırılır.
 */
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: (close: () => void) => ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-xl overflow-y-auto overscroll-contain rounded-panel bg-paper p-6 text-ink backdrop:bg-black/50"
    >
      <h2
        id={titleId}
        className="font-serif text-3xl leading-tight font-medium text-balance text-harbor italic"
      >
        {title}
      </h2>
      {children(() => ref.current?.close())}
    </dialog>
  );
}
