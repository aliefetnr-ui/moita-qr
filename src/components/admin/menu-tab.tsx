"use client";

import { useState } from "react";
import { deleteCategory, deleteProduct } from "@/app/admin/actions";
import { AvailabilitySwitch } from "@/components/availability-switch";
import { ProductPhoto } from "@/components/product-photo";
import { formatPrice } from "@/lib/i18n";
import type { Category, Menu, Product } from "@/lib/types";
import { Confirm } from "./confirm";
import { CategoryForm, ProductForm } from "./menu-forms";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "./ui";

type OpenDialog =
  | { type: "category"; category: Category | null }
  | { type: "delete-category"; category: Category }
  | { type: "product"; product: Product | null; categoryId: number }
  | { type: "delete-product"; product: Product };

const TEXT_BUTTON =
  "min-h-11 min-w-10 rounded-full px-2.5 text-harbor underline underline-offset-4 hover:text-ink";

function nextSort(rows: { sort: number }[]): number {
  return Math.max(0, ...rows.map((row) => row.sort)) + 10;
}

export function MenuTab({ categories, products }: Menu) {
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const close = () => setDialog(null);
  const inCategory = (id: number) =>
    products.filter((product) => product.categoryId === id);

  return (
    <>
      <button
        type="button"
        onClick={() => setDialog({ type: "category", category: null })}
        className={PRIMARY_BUTTON}
      >
        Kategori ekle
      </button>

      {categories.map((category) => {
        const rows = inCategory(category.id);
        return (
          <section
            key={category.id}
            aria-labelledby={`category-${category.id}`}
            className="mt-10"
          >
            <div className="flex flex-wrap items-center justify-between gap-x-4 border-b-2 border-ink pb-1">
              <h2
                id={`category-${category.id}`}
                className="min-w-0 font-serif text-3xl font-medium break-words text-harbor italic"
              >
                {category.name.tr}
              </h2>
              <div className="-mx-2.5 flex">
                <button
                  type="button"
                  aria-label={`Düzenle: ${category.name.tr} kategorisi`}
                  onClick={() => setDialog({ type: "category", category })}
                  className={TEXT_BUTTON}
                >
                  Düzenle
                </button>
                <button
                  type="button"
                  aria-label={`Sil: ${category.name.tr} kategorisi`}
                  onClick={() =>
                    setDialog({ type: "delete-category", category })
                  }
                  className={TEXT_BUTTON}
                >
                  Sil
                </button>
              </div>
            </div>

            <ul className="divide-y divide-line">
              {rows.map((product) => (
                <li
                  key={product.id}
                  className="flex items-center gap-3 py-2"
                >
                  <ProductPhoto
                    path={product.imagePath}
                    className="size-14 rounded-xl"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-serif text-xl leading-tight font-semibold break-words">
                      {product.name.tr}
                    </h3>
                    <div className="flex flex-wrap items-center">
                      <span className="mr-2 tabular-nums">
                        {formatPrice(product.priceKurus, "tr")}
                      </span>
                      <button
                        type="button"
                        aria-label={`Düzenle: ${product.name.tr}`}
                        onClick={() =>
                          setDialog({
                            type: "product",
                            product,
                            categoryId: category.id,
                          })
                        }
                        className={TEXT_BUTTON}
                      >
                        Düzenle
                      </button>
                      <button
                        type="button"
                        aria-label={`Sil: ${product.name.tr}`}
                        onClick={() =>
                          setDialog({ type: "delete-product", product })
                        }
                        className={TEXT_BUTTON}
                      >
                        Sil
                      </button>
                    </div>
                  </div>
                  <AvailabilitySwitch
                    id={product.id}
                    name={product.name.tr}
                    isAvailable={product.isAvailable}
                  />
                </li>
              ))}
            </ul>
            <button
              type="button"
              aria-label={`${category.name.tr} kategorisine ürün ekle`}
              onClick={() =>
                setDialog({
                  type: "product",
                  product: null,
                  categoryId: category.id,
                })
              }
              className={`${SECONDARY_BUTTON} mt-3`}
            >
              Ürün ekle
            </button>
          </section>
        );
      })}

      {dialog?.type === "category" ? (
        <CategoryForm
          category={dialog.category}
          nextSort={nextSort(categories)}
          onClose={close}
        />
      ) : null}
      {dialog?.type === "product" ? (
        <ProductForm
          product={dialog.product}
          categoryId={dialog.categoryId}
          categories={categories}
          nextSort={nextSort(inCategory(dialog.categoryId))}
          onClose={close}
        />
      ) : null}
      {dialog?.type === "delete-category" ? (
        <Confirm
          title={`${dialog.category.name.tr} silinsin mi?`}
          confirmLabel="Kategoriyi sil"
          action={() => deleteCategory(dialog.category.id)}
          onClose={close}
        >
          <p>İçinde ürün olan kategori silinmez.</p>
        </Confirm>
      ) : null}
      {dialog?.type === "delete-product" ? (
        <Confirm
          title={`${dialog.product.name.tr} silinsin mi?`}
          confirmLabel="Ürünü sil"
          action={() => deleteProduct(dialog.product.id)}
          onClose={close}
        >
          <p>Bu ürüne verilen puanlar da silinir. Eski siparişler kalır.</p>
          <p>Ürün geçici olarak bittiyse silme, “Şu an yok” yap.</p>
        </Confirm>
      ) : null}
    </>
  );
}
