"use client";

import { useRouter } from "next/navigation";
import { AvailabilitySwitch } from "@/components/availability-switch";

export type AvailabilityProduct = {
  id: number;
  name: string;
  isAvailable: boolean;
};

export function ProductAvailability({
  products,
}: {
  products: AvailabilityProduct[];
}) {
  const router = useRouter();
  const missing = products.filter((product) => !product.isAvailable).length;

  return (
    <details
      className="border-t border-line"
      onToggle={(event) => {
        // Pano saatlerce açık kalır; bölüm açılınca menünün son hali gelsin.
        if (event.currentTarget.open) router.refresh();
      }}
    >
      <summary className="flex min-h-14 cursor-pointer items-center font-semibold">
        Ürünler{missing > 0 ? ` (${missing} ürün şu an yok)` : ""}
      </summary>
      <ul className="gap-x-10 pb-4 md:columns-2">
        {products.map((product) => (
          <li
            key={product.id}
            className="flex break-inside-avoid items-center justify-between gap-4 border-b border-line py-1.5"
          >
            <span className="min-w-0 text-lg break-words">{product.name}</span>
            <AvailabilitySwitch {...product} />
          </li>
        ))}
      </ul>
    </details>
  );
}
