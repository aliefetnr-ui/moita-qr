"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

/** not-found sayfaları adres parametrelerini alamadığı için token'ı buradan okur. */
export function BackToMenu({ label }: { label: string }) {
  const { token } = useParams<{ token: string }>();
  return (
    <Link
      href={`/t/${token}`}
      className="mt-8 inline-flex min-h-12 items-center rounded-full bg-harbor px-6 font-semibold text-white hover:bg-harbor/90"
    >
      {label}
    </Link>
  );
}
