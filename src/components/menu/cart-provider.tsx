"use client";

import {
  createContext,
  use,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  createCartStore,
  EMPTY_CART,
  type CartState,
  type CartStore,
} from "@/lib/cart-store";
import { fill, type Dictionary } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

/** Adı seçili dile çevrilmiş, sepetin ihtiyaç duyduğu kadar ürün bilgisi. */
export type CartProduct = {
  id: number;
  name: string;
  priceKurus: number;
  isAvailable: boolean;
};

export type CartLine = CartProduct & { qty: number };

type CartContextValue = {
  token: string;
  lang: Lang;
  dict: Dictionary;
  products: CartProduct[];
  store: CartStore;
  state: CartState;
  lines: CartLine[];
  /** Müşteri adet değiştirdikçe artar; kayıtlı sepet yüklenince artmaz. */
  changeCount: number;
  changeQty: (product: { id: number; name: string }, qty: number) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function useCart(): CartContextValue {
  const value = use(CartContext);
  if (!value) throw new Error("useCart, CartProvider içinde kullanılmalı.");
  return value;
}

const getServerState = () => EMPTY_CART;

export function CartProvider({
  token,
  lang,
  dict,
  products,
  children,
}: {
  token: string;
  lang: Lang;
  dict: Dictionary;
  products: CartProduct[];
  children: ReactNode;
}) {
  const [store] = useState(() => createCartStore(token));
  const state = useSyncExternalStore(
    store.subscribe,
    store.getState,
    getServerState,
  );
  const [changeCount, setChangeCount] = useState(0);
  const [announcement, setAnnouncement] = useState("");

  const value = useMemo<CartContextValue>(
    () => ({
      token,
      lang,
      dict,
      products,
      store,
      state,
      lines: products.flatMap((product) => {
        const qty = state.quantities[product.id];
        return qty && product.isAvailable ? [{ ...product, qty }] : [];
      }),
      changeCount,
      changeQty(product, qty) {
        setChangeCount((n) => n + 1);
        store.setQty(product.id, qty);
        setAnnouncement(fill(dict.inCart, { name: product.name, n: qty }));
      },
    }),
    [token, lang, dict, products, store, state, changeCount],
  );

  return (
    <CartContext value={value}>
      {children}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </CartContext>
  );
}
