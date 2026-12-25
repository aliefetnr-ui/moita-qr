import type { ReactNode } from "react";

/**
 * Biletin yeşil üst yarısı. Menü bununla açılır, sipariş gönderilince aynı
 * parça biletin tamamına dönüşür; iki ekranda aynı yerde ve boyutta durmalı.
 */
export function TicketStub({
  wordmark,
  table,
  action,
  children,
}: {
  wordmark: ReactNode;
  table: string;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="ticket-top rounded-t-panel bg-harbor px-7 pt-6 pb-7 text-paper [&_:focus-visible]:outline-paper">
      <div className="flex items-start justify-between gap-4">
        {wordmark}
        {action}
      </div>
      <p className="mt-6 font-serif text-6xl leading-none font-semibold">
        {table}
      </p>
      {children}
    </div>
  );
}
