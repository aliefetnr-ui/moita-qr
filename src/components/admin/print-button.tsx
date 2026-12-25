"use client";

import { PRIMARY_BUTTON } from "./ui";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={PRIMARY_BUTTON}
    >
      Yazdır
    </button>
  );
}
