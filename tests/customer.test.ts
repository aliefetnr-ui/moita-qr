import assert from "node:assert/strict";
import { test } from "node:test";
import { findCartChanges } from "../src/lib/cart-check.ts";
import {
  createCartStore,
  EMPTY_CART,
  parseCartState,
} from "../src/lib/cart-store.ts";
import {
  detectLang,
  formatPrice,
  formatTime,
  getDictionary,
  localize,
  plural,
} from "../src/lib/i18n.ts";
import { createMemoryStore } from "../src/lib/store/memory.ts";

test("dil Accept-Language başlığından tahmin edilir", () => {
  assert.equal(detectLang("ru-RU,ru;q=0.9,en;q=0.8"), "ru");
  assert.equal(detectLang("de-DE,de;q=0.9,en;q=0.7,tr;q=0.3"), "en");
  assert.equal(detectLang("en;q=0.2, tr;q=0.9"), "tr");
  assert.equal(detectLang("de-DE"), "en");
  assert.equal(detectLang("de-DE,tr;q=0.4"), "tr");
  assert.equal(detectLang("*"), "tr");
  assert.equal(detectLang(""), "tr");
  assert.equal(detectLang("en;q=0"), "tr");
  assert.equal(detectLang("en;q=abc"), "tr");
  assert.equal(detectLang(null), "tr");
});

test("eksik çeviride Türkçeye düşülür", () => {
  assert.equal(localize({ tr: "Çay", en: "", ru: "Чай" }, "en"), "Çay");
  assert.equal(localize({ tr: "Çay", en: "", ru: "Чай" }, "ru"), "Чай");
});

test("fiyat ve çoğul biçimleri", () => {
  assert.equal(formatPrice(54_500, "tr"), "₺545");
  assert.equal(formatPrice(125_050, "tr"), "₺1.250,50");
  assert.equal(formatPrice(125_050, "en"), "₺1,250.50");
  const ru = getDictionary("ru").itemCount;
  assert.equal(plural(ru, 1, "ru"), "1 позиция");
  assert.equal(plural(ru, 3, "ru"), "3 позиции");
  assert.equal(plural(ru, 5, "ru"), "5 позиций");
  assert.equal(plural(ru, 21, "ru"), "21 позиция");
});

test("saat Türkiye saatiyle yazılır", () => {
  assert.equal(formatTime("2026-07-01T21:05:00.000Z", "tr"), "00:05");
});

test("gönderim anahtarı sepet değişene kadar aynı kalır", () => {
  const cart = createCartStore("demo-masa-2");
  cart.setQty(1, 1);
  const key = cart.ensureClientKey();
  assert.match(key, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(cart.ensureClientKey(), key);
  cart.setNote("buzsuz");
  assert.notEqual(cart.ensureClientKey(), key);
});

test("sepet ile güncel menü karşılaştırılır", async () => {
  const store = createMemoryStore();
  const { products } = await store.getMenu();
  const [first, second, third] = products;
  assert.ok(first && second && third);
  const seen = [first, second, third].map((p) => ({
    productId: p.id,
    priceKurus: p.priceKurus,
  }));
  assert.equal(findCartChanges(products, seen), null);

  await store.setProductAvailability(first.id, false);
  await store.updateProduct(second.id, { ...second, priceKurus: 1 });
  await store.deleteProduct(third.id);
  const { products: updated } = await store.getMenu();
  assert.deepEqual(findCartChanges(updated, seen), {
    unavailable: [first.id, third.id],
    repriced: [second.id],
  });
});

test("bozuk localStorage verisi sepeti bozmaz", () => {
  for (const raw of [null, "", "{", "5", "[]", '{"quantities":null}']) {
    assert.deepEqual(parseCartState(raw), EMPTY_CART);
  }
  assert.deepEqual(
    parseCartState(
      '{"quantities":{"1":2,"2":99,"x":1,"3":"4"},"note":7,"orders":[{"id":"x","no":1},null]}',
    ),
    { quantities: { 1: 2 }, note: "", clientKey: null, orders: [] },
  );
});

test("localStorage yokken sepet bellekte çalışır", () => {
  // Node'da localStorage erişimi gizli moddaki gibi hata verir ya da tanımsızdır.
  const cart = createCartStore("demo-masa-1");
  cart.setQty(7, 25);
  assert.deepEqual(cart.getState().quantities, { 7: 20 });
  cart.setQty(7, 0);
  assert.deepEqual(cart.getState().quantities, {});
  cart.setQty(8, 1);
  const id = "00000000-0000-4000-8000-000000000000";
  cart.completeOrder({ id, no: 42 });
  assert.deepEqual(cart.getState(), {
    quantities: {},
    note: "",
    clientKey: null,
    orders: [{ id, no: 42 }],
  });
});
