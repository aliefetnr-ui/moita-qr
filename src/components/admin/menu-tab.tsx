"use client";

import { useState } from "react";
import { deleteCategory, deleteProduct } from "@/app/admin/actions";
import { AvailabilitySwitch } from "@/components/availability-switch";
import { ProductPhoto } from "@/components/product-photo";
import { formatPrice } from "@/lib/i18n";
import type { Category, Menu, Product } from "@/lib/types";
import { Confirm } from "./confirm";
import { CategoryForm, ProductForm } from "./menu-forms";
import { CONTAINER, PRIMARY_BUTTON } from "./ui";

type OpenDialog =
  | { type: "category"; category: Category | null }
  | { type: "delete-category"; category: Category }
  | { type: "product"; product: Product | null; categoryId: number }
  | { type: "delete-product"; product: Product };

const TEXT_BUTTON =
  "min-h-11 min-w-10 rounded-full px-2 text-[0.9375rem] text-(--tone) underline underline-offset-4 hover:text-ink";

/** globals.css içindeki .tone-0 … .tone-4; müşteri menüsüyle aynı sırada. */
const TONES = 5;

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
      <div className={`${CONTAINER} py-6`}>
        <button
          type="button"
          onClick={() => setDialog({ type: "category", category: null })}
          className={PRIMARY_BUTTON}
        >
          Kategori ekle
        </button>
      </div>

      {categories.map((category, index) => (
        <section
          key={category.id}
          aria-labelledby={`category-${category.id}`}
          className={`tone-${index % TONES} bg-(--tint) pt-7 pb-8 last-of-type:pb-[calc(3rem+env(safe-area-inset-bottom))]`}
        >
          <div className={CONTAINER}>
            <div className="flex flex-wrap items-center justify-between gap-x-4">
              <h2
                id={`category-${category.id}`}
                className="min-w-0 font-serif text-[2.5rem] leading-tight font-medium break-words text-(--tone) italic"
              >
                {category.name.tr}
              </h2>
              <div className="-mx-2 flex">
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

            <ul className="mt-3 grid gap-2.5 empty:hidden md:grid-cols-2">
              {inCategory(category.id).map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isSweet={category.slug.startsWith("tatli")}
                  onEdit={() =>
                    setDialog({
                      type: "product",
                      product,
                      categoryId: category.id,
                    })
                  }
                  onDelete={() => setDialog({ type: "delete-product", product })}
                />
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
              className="mt-3.5 min-h-11 rounded-full bg-(--tone) px-5 font-semibold text-white hover:bg-ink"
            >
              Ürün ekle
            </button>
          </div>
        </section>
      ))}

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

function ProductCard({
  product,
  isSweet,
  onEdit,
  onDelete,
}: {
  product: Product;
  isSweet: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { name, isAvailable } = product;
  return (
    <li className="flex items-center gap-3 rounded-3xl bg-white p-3 [--photo-bg:var(--tint)] sm:gap-4">
      <ProductPhoto
        path={product.imagePath}
        isSweet={isSweet}
        className={`size-16 rounded-2xl sm:size-24 ${isAvailable ? "" : "opacity-50 grayscale"}`}
      />
      <div className="min-w-0 flex-1">
        <div
          className={`flex items-baseline justify-between gap-3 ${isAvailable ? "" : "text-muted"}`}
        >
          <h3 className="min-w-0 font-serif text-[1.375rem] leading-tight font-semibold break-words">
            {name.tr}
          </h3>
          <p className="shrink-0 font-semibold tabular-nums">
            {formatPrice(product.priceKurus, "tr")}
          </p>
        </div>
        <div className="-ml-2 flex flex-wrap items-center justify-between">
          <div className="flex">
            <button
              type="button"
              aria-label={`Düzenle: ${name.tr}`}
              onClick={onEdit}
              className={TEXT_BUTTON}
            >
              Düzenle
            </button>
            <button
              type="button"
              aria-label={`Sil: ${name.tr}`}
              onClick={onDelete}
              className={TEXT_BUTTON}
            >
              Sil
            </button>
          </div>
          <AvailabilitySwitch
            id={product.id}
            name={name.tr}
            isAvailable={isAvailable}
          />
        </div>
      </div>
    </li>
  );
}
