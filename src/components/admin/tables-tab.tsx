"use client";

import Link from "next/link";
import { useState } from "react";
import { renewTableToken, setTableCount } from "@/app/admin/actions";
import { LIMITS } from "@/lib/limits";
import type { CafeTable } from "@/lib/types";
import { Confirm } from "./confirm";
import { INPUT, PRIMARY_BUTTON, SECONDARY_BUTTON } from "./ui";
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
    <>
      <form
        className="flex flex-wrap items-end gap-3"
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
        <button type="submit" disabled={isPending} className={PRIMARY_BUTTON}>
          Kaydet
        </button>
        <Link href="/admin/qr" prefetch={false} className={SECONDARY_BUTTON}>
          QR’ları yazdır
        </Link>
      </form>
      <p role="alert" className="text-danger not-empty:mt-3">
        {error}
      </p>
      <p role="status" className="not-empty:mt-3">
        {saved}
      </p>

      <ul className="mt-6 divide-y divide-line border-t-2 border-ink">
        {tables.map((table) => (
          <li
            key={table.id}
            className="flex flex-wrap items-center justify-between gap-x-4 py-1.5"
          >
            <div className="flex items-baseline gap-3">
              <h2 className="font-serif text-xl font-semibold">
                Masa {table.number}
              </h2>
              <p className={table.isActive ? "text-muted" : "text-danger"}>
                {table.isActive ? "Açık" : "Kapalı"}
                {table.openOrders > 0
                  ? `, ${table.openOrders} açık sipariş`
                  : ""}
              </p>
            </div>
            {table.isActive ? (
              <div className="-mx-2.5 flex">
                <a
                  href={`/t/${table.token}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Masa ${table.number} QR bağlantısı, yeni sekmede açılır`}
                  className="inline-flex min-h-11 items-center px-2.5 text-harbor underline underline-offset-4 hover:text-ink"
                >
                  QR bağlantısı
                </a>
                <button
                  type="button"
                  aria-label={`QR’ı yenile: Masa ${table.number}`}
                  onClick={() => setRenewing(table)}
                  className="min-h-11 px-2.5 text-harbor underline underline-offset-4 hover:text-ink"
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
    </>
  );
}
