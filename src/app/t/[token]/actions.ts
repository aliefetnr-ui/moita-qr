"use server";

import { refresh } from "next/cache";
import { findCartChanges, type CartChanges } from "@/lib/cart-check";
import { AppError, type AppErrorCode } from "@/lib/errors";
import { getLang } from "@/lib/lang";
import { getStore } from "@/lib/store";
import { parsePlaceOrder } from "@/lib/validation";

export type SubmitOrderRequest = {
  token: string;
  clientKey: string;
  note: string;
  /** Fiyat yalnızca "ekranda gördüğün fiyat hâlâ geçerli mi" kontrolü içindir. */
  items: { productId: number; qty: number; priceKurus: number }[];
};

export type SubmitOrderResult =
  | { status: "ok"; order: { id: string; no: number } }
  | { status: "changed"; changes: CartChanges }
  | { status: "error"; code: AppErrorCode | "UNKNOWN" };

/** Müşteri girişi yoktur; yetki, tahmin edilemeyen masa token'ıdır. */
export async function submitOrder(
  request: SubmitOrderRequest,
): Promise<SubmitOrderResult> {
  try {
    const lang = await getLang();
    const input = parsePlaceOrder({ ...request, lang });
    const store = getStore();
    const [table, menu, existing] = await Promise.all([
      store.getTableByToken(input.token),
      store.getMenu(),
      store.getOrderByClientKey(input.token, input.clientKey),
    ]);
    if (!table) throw new AppError("INVALID_TABLE");

    // Önceki gönderim ulaşmış, yanıtı kaybolmuş.
    if (existing) {
      return {
        status: "ok",
        order: { id: existing.id, no: existing.orderNo },
      };
    }

    const changes = findCartChanges(menu.products, request.items);
    if (changes) {
      refresh();
      return { status: "changed", changes };
    }

    const order = await store.placeOrder(input);
    return { status: "ok", order: { id: order.id, no: order.orderNo } };
  } catch (error) {
    if (error instanceof AppError) return { status: "error", code: error.code };
    console.error("Sipariş kaydedilemedi", error);
    return { status: "error", code: "UNKNOWN" };
  }
}
