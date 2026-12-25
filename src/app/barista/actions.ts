"use server";

import { refresh } from "next/cache";
import { hasRole } from "@/lib/auth/current";
import { toBoardOrder, type BoardOrder } from "@/lib/board";
import { AppError, type AppErrorCode } from "@/lib/errors";
import { getStore } from "@/lib/store";
import type { StatusChange } from "@/lib/types";
import { isOrderId, isOrderStatus, parseId } from "@/lib/validation";

export type ChangeStatusResult =
  | { status: "ok"; order: BoardOrder }
  | { status: "unauthorized" }
  | { status: "error"; code: AppErrorCode | "UNKNOWN" };

/** Sipariş durumunu değiştirebilen tek sunucu işlemi. */
export async function changeOrderStatus(
  orderId: string,
  change: StatusChange,
): Promise<ChangeStatusResult> {
  if (!(await hasRole("staff"))) return { status: "unauthorized" };
  if (
    !isOrderId(orderId) ||
    !isOrderStatus(change?.from) ||
    !isOrderStatus(change.to)
  ) {
    return { status: "error", code: "INVALID_INPUT" };
  }
  try {
    const { from, to } = change;
    const order = await getStore().setOrderStatus(orderId, { from, to });
    return { status: "ok", order: toBoardOrder(order) };
  } catch (error) {
    if (error instanceof AppError) return { status: "error", code: error.code };
    console.error("Sipariş durumu değiştirilemedi", error);
    return { status: "error", code: "UNKNOWN" };
  }
}

/** Barista da kullanabilir; menüdeki diğer değişiklikler yöneticiye özeldir. */
export async function setProductAvailability(
  productId: number,
  isAvailable: boolean,
): Promise<"ok" | "unauthorized" | "failed"> {
  if (!(await hasRole("staff"))) return "unauthorized";
  if (typeof isAvailable !== "boolean") return "failed";
  try {
    await getStore().setProductAvailability(parseId(productId), isAvailable);
    refresh();
    return "ok";
  } catch (error) {
    if (!(error instanceof AppError)) {
      console.error("Ürün durumu değiştirilemedi", error);
    }
    return "failed";
  }
}
