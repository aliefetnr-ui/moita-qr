"use client";

import { useState, type ReactNode } from "react";
import { saveCategory, saveProduct } from "@/app/admin/actions";
import { LIMITS } from "@/lib/limits";
import type { Category, Lang, Localized, Product } from "@/lib/types";
import { Modal } from "./modal";
import { PhotoField } from "./photo-field";
import { INPUT, PRIMARY_BUTTON, SECONDARY_BUTTON } from "./ui";
import { useAdminAction } from "./use-admin-action";

const LANG_LABELS: [Lang, string][] = [
  ["tr", "Türkçe"],
  ["en", "İngilizce"],
  ["ru", "Rusça"],
];

function text(form: FormData, name: string): string {
  return String(form.get(name) ?? "");
}

function localized(form: FormData, name: string): Localized {
  return {
    tr: text(form, `${name}.tr`),
    en: text(form, `${name}.en`),
    ru: text(form, `${name}.ru`),
  };
}

function toPriceInput(kurus: number): string {
  const lira = Math.floor(kurus / 100);
  const rest = kurus % 100;
  return rest === 0 ? `${lira}` : `${lira},${String(rest).padStart(2, "0")}`;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold">{label}</span>
      {children}
    </label>
  );
}

function NameFields({ value }: { value: Localized | undefined }) {
  return LANG_LABELS.map(([lang, label]) => (
    <Field key={lang} label={`Ad, ${label}${lang === "tr" ? " (zorunlu)" : ""}`}>
      <input
        name={`name.${lang}`}
        lang={lang}
        required={lang === "tr"}
        maxLength={LIMITS.nameLength}
        autoComplete="off"
        defaultValue={value?.[lang]}
        className={INPUT}
      />
    </Field>
  ));
}

function SortField({ value }: { value: number }) {
  return (
    <Field label="Sıra (küçük olan üstte)">
      <input
        name="sort"
        type="number"
        inputMode="numeric"
        required
        min={0}
        max={LIMITS.maxSort}
        step={1}
        defaultValue={value}
        className={INPUT}
      />
    </Field>
  );
}

function FormFooter({
  error,
  isPending,
  close,
}: {
  error: string;
  isPending: boolean;
  close: () => void;
}) {
  return (
    <>
      <p role="alert" className="text-danger">
        {error}
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={close} className={SECONDARY_BUTTON}>
          Vazgeç
        </button>
        <button type="submit" disabled={isPending} className={PRIMARY_BUTTON}>
          {isPending ? "Kaydediliyor…" : "Kaydet"}
        </button>
      </div>
    </>
  );
}

export function CategoryForm({
  category,
  nextSort,
  onClose,
}: {
  category: Category | null;
  nextSort: number;
  onClose: () => void;
}) {
  const { run, isPending, error } = useAdminAction();
  return (
    <Modal
      title={category ? "Kategoriyi düzenle" : "Kategori ekle"}
      onClose={onClose}
    >
      {(close) => (
        <form
          className="mt-4 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const input = {
              name: localized(form, "name"),
              sort: Number(text(form, "sort")),
            };
            run(() => saveCategory(category?.id ?? null, input), close);
          }}
        >
          <NameFields value={category?.name} />
          <SortField value={category?.sort ?? nextSort} />
          <FormFooter error={error} isPending={isPending} close={close} />
        </form>
      )}
    </Modal>
  );
}

export function ProductForm({
  product,
  categoryId,
  categories,
  nextSort,
  onClose,
}: {
  product: Product | null;
  categoryId: number;
  categories: Category[];
  nextSort: number;
  onClose: () => void;
}) {
  const { run, isPending, error } = useAdminAction();
  const [photo, setPhoto] = useState<Blob | null | undefined>(undefined);
  return (
    <Modal title={product ? "Ürünü düzenle" : "Ürün ekle"} onClose={onClose}>
      {(close) => (
        <form
          className="mt-4 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const input = {
              categoryId: Number(text(form, "categoryId")),
              name: localized(form, "name"),
              desc: localized(form, "desc"),
              priceTL: text(form, "price"),
              isAvailable: form.has("isAvailable"),
              sort: Number(text(form, "sort")),
            };
            run(() => saveProduct(product?.id ?? null, input, photo), close);
          }}
        >
          <PhotoField
            current={product?.imagePath ?? null}
            value={photo}
            onChange={setPhoto}
          />
          <NameFields value={product?.name} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Fiyat (TL)">
              <input
                name="price"
                inputMode="decimal"
                required
                autoComplete="off"
                placeholder="185 ya da 185,50"
                defaultValue={
                  product ? toPriceInput(product.priceKurus) : undefined
                }
                className={INPUT}
              />
            </Field>
            <SortField value={product?.sort ?? nextSort} />
          </div>
          <Field label="Kategori">
            <select
              name="categoryId"
              defaultValue={categoryId}
              className={INPUT}
            >
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name.tr}
                </option>
              ))}
            </select>
          </Field>
          {LANG_LABELS.map(([lang, label]) => (
            <Field key={lang} label={`Açıklama, ${label}`}>
              <textarea
                name={`desc.${lang}`}
                lang={lang}
                rows={2}
                maxLength={LIMITS.descLength}
                defaultValue={product?.desc[lang]}
                className={INPUT}
              />
            </Field>
          ))}
          <label className="flex min-h-11 items-center gap-3">
            <input
              name="isAvailable"
              type="checkbox"
              defaultChecked={product?.isAvailable ?? true}
              className="size-6 accent-harbor"
            />
            Satışta var
          </label>
          <FormFooter error={error} isPending={isPending} close={close} />
        </form>
      )}
    </Modal>
  );
}
