"use server";

import { getDataMode } from "@/lib/env";
import { AppError, type AppErrorCode } from "@/lib/errors";
import { getStore } from "@/lib/store";
import type { OrderStatus, SubmitRatingInput } from "@/lib/types";
import {
  isOrderId,
  isTableToken,
  parseSubmitRating,
} from "@/lib/validation";

export type SubmitRatingResult =
  | { status: "ok" }
  | { status: "error"; code: AppErrorCode | "UNKNOWN" };

/** Müşteri girişi yoktur; depo siparişin bu masaya ait olduğunu doğrular. */
export async function submitRating(
  request: SubmitRatingInput,
): Promise<SubmitRatingResult> {
  try {
    await getStore().submitRating(parseSubmitRating(request));
    return { status: "ok" };
  } catch (error) {
    if (error instanceof AppError) return { status: "error", code: error.code };
    console.error("Değerlendirme kaydedilemedi", error);
    return { status: "error", code: "UNKNOWN" };
  }
}

const NEXT_DEMO_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  new: "preparing",
  preparing: "ready",
  ready: "served",
};

/** Geçici: barista panosu gelince (4. adım) kaldırılacak. Gerçek modda çalışmaz. */
export async function advanceDemoOrder(
  token: string,
  orderId: string,
): Promise<OrderStatus | null> {
  if (getDataMode() !== "demo") return null;
  if (!isTableToken(token) || !isOrderId(orderId)) return null;
  const store = getStore();
  const order = await store.getOrderForTable(token, orderId);
  const next = order && NEXT_DEMO_STATUS[order.status];
  if (!next) return order?.status ?? null;
  return (await store.setOrderStatus(orderId, next)).status;
}
