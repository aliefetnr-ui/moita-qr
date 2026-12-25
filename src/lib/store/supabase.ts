import "server-only";
import { randomBytes } from "node:crypto";
import { createClient, type PostgrestError } from "@supabase/supabase-js";
import { AppError, type AppErrorCode } from "../errors.ts";
import { canTransition } from "../order-status.ts";
import { isUploadedPhoto } from "../photo.ts";
import { slugify } from "../slug.ts";
import type {
  CafeRatingSummary,
  CafeTable,
  Category,
  CategoryInput,
  Lang,
  Order,
  OrderStatus,
  Product,
  ProductInput,
  ProductRatingSummary,
  Rating,
} from "../types.ts";
import {
  parseCategoryInput,
  parsePhoto,
  parsePlaceOrder,
  parseProductInput,
  parseSubmitRating,
  parseTableCount,
} from "../validation.ts";
import type { Store } from "./types.ts";

type CategoryRow = {
  id: number;
  slug: string;
  name_tr: string;
  name_en: string;
  name_ru: string;
  sort: number;
};

type ProductRow = {
  id: number;
  category_id: number;
  name_tr: string;
  name_en: string;
  name_ru: string;
  desc_tr: string;
  desc_en: string;
  desc_ru: string;
  price_kurus: number;
  is_available: boolean;
  sort: number;
  image_path: string | null;
};

type TableRow = {
  id: number;
  number: number;
  token: string;
  is_active: boolean;
};

type OrderRow = {
  id: string;
  order_no: number;
  table_id: number;
  status: OrderStatus;
  note: string;
  total_kurus: number;
  lang: Lang;
  created_at: string;
  updated_at: string;
  cafe_tables: { number: number };
  order_items: {
    id: number;
    product_id: number | null;
    name_snapshot: string;
    unit_price_kurus: number;
    qty: number;
  }[];
};

type RatingRow = {
  id: number;
  order_id: string;
  cafe_score: number;
  comment: string;
  created_at: string;
  orders: { order_no: number };
  cafe_tables: { number: number };
  product_ratings: { product_id: number; score: number }[];
};

const ORDER_COLUMNS =
  "id, order_no, table_id, status, note, total_kurus, lang, created_at, updated_at, cafe_tables!inner(number), order_items(id, product_id, name_snapshot, unit_price_kurus, qty)";
const RATING_COLUMNS =
  "id, order_id, cafe_score, comment, created_at, orders!inner(order_no), cafe_tables!inner(number), product_ratings(product_id, score)";

const PHOTO_BUCKET = "urun-fotograflari";

const UNIQUE_VIOLATION = "23505";
const FOREIGN_KEY_VIOLATION = "23503";
/** Postgres 18, "on delete restrict" engelini ayrı bir kodla bildirir. */
const RESTRICT_VIOLATION = "23001";
const RAISED_EXCEPTION = "P0001";

/** Veritabanı fonksiyonlarının mesaj olarak fırlattığı kodlar. */
const RAISED_CODES: ReadonlySet<string> = new Set<AppErrorCode>([
  "INVALID_TABLE",
  "INVALID_INPUT",
  "EMPTY_ORDER",
  "TOO_MANY_OPEN_ORDERS",
  "NOT_FOUND",
  "NOT_RATEABLE",
  "ALREADY_RATED",
]);

function toCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    slug: row.slug,
    name: { tr: row.name_tr, en: row.name_en, ru: row.name_ru },
    sort: row.sort,
  };
}

function fromCategory({ name, sort }: CategoryInput) {
  return { name_tr: name.tr, name_en: name.en, name_ru: name.ru, sort };
}

function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    categoryId: row.category_id,
    name: { tr: row.name_tr, en: row.name_en, ru: row.name_ru },
    desc: { tr: row.desc_tr, en: row.desc_en, ru: row.desc_ru },
    priceKurus: row.price_kurus,
    isAvailable: row.is_available,
    sort: row.sort,
    imagePath: row.image_path,
  };
}

function fromProduct(input: ProductInput) {
  return {
    category_id: input.categoryId,
    name_tr: input.name.tr,
    name_en: input.name.en,
    name_ru: input.name.ru,
    desc_tr: input.desc.tr,
    desc_en: input.desc.en,
    desc_ru: input.desc.ru,
    price_kurus: input.priceKurus,
    is_available: input.isAvailable,
    sort: input.sort,
  };
}

