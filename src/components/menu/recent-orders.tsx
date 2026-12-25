"use client";

import Link from "next/link";
import { useCart } from "./cart-provider";

export function RecentOrders() {
  const { state, token, dict } = useCart();
  const [latest, ...older] = state.orders;
  if (!latest) return null;

  const linkClass =
    "inline-flex min-h-11 items-center text-harbor underline underline-offset-4 tabular-nums";

  return (
    <nav aria-label={dict.myOrders} className="mt-2 flex flex-wrap gap-x-4">
      <Link
        href={`/t/${token}/o/${latest.id}`}
        prefetch={false}
        className={linkClass}
      >
        {dict.myOrders} · #{latest.no}
      </Link>
      {older.map((order) => (
        <Link
          key={order.id}
          href={`/t/${token}/o/${order.id}`}
          prefetch={false}
          className={linkClass}
        >
          #{order.no}
        </Link>
      ))}
    </nav>
  );
}
