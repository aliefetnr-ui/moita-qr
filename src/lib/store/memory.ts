import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { AppError } from "../errors.ts";
import { LIMITS } from "../limits.ts";
import { canTransition } from "../order-status.ts";
import { SAMPLE_MENU, SAMPLE_PHOTOS } from "../sample-menu.ts";
import { slugify } from "../slug.ts";
import type {
  CafeTable,
  Category,
  Order,
  OrderItem,
  Product,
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

const DEMO_TABLE_COUNT = 40;

function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function bySort<T extends { sort: number; id: number }>(a: T, b: T): number {
  return a.sort - b.sort || a.id - b.id;
}

function find<T extends { id: number | string }>(rows: T[], id: T["id"]): T {
  const row = rows.find((candidate) => candidate.id === id);
  if (!row) throw new AppError("NOT_FOUND");
  return row;
}

export function createMemoryStore(): Store {
  let lastId = 0;
  let lastOrderNo = 0;
  const nextId = () => ++lastId;

  const categories: Category[] = [];
  const products: Product[] = [];
  const tables: CafeTable[] = [];
  const orders: Order[] = [];
  const ratings: Rating[] = [];
  /** `${tableId}:${clientKey}` → sipariş */
  const ordersByKey = new Map<string, Order>();
  const photos = new Map<string, Uint8Array>();
  let loginAttempts: { id: number; ip: string; at: number }[] = [];

  function uniqueSlug(name: string): string {
    const base = slugify(name);
    let slug = base;
    for (let n = 2; categories.some((c) => c.slug === slug); n++) {
      slug = `${base}-${n}`;
    }
    return slug;
  }

  function savePhoto(bytes: Uint8Array): string {
    const name = `${randomBytes(12).toString("hex")}.jpg`;
    photos.set(name, bytes);
    return name;
  }

  function addTable(number: number) {
    tables.push({
      id: nextId(),
      number,
      token: `demo-masa-${number}`,
      isActive: true,
    });
  }

  function activeTable(token: string): CafeTable | undefined {
    return tables.find((table) => table.token === token && table.isActive);
  }

  function orderForTable(token: string, orderId: string): Order | undefined {
    const table = activeTable(token);
    if (!table) return undefined;
    return orders.find((o) => o.id === orderId && o.tableId === table.id);
  }

  SAMPLE_MENU.forEach((group, categoryIndex) => {
    const category: Category = {
      id: nextId(),
      slug: group.slug,
      name: { ...group.name },
      sort: (categoryIndex + 1) * 10,
    };
    categories.push(category);
    group.products.forEach((product, productIndex) => {
      products.push({
        id: nextId(),
        categoryId: category.id,
        name: { ...product.name },
        desc: { ...product.desc },
        priceKurus: product.priceTL * 100,
        isAvailable: true,
        sort: (productIndex + 1) * 10,
        imagePath: SAMPLE_PHOTOS[product.name.tr] ?? null,
      });
    });
  });
  for (let number = 1; number <= DEMO_TABLE_COUNT; number++) addTable(number);

  // Dönen değerler kopyadır; çağıran taraf depoyu yanlışlıkla değiştiremez.
  return {
    async getMenu() {
      return structuredClone({
        categories: categories.toSorted(bySort),
        products: products.toSorted(bySort),
      });
    },

    async getTableByToken(token) {
      return structuredClone(activeTable(token) ?? null);
    },

    async placeOrder(rawInput) {
      const input = parsePlaceOrder(rawInput);
      const table = activeTable(input.token);
      if (!table) throw new AppError("INVALID_TABLE");
      const key = `${table.id}:${input.clientKey}`;
      const existing = ordersByKey.get(key);
      if (existing) return structuredClone(existing);

      const openCount = orders.filter(
        (order) =>
          order.tableId === table.id &&
          (order.status === "new" || order.status === "preparing"),
      ).length;
      if (openCount >= LIMITS.openOrdersPerTable) {
        throw new AppError("TOO_MANY_OPEN_ORDERS");
      }

      const items = input.items.flatMap((line): OrderItem[] => {
        const product = products.find((p) => p.id === line.productId);
        if (!product?.isAvailable) return [];
        return [
          {
            id: nextId(),
            productId: product.id,
            nameSnapshot: product.name.tr,
            unitPriceKurus: product.priceKurus,
            qty: line.qty,
          },
        ];
      });
      if (items.length === 0) throw new AppError("EMPTY_ORDER");

      const now = new Date().toISOString();
      const order: Order = {
        id: randomUUID(),
        orderNo: ++lastOrderNo,
        tableId: table.id,
        tableNumber: table.number,
        status: "new",
        note: input.note,
        totalKurus: items.reduce(
          (sum, item) => sum + item.unitPriceKurus * item.qty,
          0,
        ),
        lang: input.lang,
        createdAt: now,
        updatedAt: now,
        items,
      };
      orders.push(order);
      ordersByKey.set(key, order);
      return structuredClone(order);
    },

    async getOrderByClientKey(token, clientKey) {
      const table = activeTable(token);
      const order = table && ordersByKey.get(`${table.id}:${clientKey}`);
      return structuredClone(order ?? null);
    },

    async getOrderForTable(token, orderId) {
      return structuredClone(orderForTable(token, orderId) ?? null);
    },

    async getRatingForOrder(orderId) {
      return structuredClone(ratings.find((r) => r.orderId === orderId) ?? null);
    },

    async submitRating(rawInput) {
      const input = parseSubmitRating(rawInput);
      const order = orderForTable(input.token, input.orderId);
      if (!order) throw new AppError("NOT_FOUND");
      if (order.status !== "ready" && order.status !== "served") {
        throw new AppError("NOT_RATEABLE");
      }
      if (ratings.some((rating) => rating.orderId === order.id)) {
        throw new AppError("ALREADY_RATED");
      }
      const orderedIds = new Set(order.items.map((item) => item.productId));
      if (input.products.some((p) => !orderedIds.has(p.productId))) {
        throw new AppError("INVALID_INPUT", "products");
      }

      const rating: Rating = {
        id: nextId(),
        orderId: order.id,
        orderNo: order.orderNo,
        tableNumber: order.tableNumber,
        cafeScore: input.cafeScore,
        comment: input.comment,
        createdAt: new Date().toISOString(),
        products: input.products,
      };
      ratings.push(rating);
      return structuredClone(rating);
    },

    async listActiveOrders() {
      // Siparişler geliş sırasıyla eklendiği için liste zaten eskiden yeniye.
      return structuredClone(
        orders.filter((o) => o.status !== "served" && o.status !== "cancelled"),
      );
    },

    async listClosedOrders(since) {
      const from = since.toISOString();
      return structuredClone(
        orders
          .filter(
            (o) =>
              (o.status === "served" || o.status === "cancelled") &&
              o.updatedAt >= from,
          )
          .toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      );
    },

    async setOrderStatus(orderId, { from, to }) {
      const order = find(orders, orderId);
      if (!canTransition(from, to)) {
        throw new AppError("INVALID_TRANSITION", `${from} > ${to}`);
      }
      if (order.status !== from) throw new AppError("STATUS_CONFLICT");
      order.status = to;
      order.updatedAt = new Date().toISOString();
      return structuredClone(order);
    },

    async reserveLoginAttempt(ip) {
      const now = Date.now();
      loginAttempts = loginAttempts.filter(
        (attempt) => attempt.at > now - LIMITS.loginAttemptTtlMs,
      );
      const recent = loginAttempts.filter(
        (attempt) =>
          attempt.ip === ip && attempt.at > now - LIMITS.failedLoginWindowMs,
      );
      if (recent.length >= LIMITS.failedLogins) return null;
      const id = nextId();
      loginAttempts.push({ id, ip, at: now });
      return id;
    },

    async releaseLoginAttempt(id) {
      loginAttempts = loginAttempts.filter((attempt) => attempt.id !== id);
    },

    async createCategory(rawInput) {
      const input = parseCategoryInput(rawInput);
      const category: Category = {
        id: nextId(),
        slug: uniqueSlug(input.name.tr),
        ...input,
      };
      categories.push(category);
      return structuredClone(category);
    },

    async updateCategory(id, rawInput) {
      const input = parseCategoryInput(rawInput);
      return structuredClone(Object.assign(find(categories, id), input));
    },

    async deleteCategory(id) {
      const category = find(categories, id);
      if (products.some((product) => product.categoryId === id)) {
        throw new AppError("CATEGORY_NOT_EMPTY");
      }
      categories.splice(categories.indexOf(category), 1);
    },

    async createProduct(rawInput, rawPhoto) {
      const input = parseProductInput(rawInput);
      const photo = parsePhoto(rawPhoto);
      find(categories, input.categoryId);
      const product: Product = {
        id: nextId(),
        ...input,
        imagePath: photo ? savePhoto(photo) : null,
      };
      products.push(product);
      return structuredClone(product);
    },

    async updateProduct(id, rawInput, rawPhoto) {
      const input = parseProductInput(rawInput);
      const photo = parsePhoto(rawPhoto);
      find(categories, input.categoryId);
      const product = Object.assign(find(products, id), input);
      if (photo !== undefined) {
        photos.delete(product.imagePath ?? "");
        product.imagePath = photo && savePhoto(photo);
      }
      return structuredClone(product);
    },

    async setProductAvailability(id, isAvailable) {
      const product = find(products, id);
      product.isAvailable = isAvailable;
      return structuredClone(product);
    },

    async deleteProduct(id) {
      const product = find(products, id);
      products.splice(products.indexOf(product), 1);
      photos.delete(product.imagePath ?? "");
      for (const order of orders) {
        for (const item of order.items) {
          if (item.productId === id) item.productId = null;
        }
      }
      for (const rating of ratings) {
        rating.products = rating.products.filter((p) => p.productId !== id);
      }
    },

    async getPhoto(name) {
      return photos.get(name) ?? null;
    },

    async listTables() {
      return structuredClone(tables);
    },

    async setTableCount(rawCount) {
      const count = parseTableCount(rawCount);
      for (const table of tables) table.isActive = table.number <= count;
      for (let number = tables.length + 1; number <= count; number++) {
        addTable(number);
      }
      return structuredClone(tables);
    },

    async renewTableToken(id) {
      const table = find(tables, id);
      table.token = randomBytes(8).toString("hex");
      return structuredClone(table);
    },

    async getProductRatingSummary() {
      const scores = new Map<number, number[]>();
      for (const { productId, score } of ratings.flatMap((r) => r.products)) {
        const list = scores.get(productId);
        if (list) list.push(score);
        else scores.set(productId, [score]);
      }
      return Array.from(scores, ([productId, list]) => ({
        productId,
        average: average(list),
        count: list.length,
      }));
    },

    async getCafeRatingSummary() {
      return {
        average:
          ratings.length > 0 ? average(ratings.map((r) => r.cafeScore)) : null,
        count: ratings.length,
      };
    },

    async listRatings(limit) {
      return structuredClone(ratings.toReversed().slice(0, limit));
    },
  };
}