function toTable(row: TableRow): CafeTable {
  return {
    id: row.id,
    number: row.number,
    token: row.token,
    isActive: row.is_active,
  };
}

function toOrder(row: OrderRow): Order {
  return {
    id: row.id,
    orderNo: row.order_no,
    tableId: row.table_id,
    tableNumber: row.cafe_tables.number,
    status: row.status,
    note: row.note,
    totalKurus: row.total_kurus,
    lang: row.lang,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    items: row.order_items
      .toSorted((a, b) => a.id - b.id)
      .map((item) => ({
        id: item.id,
        productId: item.product_id,
        nameSnapshot: item.name_snapshot,
        unitPriceKurus: item.unit_price_kurus,
        qty: item.qty,
      })),
  };
}

function toRating(row: RatingRow): Rating {
  return {
    id: row.id,
    orderId: row.order_id,
    orderNo: row.orders.order_no,
    tableNumber: row.cafe_tables.number,
    cafeScore: row.cafe_score,
    comment: row.comment,
    createdAt: new Date(row.created_at).toISOString(),
    products: row.product_ratings.map(({ product_id, score }) => ({
      productId: product_id,
      score,
    })),
  };
}

type Result = { data: unknown; error: PostgrestError | null };

/** Beklenen hataları AppError'a çevirir, kalanları olduğu gibi yükseltir. */
function unwrap<T>({ data, error }: Result): T {
  if (error) {
    if (error.code === RAISED_EXCEPTION && RAISED_CODES.has(error.message)) {
      throw new AppError(error.message as AppErrorCode);
    }
    throw new Error(`Supabase: ${error.code} ${error.message}`, {
      cause: error,
    });
  }
  return data as T;
}

function unwrapRow<T>(result: Result): T {
  const row = unwrap<T | null>(result);
  if (row === null) throw new AppError("NOT_FOUND");
  return row;
}

