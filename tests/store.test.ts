import { SAMPLE_MENU, SAMPLE_PHOTOS } from "../src/lib/sample-menu.ts";
import { existsSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { afterEach, test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { isFreshOrder } from "../src/lib/board.ts";
import { getDataMode } from "../src/lib/env.ts";
import type { AppErrorCode } from "../src/lib/errors.ts";
import { createMemoryStore } from "../src/lib/store/memory.ts";
import type { OrderLineInput, OrderStatus } from "../src/lib/types.ts";
import { isTableToken, parsePriceTL } from "../src/lib/validation.ts";

const TOKEN = "demo-masa-5";
const code = (value: AppErrorCode) => ({ code: value });

const move = (from: OrderStatus, to: OrderStatus) => ({ from, to });

async function setup() {
  const store = createMemoryStore();
  const { categories, products } = await store.getMenu();
  const [first, second] = products;
  const [category] = categories;
  assert.ok(first && second && category);
  const order = (
    items: OrderLineInput[],
    note = "",
    clientKey: string = randomUUID(),
    token = TOKEN,
  ) => store.placeOrder({ token, items, note, lang: "ru", clientKey });
  return { store, categories, products, first, second, category, order };
}

afterEach(() => {
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SECRET_KEY;
});

test("örnek menü eksiksiz ve üç dilde", async () => {
  const { store, categories, products } = await setup();
  assert.equal(categories.length, 5);
  assert.equal(products.length, 23);
  assert.equal((await store.listTables()).length, 40);
  for (const { name, desc } of products) {
    for (const value of [...Object.values(name), ...Object.values(desc)]) {
      assert.notEqual(value, "");
    }
  }
});

test("fiyat ve toplam menüden hesaplanır, istemci fiyatı yok sayılır", async () => {
  const { first, second, order } = await setup();
  const tampered = { productId: first.id, qty: 2, unitPriceKurus: 1 };
  const placed = await order([tampered, { productId: second.id, qty: 1 }]);
  assert.equal(placed.totalKurus, first.priceKurus * 2 + second.priceKurus);
  assert.equal(placed.items[0]?.unitPriceKurus, first.priceKurus);
  assert.equal(placed.tableNumber, 5);
});

test("satışta olmayan ürün siparişe girmez", async () => {
  const { store, first, second, order } = await setup();
  await store.setProductAvailability(first.id, false);
  await assert.rejects(order([{ productId: first.id, qty: 1 }]), code("EMPTY_ORDER"));
  const placed = await order([
    { productId: first.id, qty: 1 },
    { productId: second.id, qty: 1 },
  ]);
  assert.equal(placed.items.length, 1);
});

test("sipariş sınırları", async () => {
  const { store, first, order } = await setup();
  const line = { productId: first.id, qty: 1 };
  await assert.rejects(order([]), code("EMPTY_ORDER"));
  await assert.rejects(order([{ ...line, qty: 21 }]), code("INVALID_INPUT"));
  await assert.rejects(order([{ ...line, qty: 0 }]), code("INVALID_INPUT"));
  await assert.rejects(order([{ ...line, qty: 1.5 }]), code("INVALID_INPUT"));
  await assert.rejects(
    order([{ ...line, qty: 15 }, { ...line, qty: 15 }]),
    code("INVALID_INPUT"),
  );
  await assert.rejects(order(Array(31).fill(line)), code("INVALID_INPUT"));
  await assert.rejects(order([line], "a".repeat(301)), code("INVALID_INPUT"));

  const placed = await order([line], "a".repeat(300));
  for (let i = 0; i < 4; i++) await order([line]);
  await assert.rejects(order([line]), code("TOO_MANY_OPEN_ORDERS"));
  // Hazır sipariş açık sayılmaz.
  await store.setOrderStatus(placed.id, move("new", "preparing"));
  await assert.rejects(order([line]), code("TOO_MANY_OPEN_ORDERS"));
  await store.setOrderStatus(placed.id, move("preparing", "ready"));
  await order([line]);
});

test("aynı gönderim anahtarı ikinci sipariş açmaz", async () => {
  const { store, first, order } = await setup();
  const line = { productId: first.id, qty: 1 };
  const key = randomUUID();
  const placed = await order([line], "", key);
  for (let i = 0; i < 4; i++) await order([line]);
  // Açık sipariş sınırı dolu ve ürün tükenmiş olsa da ilk sipariş döner.
  await store.setProductAvailability(first.id, false);
  assert.equal((await order([line], "", key.toUpperCase())).id, placed.id);
  assert.equal((await store.listActiveOrders()).length, 5);
  assert.equal((await store.getOrderByClientKey(TOKEN, key))?.id, placed.id);

  // Anahtar masaya özeldir; başka masanın siparişini açığa çıkarmaz.
  await store.setProductAvailability(first.id, true);
  assert.equal(await store.getOrderByClientKey("demo-masa-6", key), null);
  const other = await order([line], "", key, "demo-masa-6");
  assert.notEqual(other.id, placed.id);
  await assert.rejects(order([line], "", "abc"), code("INVALID_INPUT"));
});

test("başka masa siparişi göremez ve puanlayamaz", async () => {
  const { store, first, order } = await setup();
  const { id } = await order([{ productId: first.id, qty: 1 }]);
  await store.setOrderStatus(id, move("new", "preparing"));
  await store.setOrderStatus(id, move("preparing", "ready"));
  assert.ok(await store.getOrderForTable(TOKEN, id));
  assert.equal(await store.getOrderForTable("demo-masa-6", id), null);
  await assert.rejects(
    store.submitRating({
      token: "demo-masa-6",
      orderId: id,
      cafeScore: 5,
      comment: "",
      products: [],
    }),
    code("NOT_FOUND"),
  );
});

test("durum yalnızca izin verilen yönde değişir", async () => {
  const { store, first, order } = await setup();
  const { id } = await order([{ productId: first.id, qty: 1 }]);
  for (const [from, to] of [
    ["new", "ready"],
    ["new", "served"],
    ["ready", "cancelled"],
    ["cancelled", "ready"],
    ["served", "new"],
  ] as const) {
    await assert.rejects(
      store.setOrderStatus(id, move(from, to)),
      code("INVALID_TRANSITION"),
    );
  }
  await store.setOrderStatus(id, move("new", "preparing"));
  // İkinci barista eski ekranından aynı düğmeye basarsa durum iki kez ilerlemez.
  await assert.rejects(
    store.setOrderStatus(id, move("new", "preparing")),
    code("STATUS_CONFLICT"),
  );
});

test("geri al siparişi bir önceki durumuna döndürür", async () => {
  const { store, first, order } = await setup();
  const cancelled = await order([{ productId: first.id, qty: 1 }]);
  const later = await order([{ productId: first.id, qty: 1 }]);
  await store.setOrderStatus(cancelled.id, move("new", "cancelled"));
  assert.deepEqual(
    (await store.listClosedOrders(new Date(0))).map((o) => o.id),
    [cancelled.id],
  );
  await delay(5);
  const requeued = await store.setOrderStatus(
    cancelled.id,
    move("cancelled", "new"),
  );
  assert.equal(requeued.status, "new");
  assert.equal(isFreshOrder(requeued), false);
  assert.equal(isFreshOrder(later), true);
  // Kuyruktaki eski yerine döner.
  assert.deepEqual(
    (await store.listActiveOrders()).map((o) => o.id),
    [cancelled.id, later.id],
  );

  await store.setOrderStatus(later.id, move("new", "preparing"));
  await store.setOrderStatus(later.id, move("preparing", "ready"));
  await store.setOrderStatus(later.id, move("ready", "served"));
  const undone = await store.setOrderStatus(later.id, move("served", "ready"));
  assert.equal(undone.status, "ready");
});

test("sipariş hazır olunca bir kez değerlendirilir", async () => {
  const { store, first, second, order } = await setup();
  const { id } = await order([{ productId: first.id, qty: 1 }]);
  const rating = {
    token: TOKEN,
    orderId: id,
    cafeScore: 4,
    comment: "",
    products: [{ productId: first.id, score: 5 }],
  };
  await assert.rejects(store.submitRating(rating), code("NOT_RATEABLE"));
  await store.setOrderStatus(id, move("new", "preparing"));
  await store.setOrderStatus(id, move("preparing", "ready"));
  await assert.rejects(
    store.submitRating({ ...rating, products: [{ productId: second.id, score: 5 }] }),
    code("INVALID_INPUT"),
  );
  await assert.rejects(store.submitRating({ ...rating, cafeScore: 6 }), code("INVALID_INPUT"));
  await store.submitRating(rating);
  await assert.rejects(store.submitRating(rating), code("ALREADY_RATED"));
  assert.deepEqual(await store.getCafeRatingSummary(), { average: 4, count: 1 });
  assert.deepEqual(await store.getProductRatingSummary(), [
    { productId: first.id, average: 5, count: 1 },
  ]);
});

test("menü yönetimi", async () => {
  const { store, first, category, order } = await setup();
  await assert.rejects(store.deleteCategory(category.id), code("CATEGORY_NOT_EMPTY"));
  const created = await store.createCategory({
    name: { tr: "Öğle Işığı", en: "", ru: "" },
    sort: 60,
  });
  assert.equal(created.slug, "ogle-isigi");
  await store.deleteCategory(created.id);

  const placed = await order([{ productId: first.id, qty: 1 }]);
  await store.deleteProduct(first.id);
  const after = await store.getOrderForTable(TOKEN, placed.id);
  assert.equal(after?.items[0]?.productId, null);
  assert.equal(after?.items[0]?.nameSnapshot, first.name.tr);
});

test("masa sayısı ve token yenileme", async () => {
  const { store } = await setup();
  await store.setTableCount(4);
  assert.equal(await store.getTableByToken(TOKEN), null);
  assert.equal((await store.setTableCount(42)).length, 42);
  const table = await store.getTableByToken(TOKEN);
  assert.ok(table);
  const renewed = await store.renewTableToken(table.id);
  assert.match(renewed.token, /^[0-9a-f]{16}$/);
  assert.equal(await store.getTableByToken(TOKEN), null);
  await assert.rejects(store.setTableCount(201), code("INVALID_INPUT"));
});

test("dönen veri depoyu değiştirmez", async () => {
  const { store, first } = await setup();
  first.priceKurus = 1;
  const { products } = await store.getMenu();
  assert.equal(products[0]?.priceKurus, 12_000);
});

test("TL kuruşa çevrilir", () => {
  const cases: [string, number][] = [
    ["120", 12_000],
    ["120,5", 12_050],
    ["120.50", 12_050],
    ["1.250", 125_000],
    ["1.250,75", 125_075],
    ["₺ 19,99", 1_999],
    ["0", 0],
  ];
  for (const [input, kurus] of cases) assert.equal(parsePriceTL(input), kurus);
  for (const input of ["", "-5", "12,345", "abc", "10001"]) {
    assert.throws(() => parsePriceTL(input), code("INVALID_INPUT"));
  }
});

test("token biçimi", () => {
  assert.ok(isTableToken("0123456789abcdef"));
  for (const bad of ["demo-masa-0", "0123456789ABCDEF", "abc", 5, null]) {
    assert.equal(isTableToken(bad), false);
  }
});

test("yarım Supabase ayarı demo moduna düşmez", () => {
  assert.equal(getDataMode(), "demo");
  process.env.SUPABASE_URL = "https://example.supabase.co";
  assert.throws(getDataMode, /SUPABASE_SECRET_KEY/);
  process.env.SUPABASE_SECRET_KEY = "x";
  assert.equal(getDataMode(), "supabase");
});

test("yayında eksik ayar demo moduna düşmez", () => {
  const env = process.env as Record<string, string | undefined>;
  const before = env.NODE_ENV;
  try {
    env.NODE_ENV = "production";
    assert.throws(getDataMode, /STAFF_PASSCODE/);
    env.NODE_ENV = "development";
    assert.equal(getDataMode(), "demo");
    env.VERCEL_ENV = "production";
    assert.throws(getDataMode, /SESSION_SECRET/);
  } finally {
    delete env.VERCEL_ENV;
    if (before === undefined) delete env.NODE_ENV;
    else env.NODE_ENV = before;
  }
});

test("örnek fotoğraflar diskte var, migration ile aynı", () => {
  const root = `${import.meta.dirname}/..`;
  const sql = readFileSync(
    `${root}/supabase/migrations/20261225190000_product_photos.sql`,
    "utf8",
  );
  const inSql = Object.fromEntries(
    Array.from(sql.matchAll(/\('([^']+)', '(ornek\/[^']+)'\)/g), (m) => [m[1], m[2]]),
  );
  assert.deepEqual(inSql, SAMPLE_PHOTOS);
  const names = SAMPLE_MENU.flatMap((g) => g.products.map((p) => p.name.tr));
  for (const [name, path] of Object.entries(SAMPLE_PHOTOS)) {
    assert.ok(names.includes(name), name);
    assert.ok(existsSync(`${root}/public/${path}`), path);
  }
});
