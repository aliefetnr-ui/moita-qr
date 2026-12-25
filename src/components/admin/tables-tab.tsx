"use client";

import Link from "next/link";
import { useState } from "react";
import { renewTableToken, setTableCount } from "@/app/admin/actions";
import { LIMITS } from "@/lib/limits";
import type { CafeTable } from "@/lib/types";
import { Confirm } from "./confirm";
import { CONTAINER, INPUT, PRIMARY_BUTTON, SECONDARY_BUTTON } from "./ui";

const CARD_ACTION =
  "inline-flex min-h-11 items-center text-[0.9375rem] text-harbor underline underline-offset-4 hover:text-ink";
import { useAdminAction } from "./use-admin-action";

/** `openOrders`: henüz servis edilmemiş sipariş sayısı */
export type AdminTable = CafeTable & { openOrders: number };

export function TablesTab({ tables }: { tables: AdminTable[] }) {
  const activeCount = tables.filter((table) => table.isActive).length;
  const { run, isPending, error } = useAdminAction();
  const [saved, setSaved] = useState("");
  const [renewing, setRenewing] = useState<AdminTable | null>(null);
  const [reducingTo, setReducingTo] = useState<number | null>(null);

  const closing =
    reducingTo === null
      ? []
      : tables.filter((table) => table.isActive && table.number > reducingTo);
  const closingWithOrders = closing.filter((table) => table.openOrders > 0);

  return (
    <div
      className={`${CONTAINER} pt-6 pb-[calc(3rem+env(safe-area-inset-bottom))]`}
    >
      <form
        className="flex flex-wrap items-end gap-3 rounded-panel bg-mist p-5"
        onSubmit={(event) => {
          event.preventDefault();
          setSaved("");
          const count = Number(
            new FormData(event.currentTarget).get("tableCount"),
          );
          if (count >= 1 && count < activeCount) setReducingTo(count);
          else {
            run(
              () => setTableCount(count),
              () => setSaved(`Masa sayısı ${count} oldu.`),
            );
          }
        }}
      >
        <label className="block w-32">
          <span className="text-sm font-semibold">Masa sayısı</span>
          <input
            key={activeCount}
            name="tableCount"
            type="number"
            inputMode="numeric"
            required
            min={1}
            max={LIMITS.maxTables}
            step={1}
            defaultValue={activeCount}
            className={INPUT}
          />
        </label>
        <button
          type="submit"
          disabled={isPending}
          className={`${SECONDARY_BUTTON} bg-white font-semibold`}
        >
          Kaydet
        </button>
        <Link href="/admin/qr" prefetch={false} className={`${PRIMARY_BUTTON} inline-flex items-center sm:ml-auto`}>
          QR’ları yazdır
        </Link>
      </form>
      <p role="alert" className="text-danger not-empty:mt-3">
        {error}
      </p>
      <p role="status" className="not-empty:mt-3">
        {saved}
      </p>

      <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {tables.map((table) => (
          <li
            key={table.id}
            className={`rounded-3xl p-4 ${table.isActive ? "bg-white" : "border border-dashed border-muted/60"}`}
          >
            <h2
              className={`font-serif text-[2rem] leading-none font-semibold ${table.isActive ? "" : "text-muted"}`}
            >
              Masa {table.number}
            </h2>
            <p className="mt-1.5 flex min-h-6 flex-wrap items-center gap-x-2 text-[0.9375rem]">
              <span className={table.isActive ? "text-muted" : "text-danger"}>
                {table.isActive ? "Açık" : "Kapalı"}
              </span>
              {table.openOrders > 0 ? (
                <span className="rounded-full bg-mist px-2 text-sm leading-6 font-semibold text-harbor">
                  {table.openOrders} açık sipariş
                </span>
              ) : null}
            </p>
            {table.isActive ? (
              <div className="mt-1 -mb-2 flex flex-col items-start">
                <a
                  href={`/t/${table.token}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Masa ${table.number} QR bağlantısı, yeni sekmede açılır`}
                  className={CARD_ACTION}
                >
                  QR bağlantısı
                </a>
                <button
                  type="button"
                  aria-label={`QR’ı yenile: Masa ${table.number}`}
                  onClick={() => setRenewing(table)}
                  className={CARD_ACTION}
                >
                  QR’ı yenile
                </button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>

      {renewing ? (
        <Confirm
          title={`Masa ${renewing.number} QR’ı yenilensin mi?`}
          confirmLabel="QR’ı yenile"
          action={() => renewTableToken(renewing.id)}
          onClose={() => setRenewing(null)}
        >
          <p>
            Masadaki eski QR hemen çalışmaz olur. Yenisini yazdırıp
            yapıştırman gerekir.
          </p>
          {renewing.openOrders > 0 ? (
            <p className="font-semibold text-danger">
              Bu masada {renewing.openOrders} açık sipariş var. Müşteri bilet
              ekranını artık takip edemez; sipariş barista panosunda kalır.
            </p>
          ) : null}
        </Confirm>
      ) : null}
      {reducingTo !== null ? (
        <Confirm
          title={`Masa sayısı ${reducingTo} olsun mu?`}
          confirmLabel="Masaları kapat"
          action={() => setTableCount(reducingTo)}
          onClose={() => setReducingTo(null)}
        >
          <p>
            {closing.length} masa kapanır ve QR’ları çalışmaz. Sayıyı yeniden
            artırırsan aynı QR’larla açılırlar.
          </p>
          {closingWithOrders.length > 0 ? (
            <p className="font-semibold text-danger">
              Açık siparişi olan masalar:{" "}
              {closingWithOrders.map((table) => table.number).join(", ")}. Bu
              müşteriler bilet ekranını artık takip edemez.
            </p>
          ) : null}
        </Confirm>
      ) : null}
    </div>
  );
}
