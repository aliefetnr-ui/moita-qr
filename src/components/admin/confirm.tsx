"use client";

import type { ReactNode } from "react";
import type { AdminResult } from "@/app/admin/actions";
import { Modal } from "./modal";
import { DANGER_BUTTON, SECONDARY_BUTTON } from "./ui";
import { useAdminAction } from "./use-admin-action";

export function Confirm({
  title,
  children,
  confirmLabel,
  action,
  onClose,
}: {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  action: () => Promise<AdminResult>;
  onClose: () => void;
}) {
  const { run, isPending, error } = useAdminAction();
  return (
    <Modal title={title} onClose={onClose}>
      {(close) => (
        <>
          <div className="mt-3 space-y-2">{children}</div>
          <p role="alert" className="text-danger not-empty:mt-4">
            {error}
          </p>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={close} className={SECONDARY_BUTTON}>
              Vazgeç
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => run(action, close)}
              className={DANGER_BUTTON}
            >
              {confirmLabel}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
