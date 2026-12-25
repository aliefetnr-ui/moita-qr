"use server";

import { AppError, type AppErrorCode } from "@/lib/errors";
import { getStore } from "@/lib/store";
import type { SubmitRatingInput } from "@/lib/types";
import { parseSubmitRating } from "@/lib/validation";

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