export function createSupabaseStore(url: string, secretKey: string): Store {
  const db = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      // Sipariş ve menü her istekte veritabanından okunur.
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
    },
  });

  async function getOrder(id: string): Promise<Order> {
    return toOrder(
      unwrapRow<OrderRow>(
        await db
          .from("orders")
          .select(ORDER_COLUMNS)
          .eq("id", id)
          .maybeSingle(),
      ),
    );
  }

  async function listTables(): Promise<CafeTable[]> {
    return unwrap<TableRow[]>(
      await db.from("cafe_tables").select().order("number"),
    ).map(toTable);
  }

  async function getRatingForOrder(orderId: string): Promise<Rating | null> {
    const row = unwrap<RatingRow | null>(
      await db
        .from("ratings")
        .select(RATING_COLUMNS)
        .eq("order_id", orderId)
        .maybeSingle(),
    );
    return row && toRating(row);
  }

  const photos = db.storage.from(PHOTO_BUCKET);

  async function savePhoto(bytes: Uint8Array): Promise<string> {
    const name = `${randomBytes(12).toString("hex")}.jpg`;
    const { error } = await photos.upload(name, bytes, {
      contentType: "image/jpeg",
    });
    if (error) throw new Error("Fotoğraf yüklenemedi", { cause: error });
    return name;
  }

  /** Dosya silinemezse iş yarıda kalmaz; menüde görünmeyen bir dosya artar. */
  async function removePhoto(path: string | null | undefined) {
    if (!path || !isUploadedPhoto(path)) return;
    const { error } = await photos.remove([path]);
    if (error) console.error("Eski fotoğraf silinemedi", error);
  }

  /** Önce dosya, sonra satır yazılır; satır yazılamazsa dosya geri alınır. */
  async function writeProduct(
    photo: Uint8Array | null | undefined,
    write: (image: { image_path?: string | null }) => Promise<Product>,
  ): Promise<Product> {
    if (!photo) return write(photo === null ? { image_path: null } : {});
    const name = await savePhoto(photo);
    try {
      return await write({ image_path: name });
    } catch (error) {
      await removePhoto(name);
      throw error;
    }
  }

  return {
    async getMenu() {
      const [categories, products] = await Promise.all([
        db.from("categories").select().order("sort").order("id"),
        db.from("products").select().order("sort").order("id"),
      ]);
      return {
        categories: unwrap<CategoryRow[]>(categories).map(toCategory),
        products: unwrap<ProductRow[]>(products).map(toProduct),
      };
    },

    async getTableByToken(token) {
      const row = unwrap<TableRow | null>(
        await db
          .from("cafe_tables")
          .select()
          .eq("token", token)
          .eq("is_active", true)
          .maybeSingle(),
      );
      return row && toTable(row);
    },

    async placeOrder(rawInput) {
      const input = parsePlaceOrder(rawInput);
      const id = unwrap<string>(
        await db.rpc("place_order", {
          p_token: input.token,
          p_items: input.items,
          p_note: input.note,
          p_lang: input.lang,
          p_client_key: input.clientKey,
        }),
      );
      return getOrder(id);
    },

    async getOrderByClientKey(token, clientKey) {
      const row = unwrap<OrderRow | null>(
        await db
          .from("orders")
          .select(ORDER_COLUMNS)
          .eq("client_key", clientKey)
          .eq("cafe_tables.token", token)
          .eq("cafe_tables.is_active", true)
          .maybeSingle(),
      );
      return row && toOrder(row);
    },

    async getOrderForTable(token, orderId) {
      const row = unwrap<OrderRow | null>(
        await db
          .from("orders")
          .select(ORDER_COLUMNS)
          .eq("id", orderId)
          .eq("cafe_tables.token", token)
          .eq("cafe_tables.is_active", true)
          .maybeSingle(),
      );
      return row && toOrder(row);
    },

    getRatingForOrder,

    async submitRating(rawInput) {
      const input = parseSubmitRating(rawInput);
      unwrap(
        await db.rpc("submit_rating", {
          p_token: input.token,
          p_order_id: input.orderId,
          p_cafe_score: input.cafeScore,
          p_comment: input.comment,
          p_products: input.products,
        }),
      );
      const rating = await getRatingForOrder(input.orderId);
      if (!rating) throw new AppError("NOT_FOUND");
      return rating;
    },

    async listActiveOrders() {
      return unwrap<OrderRow[]>(
        await db
          .from("orders")
          .select(ORDER_COLUMNS)
          .in("status", ["new", "preparing", "ready"])
          .order("order_no"),
      ).map(toOrder);
    },

    async listClosedOrders(since) {
      return unwrap<OrderRow[]>(
        await db
          .from("orders")
          .select(ORDER_COLUMNS)
          .in("status", ["served", "cancelled"])
          .gte("updated_at", since.toISOString())
          .order("updated_at", { ascending: false }),
      ).map(toOrder);
    },

    async setOrderStatus(orderId, { from, to }) {
      if (!canTransition(from, to)) {
        throw new AppError("INVALID_TRANSITION", `${from} > ${to}`);
      }
      // Koşullu güncelleme: iki baristadan yalnızca biri satırı değiştirebilir.
      const row = unwrap<OrderRow | null>(
        await db
          .from("orders")
          .update({ status: to })
          .eq("id", orderId)
          .eq("status", from)
          .select(ORDER_COLUMNS)
          .maybeSingle(),
      );
      if (row) return toOrder(row);
      await getOrder(orderId);
      throw new AppError("STATUS_CONFLICT");
    },

    async reserveLoginAttempt(ip) {
      return unwrap<number | null>(
        await db.rpc("reserve_login_attempt", { p_ip: ip }),
      );
    },

    async releaseLoginAttempt(id) {
      unwrap(await db.from("login_attempts").delete().eq("id", id));
    },

    async createCategory(rawInput) {
      const input = parseCategoryInput(rawInput);
      const base = slugify(input.name.tr);
      for (let n = 1; ; n++) {
        const result = await db
          .from("categories")
          .insert({
            ...fromCategory(input),
            slug: n === 1 ? base : `${base}-${n}`,
          })
          .select()
          .single();
        if (result.error?.code === UNIQUE_VIOLATION && n < 50) continue;
        return toCategory(unwrap<CategoryRow>(result));
      }
    },

    async updateCategory(id, rawInput) {
      const input = parseCategoryInput(rawInput);
      return toCategory(
        unwrapRow<CategoryRow>(
          await db
            .from("categories")
            .update(fromCategory(input))
            .eq("id", id)
            .select()
            .maybeSingle(),
        ),
      );
    },

    async deleteCategory(id) {
      const result = await db
        .from("categories")
        .delete()
        .eq("id", id)
        .select()
        .maybeSingle();
      const code = result.error?.code;
      if (code === FOREIGN_KEY_VIOLATION || code === RESTRICT_VIOLATION) {
        throw new AppError("CATEGORY_NOT_EMPTY");
      }
      unwrapRow(result);
    },

    async createProduct(rawInput, rawPhoto) {
      const input = parseProductInput(rawInput);
      return writeProduct(parsePhoto(rawPhoto), async (image) => {
        const result = await db
          .from("products")
          .insert({ ...fromProduct(input), ...image })
          .select()
          .single();
        if (result.error?.code === FOREIGN_KEY_VIOLATION) {
          throw new AppError("NOT_FOUND");
        }
        return toProduct(unwrap<ProductRow>(result));
      });
    },

    async updateProduct(id, rawInput, rawPhoto) {
      const input = parseProductInput(rawInput);
      const photo = parsePhoto(rawPhoto);
      const old =
        photo === undefined
          ? null
          : unwrapRow<{ image_path: string | null }>(
              await db
                .from("products")
                .select("image_path")
                .eq("id", id)
                .maybeSingle(),
            );
      const product = await writeProduct(photo, async (image) => {
        const result = await db
          .from("products")
          .update({ ...fromProduct(input), ...image })
          .eq("id", id)
          .select()
          .maybeSingle();
        if (result.error?.code === FOREIGN_KEY_VIOLATION) {
          throw new AppError("NOT_FOUND");
        }
        return toProduct(unwrapRow<ProductRow>(result));
      });
      await removePhoto(old?.image_path);
      return product;
    },

    async setProductAvailability(id, isAvailable) {
      return toProduct(
        unwrapRow<ProductRow>(
          await db
            .from("products")
            .update({ is_available: isAvailable })
            .eq("id", id)
            .select()
            .maybeSingle(),
        ),
      );
    },

    async deleteProduct(id) {
      const row = unwrapRow<ProductRow>(
        await db.from("products").delete().eq("id", id).select().maybeSingle(),
      );
      await removePhoto(row.image_path);
    },

    async getPhoto(name) {
      const { data, error } = await photos.download(name);
      if (data) return new Uint8Array(await data.arrayBuffer());
      console.error("Fotoğraf okunamadı", error);
      return null;
    },

    listTables,

    async setTableCount(rawCount) {
      const count = parseTableCount(rawCount);
      const numbers = Array.from({ length: count }, (_, i) => ({
        number: i + 1,
      }));
      // Her adım tekrar çalıştırılabilir; yarıda kalırsa yeniden kaydetmek yeter.
      unwrap(
        await db
          .from("cafe_tables")
          .upsert(numbers, { onConflict: "number", ignoreDuplicates: true }),
      );
      unwrap(
        await db
          .from("cafe_tables")
          .update({ is_active: true })
          .lte("number", count)
          .eq("is_active", false),
      );
      unwrap(
        await db
          .from("cafe_tables")
          .update({ is_active: false })
          .gt("number", count)
          .eq("is_active", true),
      );
      return listTables();
    },

    async renewTableToken(id) {
      return toTable(
        unwrapRow<TableRow>(
          await db
            .from("cafe_tables")
            .update({ token: randomBytes(8).toString("hex") })
            .eq("id", id)
            .select()
            .maybeSingle(),
        ),
      );
    },

    async getProductRatingSummary() {
      return unwrap<
        { product_id: number; average: number; count: number }[]
      >(await db.rpc("product_rating_summary")).map(
        ({ product_id, average, count }): ProductRatingSummary => ({
          productId: product_id,
          average,
          count,
        }),
      );
    },

    async getCafeRatingSummary() {
      const [summary] = unwrap<CafeRatingSummary[]>(
        await db.rpc("cafe_rating_summary"),
      );
      return summary ?? { average: null, count: 0 };
    },

    async listRatings(limit) {
      return unwrap<RatingRow[]>(
        await db
          .from("ratings")
          .select(RATING_COLUMNS)
          .order("id", { ascending: false })
          .limit(limit),
      ).map(toRating);
    },
  };
}
