import { AppError } from "./errors.ts";
import { LIMITS } from "./limits.ts";
import {
  LANGS,
  ORDER_STATUSES,
  type CategoryInput,
  type Lang,
  type Localized,
  type OrderLineInput,
  type OrderStatus,
  type PhotoChange,
  type PlaceOrderInput,
  type ProductInput,
  type ProductScore,
  type SubmitRatingInput,
} from "./types.ts";

// Girdiler istemciden geldiği için hepsi `unknown` kabul edilir.

const TOKEN = /^(?:[0-9a-f]{16}|demo-masa-[1-9]\d{0,2})$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function fail(detail: string): never {
  throw new AppError("INVALID_INPUT", detail);
}

function asRecord(value: unknown, field: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    fail(field);
  }
  return value as Record<string, unknown>;
}

export function parseInteger(
  value: unknown,
  min: number,
  max: number,
  field: string,
): number {
  if (!Number.isInteger(value)) fail(field);
  const n = value as number;
  if (n < min || n > max) fail(field);
  return n;
}

export function parseId(value: unknown, field = "id"): number {
  return parseInteger(value, 1, Number.MAX_SAFE_INTEGER, field);
}

function parseText(value: unknown, max: number, field: string): string {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") fail(field);
  // Postgres metin alanları NUL karakterini kabul etmez.
  const text = value.replaceAll("\0", "").trim();
  if (text.length > max) fail(field);
  return text;
}

export function isTableToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN.test(value);
}

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

export const isOrderId = isUuid;

export function isLang(value: unknown): value is Lang {
  return LANGS.some((lang) => lang === value);
}

export function isOrderStatus(value: unknown): value is OrderStatus {
  return ORDER_STATUSES.some((status) => status === value);
}

/** Aynı ürünün satırlarını birleştirir; adet sınırı birleşmiş satıra uygulanır. */
export function parseOrderLines(value: unknown): OrderLineInput[] {
  if (!Array.isArray(value)) fail("items");
  if (value.length === 0) throw new AppError("EMPTY_ORDER");
  if (value.length > LIMITS.linesPerOrder) fail("items");

  const quantities = new Map<number, number>();
  for (const raw of value) {
    const line = asRecord(raw, "items");
    const productId = parseId(line.productId, "productId");
    const qty = parseInteger(line.qty, 1, LIMITS.qtyPerLine, "qty");
    const total = (quantities.get(productId) ?? 0) + qty;
    if (total > LIMITS.qtyPerLine) fail("qty");
    quantities.set(productId, total);
  }
  return Array.from(quantities, ([productId, qty]) => ({ productId, qty }));
}

export function parsePlaceOrder(value: unknown): PlaceOrderInput {
  const input = asRecord(value, "order");
  if (!isTableToken(input.token)) throw new AppError("INVALID_TABLE");
  if (!isLang(input.lang)) fail("lang");
  if (!isUuid(input.clientKey)) fail("clientKey");
  return {
    token: input.token,
    items: parseOrderLines(input.items),
    note: parseText(input.note, LIMITS.noteLength, "note"),
    lang: input.lang,
    clientKey: input.clientKey.toLowerCase(),
  };
}

function parseScore(value: unknown): number {
  return parseInteger(value, 1, 5, "score");
}

export function parseSubmitRating(value: unknown): SubmitRatingInput {
  const input = asRecord(value, "rating");
  if (!isTableToken(input.token)) throw new AppError("INVALID_TABLE");
  if (!isOrderId(input.orderId)) throw new AppError("NOT_FOUND");
  if (!Array.isArray(input.products)) fail("products");
  if (input.products.length > LIMITS.linesPerOrder) fail("products");

  const seen = new Set<number>();
  const products = input.products.map((raw): ProductScore => {
    const line = asRecord(raw, "products");
    const productId = parseId(line.productId, "productId");
    if (seen.has(productId)) fail("products");
    seen.add(productId);
    return { productId, score: parseScore(line.score) };
  });
  return {
    token: input.token,
    orderId: input.orderId,
    cafeScore: parseScore(input.cafeScore),
    comment: parseText(input.comment, LIMITS.commentLength, "comment"),
    products,
  };
}

function parseLocalized(
  value: unknown,
  max: number,
  field: string,
  required: boolean,
): Localized {
  const input = asRecord(value, field);
  const result: Localized = {
    tr: parseText(input.tr, max, `${field}.tr`),
    en: parseText(input.en, max, `${field}.en`),
    ru: parseText(input.ru, max, `${field}.ru`),
  };
  if (required && result.tr === "") fail(`${field}.tr`);
  return result;
}

export function parseCategoryInput(value: unknown): CategoryInput {
  const input = asRecord(value, "category");
  return {
    name: parseLocalized(input.name, LIMITS.nameLength, "name", true),
    sort: parseInteger(input.sort, 0, LIMITS.maxSort, "sort"),
  };
}

export function parseProductInput(value: unknown): ProductInput {
  const input = asRecord(value, "product");
  if (typeof input.isAvailable !== "boolean") fail("isAvailable");
  return {
    categoryId: parseId(input.categoryId, "categoryId"),
    name: parseLocalized(input.name, LIMITS.nameLength, "name", true),
    desc: parseLocalized(input.desc, LIMITS.descLength, "desc", false),
    priceKurus: parseInteger(
      input.priceKurus,
      0,
      LIMITS.maxPriceKurus,
      "priceKurus",
    ),
    isAvailable: input.isAvailable,
    sort: parseInteger(input.sort, 0, LIMITS.maxSort, "sort"),
  };
}

/** Uzantıya ya da bildirilen türe güvenilmez; dosyanın kendisi JPEG olmalı. */
export function parsePhoto(value: unknown): PhotoChange {
  if (value === undefined || value === null) return value;
  if (!(value instanceof Uint8Array)) fail("photo");
  const isJpeg = value[0] === 0xff && value[1] === 0xd8 && value[2] === 0xff;
  if (!isJpeg || value.length > LIMITS.photoBytes) fail("photo");
  return value;
}

export function parseTableCount(value: unknown): number {
  return parseInteger(value, 1, LIMITS.maxTables, "tableCount");
}

/** "120", "120,50", "120.5" ve "1.250,00" biçimlerini kuruşa çevirir. */
export function parsePriceTL(value: string): number {
  let text = value.replace(/[₺\s]/g, "");
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(text)) {
    text = text.replaceAll(".", "");
  }
  const match = /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(text);
  if (!match) fail("price");
  const kurus = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  if (kurus > LIMITS.maxPriceKurus) fail("price");
  return kurus;
}
