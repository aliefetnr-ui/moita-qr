import type { OrderStatus } from "./types.ts";

const NEXT_STATUSES: Record<OrderStatus, readonly OrderStatus[]> = {
  new: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["served"],
  // "Geri al": bir önceki durum
  served: ["ready"],
  cancelled: ["new"],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return NEXT_STATUSES[from].includes(to);
}
