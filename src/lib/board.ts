import type { Store } from "./store/types.ts";
import type { Order } from "./types.ts";

const CLOSED_WINDOW_MS = 2 * 60 * 60 * 1000;

export type BoardOrder = Omit<Order, "tableId" | "items"> & {
  items: { id: number; name: string; qty: number }[];
};

export type Board = {
  /** Sunucu saati; tabletin saati yanlış olsa da geçen süre doğru görünür. */
  now: number;
  active: BoardOrder[];
  closed: BoardOrder[];
};

export function toBoardOrder({ tableId: _, items, ...order }: Order): BoardOrder {
  return {
    ...order,
    items: items.map(({ id, nameSnapshot, qty }) => ({
      id,
      name: nameSnapshot,
      qty,
    })),
  };
}

export async function getBoard(store: Store): Promise<Board> {
  const now = Date.now();
  const [active, closed] = await Promise.all([
    store.listActiveOrders(),
    store.listClosedOrders(new Date(now - CLOSED_WINDOW_MS)),
  ]);
  return {
    now,
    active: active.map(toBoardOrder),
    closed: closed.map(toBoardOrder),
  };
}

/** Hiç dokunulmamış yeni sipariş. İptalden geri alınan sipariş uyarı vermez. */
export function isFreshOrder(
  order: Pick<Order, "status" | "createdAt" | "updatedAt">,
): boolean {
  return order.status === "new" && order.updatedAt === order.createdAt;
}
