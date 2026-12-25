"use server";

import { refresh } from "next/cache";
import { hasRole } from "@/lib/auth/current";
import { AppError, type AppErrorCode } from "@/lib/errors";
import { getStore } from "@/lib/store";
import type { Store } from "@/lib/store/types";
import type { CategoryInput, ProductInput } from "@/lib/types";
import { parseId, parsePriceTL } from "@/lib/validation";

export type AdminResult =
  | { status: "ok" }
  | { status: "unauthorized" }
  | { status: "error"; code: AppErrorCode | "UNKNOWN"; field?: string };

export type ProductFormInput = Omit<ProductInput, "priceKurus"> & {
  priceTL: string;
};

/** Bu dosyadaki her işlem buradan geçer: önce yetki, sonra iş. */
async function asAdmin(
  task: (store: Store) => Promise<unknown>,
): Promise<AdminResult> {
  if (!(await hasRole("admin"))) return { status: "unauthorized" };
  try {
    await task(getStore());
    refresh();
    return { status: "ok" };
  } catch (error) {
    if (error instanceof AppError) {
      return { status: "error", code: error.code, field: error.detail };
    }
    console.error("Yönetim işlemi başarısız", error);
    return { status: "error", code: "UNKNOWN" };
  }
}

export async function saveCategory(id: number | null, input: CategoryInput) {
  return asAdmin((store) =>
    id === null
      ? store.createCategory(input)
      : store.updateCategory(parseId(id), input),
  );
}

export async function deleteCategory(id: number) {
  return asAdmin((store) => store.deleteCategory(parseId(id)));
}

/** `photo`: undefined değişmez, null kaldırır. */
export async function saveProduct(
  id: number | null,
  input: ProductFormInput,
  photo?: Blob | null,
) {
  return asAdmin(async (store) => {
    const { priceTL, ...rest } = input;
    const product = { ...rest, priceKurus: parsePriceTL(String(priceTL)) };
    const bytes =
      photo instanceof Blob ? new Uint8Array(await photo.arrayBuffer()) : photo;
    return id === null
      ? store.createProduct(product, bytes)
      : store.updateProduct(parseId(id), product, bytes);
  });
}

export async function deleteProduct(id: number) {
  return asAdmin((store) => store.deleteProduct(parseId(id)));
}

export async function setTableCount(count: number) {
  return asAdmin((store) => store.setTableCount(count));
}

export async function renewTableToken(id: number) {
  return asAdmin((store) => store.renewTableToken(parseId(id)));
}
