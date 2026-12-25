import type { Product } from "./types.ts";

export type SeenPrice = { productId: number; priceKurus: number };
export type CartChanges = { unavailable: number[]; repriced: number[] };

/** Müşterinin ekranda gördüğü sepeti güncel menüyle karşılaştırır. */
export function findCartChanges(
  products: Product[],
  seen: SeenPrice[],
): CartChanges | null {
  const byId = new Map(products.map((product) => [product.id, product]));
  const changes: CartChanges = { unavailable: [], repriced: [] };
  for (const { productId, priceKurus } of seen) {
    const product = byId.get(productId);
    if (!product?.isAvailable) changes.unavailable.push(productId);
    else if (product.priceKurus !== priceKurus) changes.repriced.push(productId);
  }
  const changed = changes.unavailable.length + changes.repriced.length > 0;
  return changed ? changes : null;
}
