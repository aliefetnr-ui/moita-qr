import { LIMITS } from "./limits.ts";
import { isOrderId, isUuid } from "./validation.ts";

export type RecentOrder = { id: string; no: number };

export type CartState = {
  /** Ürün kimliği → adet */
  quantities: Readonly<Record<string, number>>;
  note: string;
  /**
   * Bu sepetin gönderim anahtarı. Yanıtı kaybolan gönderim tekrarlanınca aynı kalır,
   * sepet değişince silinir; değişen sepet yeni bir sipariştir.
   */
  clientKey: string | null;
  /** Yeniden eskiye */
  orders: readonly RecentOrder[];
};

export const EMPTY_CART: CartState = {
  quantities: {},
  note: "",
  clientKey: null,
  orders: [],
};

const RECENT_ORDER_COUNT = 3;

/** crypto.randomUUID yalnızca https'te var; yerel ağdaki http denemelerinde de çalışsın. */
function createUuid(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

/** Saklanan veri bozuk ya da eski olabilir; geçerli kısımları alınır. */
export function parseCartState(raw: string | null): CartState {
  let data: Record<string, unknown> | null;
  try {
    data = JSON.parse(raw ?? "null");
  } catch {
    return EMPTY_CART;
  }
  if (typeof data !== "object" || data === null) return EMPTY_CART;

  const quantities = Object.entries(data.quantities ?? {}).filter(
    ([id, qty]) =>
      /^\d+$/.test(id) &&
      Number.isInteger(qty) &&
      qty >= 1 &&
      qty <= LIMITS.qtyPerLine,
  );
  const orders = Array.isArray(data.orders) ? data.orders : [];
  return {
    quantities: Object.fromEntries(quantities),
    note:
      typeof data.note === "string"
        ? data.note.slice(0, LIMITS.noteLength)
        : "",
    clientKey: isUuid(data.clientKey) ? data.clientKey : null,
    orders: orders
      .filter((o) => isOrderId(o?.id) && Number.isInteger(o.no))
      .map((o): RecentOrder => ({ id: o.id, no: o.no })),
  };
}

export type CartStore = ReturnType<typeof createCartStore>;

/**
 * Masaya ait sepet. localStorage kapalıysa (gizli mod) sepet bellekte çalışır.
 * React'e useSyncExternalStore ile bağlanır.
 */
export function createCartStore(token: string) {
  const key = `moita:v1:${token}`;
  const listeners = new Set<() => void>();
  let state: CartState | null = null;

  function read(): CartState {
    try {
      return parseCartState(localStorage.getItem(key));
    } catch {
      return EMPTY_CART;
    }
  }

  const getState = (): CartState => (state ??= read());

  function setState(next: CartState) {
    state = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Kaydedilemezse sepet bu sekmede yaşamaya devam eder.
    }
    for (const listener of listeners) listener();
  }

  function onStorage(event: StorageEvent) {
    if (event.key !== key && event.key !== null) return;
    state = null;
    for (const listener of listeners) listener();
  }

  return {
    getState,

    subscribe(listener: () => void) {
      if (listeners.size === 0) window.addEventListener("storage", onStorage);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          window.removeEventListener("storage", onStorage);
        }
      };
    },

    setQty(productId: number, qty: number) {
      const { [productId]: _previous, ...rest } = getState().quantities;
      const next = Math.min(qty, LIMITS.qtyPerLine);
      setState({
        ...getState(),
        clientKey: null,
        quantities: next > 0 ? { ...rest, [productId]: next } : rest,
      });
    },

    removeProducts(productIds: number[]) {
      const removed = new Set(productIds.map(String));
      setState({
        ...getState(),
        clientKey: null,
        quantities: Object.fromEntries(
          Object.entries(getState().quantities).filter(
            ([id]) => !removed.has(id),
          ),
        ),
      });
    },

    setNote(note: string) {
      setState({ ...getState(), clientKey: null, note });
    },

    ensureClientKey(): string {
      const clientKey = getState().clientKey ?? createUuid();
      setState({ ...getState(), clientKey });
      return clientKey;
    },

    completeOrder(order: RecentOrder) {
      setState({
        quantities: {},
        note: "",
        clientKey: null,
        orders: [order, ...getState().orders].slice(0, RECENT_ORDER_COUNT),
      });
    },
  };
}
