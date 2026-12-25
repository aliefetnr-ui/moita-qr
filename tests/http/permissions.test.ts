// Derlenmiş uygulamayı demo modunda açar ve tarayıcı olmadan, doğrudan istek atar.
// Önce `npm run build` gerekir.
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import {
  assertNoSupabase,
  SESSION_SECRET,
  startDemoServer,
} from "../support/demo-server.ts";

assertNoSupabase();

const ROOT = `${import.meta.dirname}/../..`;
const TOKEN = "demo-masa-5";
const COOKIE = "moita_session";

const manifest: {
  node: Record<string, { exportedName: string; workers: object }>;
} = JSON.parse(
  readFileSync(`${ROOT}/.next/server/server-reference-manifest.json`, "utf8"),
);
const actions = Object.entries(manifest.node).map(([id, action]) => ({
  id,
  name: action.exportedName,
  page: Object.keys(action.workers)[0] ?? "",
}));

let origin = "";
let close: (() => Promise<void>) | undefined;

before(async () => {
  ({ origin, close } = await startDemoServer());
});

after(() => close?.());

function actionNamed(name: string) {
  const action = actions.find((candidate) => candidate.name === name);
  assert.ok(action, `${name} derlemede yok`);
  return action;
}

function callAction(
  action: { id: string; page: string },
  body: string | FormData,
  { path, headers }: { path?: string; headers?: Record<string, string> } = {},
) {
  const page = action.page
    .replace(/^app/, "")
    .replace(/\/page$/, "")
    .replace("[token]", TOKEN)
    .replace("[orderId]", randomUUID());
  return fetch(origin + (path ?? page), {
    method: "POST",
    body,
    redirect: "manual",
    headers: {
      Accept: "text/x-component",
      "Next-Action": action.id,
      ...(typeof body === "string"
        ? { "Content-Type": "text/plain;charset=UTF-8" }
        : {}),
      ...headers,
    },
  });
}

async function placeOrder(): Promise<string> {
  // Sepette görülen fiyat eşleşmeli; Espresso örnek menünün ilk ürünü.
  const productId = 2;
  const response = await callAction(
    actionNamed("submitOrder"),
    JSON.stringify([
      {
        token: TOKEN,
        clientKey: randomUUID(),
        note: "",
        items: [{ productId, qty: 1, priceKurus: 12_000 }],
      },
    ]),
  );
  const text = await response.text();
  const id = /"order":\{"id":"([0-9a-f-]{36})"/.exec(text)?.[1];
  assert.ok(id, `sipariş verilemedi: ${text.slice(-300)}`);
  return id;
}

async function getStatus(orderId: string): Promise<string> {
  const response = await fetch(`${origin}/t/${TOKEN}/o/${orderId}/status`);
  const data = (await response.json()) as { status: string };
  return data.status;
}

async function changeStatus(
  orderId: string,
  from: string,
  to: string,
  cookie?: string,
  path?: string,
): Promise<string> {
  const response = await callAction(
    actionNamed("changeOrderStatus"),
    JSON.stringify([orderId, { from, to }]),
    { path, headers: cookie ? { Cookie: `${COOKIE}=${cookie}` } : {} },
  );
  return response.text();
}

async function login(passcode: string, ip: string) {
  const form = new FormData();
  form.set("_1_passcode", passcode);
  form.set("0", '["idle","$K1"]');
  const response = await callAction(actionNamed("login"), form, {
    headers: { "x-real-ip": ip },
  });
  const cookie = response.headers
    .getSetCookie()
    .find((value) => value.startsWith(`${COOKIE}=`));
  return { text: await response.text(), cookie };
}

function sessionValue(setCookie: string | undefined): string {
  const value = /^moita_session=([^;]+)/.exec(setCookie ?? "")?.[1];
  assert.ok(value, "oturum çerezi gelmedi");
  return value;
}

function signedSession(expires: number): string {
  const signature = createHmac("sha256", SESSION_SECRET)
    .update(`staff.${expires}.test-barista`)
    .digest("base64url");
  return `staff.${expires}.${signature}`;
}

test("şifresiz, sahte ve süresi dolmuş oturumla durum değişmez", async () => {
  const id = await placeOrder();
  const hour = 60 * 60 * 1000;
  const valid = signedSession(Date.now() + hour);
  const rejected = {
    çerezsiz: undefined,
    uydurma: "staff",
    "imzası bozuk": `${valid.slice(0, -4)}AAAA`,
    "role yükseltme": valid.replace("staff", "admin"),
    "süresi dolmuş": signedSession(Date.now() - 1000),
  };
  for (const [name, cookie] of Object.entries(rejected)) {
    for (const path of [undefined, `/t/${TOKEN}`, `/t/${TOKEN}/o/${id}`]) {
      const text = await changeStatus(id, "new", "preparing", cookie, path);
      assert.doesNotMatch(text, /"status":"ok"/, name);
    }
    const text = await changeStatus(id, "new", "preparing", cookie);
    assert.match(text, /"status":"unauthorized"/, name);
    const board = await fetch(`${origin}/barista/orders`, {
      headers: cookie ? { Cookie: `${COOKIE}=${cookie}` } : {},
    });
    assert.equal(board.status, 401, name);
    assert.doesNotMatch(await board.text(), /tableNumber/);
  }
  assert.equal(await getStatus(id), "new");

  // Aynı istek geçerli oturumla çalışır; yani yukarıdakileri durduran yetki kontrolüdür.
  assert.match(
    await changeStatus(id, "new", "preparing", valid),
    /"status":"ok"/,
  );
  assert.equal(await getStatus(id), "preparing");
});

test("müşterinin çağırabildiği hiçbir sunucu işlemi durumu değiştirmez", async () => {
  const id = await placeOrder();
  const change = { from: "new", to: "preparing" };
  const attempts = [
    [id, change],
    [id, "preparing"],
    [TOKEN, id],
    [TOKEN, id, "preparing"],
    [{ token: TOKEN, orderId: id, status: "preparing", ...change }],
  ];
  assert.ok(actions.length >= 6);
  for (const action of actions) {
    if (action.name === "login") continue;
    for (const args of attempts) {
      await callAction(action, JSON.stringify(args)).then((r) => r.text());
      assert.equal(await getStatus(id), "new", action.name);
    }
  }
  for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
    const url = `${origin}/t/${TOKEN}/o/${id}/status`;
    const response = await fetch(url, {
      method,
      body: JSON.stringify({ status: "preparing" }),
    });
    assert.equal(response.status, 405, method);
  }
  assert.equal(await getStatus(id), "new");
});

test("doğru şifre korumalı bir çerez verir, geri al çalışır", async () => {
  const staff = await login("test-barista", "10.0.0.1");
  assert.match(staff.cookie ?? "", /HttpOnly/i);
  assert.match(staff.cookie ?? "", /Secure/i);
  assert.match(staff.cookie ?? "", /SameSite=lax/i);
  assert.match(staff.cookie ?? "", /Max-Age=57600/i);
  const cookie = sessionValue(staff.cookie);

  const id = await placeOrder();
  await changeStatus(id, "new", "cancelled", cookie);
  assert.equal(await getStatus(id), "cancelled");
  await changeStatus(id, "cancelled", "new", cookie);
  assert.equal(await getStatus(id), "new");

  const admin = await login("test-yonetici", "10.0.0.1");
  const adminCookie = sessionValue(admin.cookie);
  await changeStatus(id, "new", "preparing", adminCookie);
  assert.equal(await getStatus(id), "preparing");
});

test("8 yanlış şifreden sonra o IP kilitlenir, açık oturum etkilenmez", async () => {
  const ip = "10.0.0.2";
  const open = sessionValue((await login("test-barista", ip)).cookie);
  const wrong = await Promise.all(
    Array.from({ length: 8 }, () => login("1111", ip)),
  );
  for (const { text, cookie } of wrong) {
    assert.match(text, /"wrong"/);
    assert.equal(cookie, undefined);
  }
  const locked = await login("test-barista", ip);
  assert.match(locked.text, /"locked"/);
  assert.equal(locked.cookie, undefined);

  const board = await fetch(`${origin}/barista/orders`, {
    headers: { Cookie: `${COOKIE}=${open}` },
  });
  assert.equal(board.status, 200);
  assert.ok((await login("test-barista", "10.0.0.3")).cookie);
});

const names = { tr: "Boş", en: "", ru: "" };
const product = {
  categoryId: 1,
  name: names,
  desc: { tr: "", en: "", ru: "" },
  priceTL: "1",
  isAvailable: true,
  sort: 1,
};

/** Yönetici ekranlarının tamamı; menü ya da masalar değişirse metin de değişir. */
async function adminSnapshot(cookie: string): Promise<string> {
  const pages = await Promise.all(
    ["/admin?sekme=menu", "/admin?sekme=masalar", "/admin/qr"].map((path) =>
      fetch(origin + path, {
        headers: { Cookie: `${COOKIE}=${cookie}` },
      }).then((response) => response.text()),
    ),
  );
  return pages.join("\n");
}

test("yönetim işlemleri yalnızca yönetici oturumuyla çalışır", async () => {
  const ip = "10.0.0.4";
  const staff = sessionValue((await login("test-barista", ip)).cookie);
  const admin = sessionValue((await login("test-yonetici", ip)).cookie);
  const call = (name: string, args: unknown[], cookie?: string) =>
    callAction(actionNamed(name), JSON.stringify(args), {
      headers: cookie ? { Cookie: `${COOKIE}=${cookie}` } : {},
    }).then((response) => response.text());

  assert.match(
    await call("saveCategory", [null, { name: names, sort: 900 }], admin),
    /"status":"ok"/,
  );
  const emptyId = Number(
    /\\"id\\":(\d+),\\"slug\\":\\"bos\\"/.exec(await adminSnapshot(admin))?.[1],
  );
  assert.ok(emptyId, "yeni kategori bulunamadı");

  // Hepsi geçerli istekler: yetki kontrolü olmasa veriyi gerçekten değiştirirlerdi.
  const attempts: Record<string, unknown[]> = {
    saveCategory: [1, { name: names, sort: 5 }],
    deleteCategory: [emptyId],
    saveProduct: [3, product],
    deleteProduct: [28],
    renewTableToken: [68],
    setTableCount: [41],
  };
  const known = ["login", "logout", "setProductAvailability"];
  const adminActions = actions
    .filter((action) => action.page === "app/admin/page")
    .map((action) => action.name)
    .filter((name) => !known.includes(name));
  // Yeni bir yönetim işlemi eklenirse bu teste de eklenmesi gerekir.
  assert.deepEqual(adminActions.toSorted(), Object.keys(attempts).toSorted());

  const before = await adminSnapshot(admin);
  assert.equal(await adminSnapshot(admin), before, "anlık görüntü kararsız");
  for (const [name, args] of Object.entries(attempts)) {
    for (const cookie of [undefined, "admin", staff]) {
      assert.match(await call(name, args, cookie), /"status":"unauthorized"/);
      assert.equal(await adminSnapshot(admin), before, name);
    }
  }

  let previous = before;
  for (const [name, args] of Object.entries(attempts)) {
    assert.match(await call(name, args, admin), /"status":"ok"/, name);
    const current = await adminSnapshot(admin);
    assert.notEqual(current, previous, name);
    previous = current;
  }
});

test("ürün fotoğrafını yalnızca yönetici yükler, yalnızca JPEG kabul edilir", async () => {
  const ip = "10.0.0.8";
  const staff = sessionValue((await login("test-barista", ip)).cookie);
  const admin = sessionValue((await login("test-yonetici", ip)).cookie);
  const bytes = readFileSync(`${ROOT}/public/ornek/latte.jpg`);
  const upload = (content: BlobPart, cookie?: string) => {
    const form = new FormData();
    form.set("1", new Blob([content], { type: "image/jpeg" }));
    form.set("0", JSON.stringify([6, product, "$B1"]));
    return callAction(actionNamed("saveProduct"), form, {
      headers: cookie ? { Cookie: `${COOKIE}=${cookie}` } : {},
    }).then((response) => response.text());
  };
  const uploaded = async () =>
    /\/foto\/[0-9a-f]{24}\.jpg/.exec(
      await (await fetch(`${origin}/t/${TOKEN}`)).text(),
    )?.[0];

  for (const cookie of [undefined, staff]) {
    assert.match(await upload(bytes, cookie), /"status":"unauthorized"/);
  }
  assert.match(await upload("<svg onload=alert(1)>", admin), /"photo"/);
  assert.match(
    await upload(Buffer.concat([bytes, Buffer.alloc(500_000)]), admin),
    /"photo"/,
  );
  assert.equal(await uploaded(), undefined);

  assert.match(await upload(bytes, admin), /"status":"ok"/);
  const path = await uploaded();
  assert.ok(path, "fotoğraf menüde yok");
  const photo = await fetch(origin + path);
  assert.equal(photo.headers.get("content-type"), "image/jpeg");
  assert.deepEqual(Buffer.from(await photo.arrayBuffer()), bytes);
  for (const wrong of ["latte.jpg", "..%2F..%2F.env.local", `${"0".repeat(24)}.jpg`]) {
    assert.equal((await fetch(`${origin}/foto/${wrong}`)).status, 404, wrong);
  }
});

test("yönetim sayfaları barista oturumuna veri göstermez", async () => {
  const staff = sessionValue((await login("test-barista", "10.0.0.5")).cookie);
  for (const cookie of [undefined, staff]) {
    for (const path of ["/admin", "/admin?sekme=masalar", "/admin/qr"]) {
      const response = await fetch(origin + path, {
        headers: cookie ? { Cookie: `${COOKIE}=${cookie}` } : {},
      });
      const text = await response.text();
      assert.match(text, /Yönetici girişi/);
      assert.doesNotMatch(text, /demo-masa-|<svg|priceKurus/);
    }
  }
});

test("ürün anahtarını barista kullanabilir, müşteri kullanamaz", async () => {
  const ip = "10.0.0.6";
  const staff = sessionValue((await login("test-barista", ip)).cookie);
  const set = (isAvailable: boolean, cookie?: string) =>
    callAction(
      actionNamed("setProductAvailability"),
      JSON.stringify([4, isAvailable]),
      { headers: cookie ? { Cookie: `${COOKIE}=${cookie}` } : {} },
    ).then((response) => response.text());
  const menu = async () => (await fetch(`${origin}/t/${TOKEN}`)).text();
  const soldOut = />Şu an yok</;

  assert.match(await set(false), /"unauthorized"/);
  assert.doesNotMatch(await menu(), soldOut);
  assert.match(await set(false, staff), /"ok"/);
  assert.match(await menu(), soldOut);
  await set(true, staff);
  assert.doesNotMatch(await menu(), soldOut);
});

test("barista yalnızca ürün anahtarını değiştirebilir", async () => {
  const ip = "10.0.0.7";
  const staff = sessionValue((await login("test-barista", ip)).cookie);
  const admin = sessionValue((await login("test-yonetici", ip)).cookie);
  const callAsStaff = (name: string, args: unknown[]) =>
    callAction(actionNamed(name), JSON.stringify(args), {
      headers: { Cookie: `${COOKIE}=${staff}` },
    }).then((response) => response.text());

  const original = await adminSnapshot(admin);
  assert.match(await callAsStaff("setProductAvailability", [5, false]), /"ok"/);
  assert.notEqual(await adminSnapshot(admin), original);
  assert.match(await callAsStaff("setProductAvailability", [5, true]), /"ok"/);
  assert.equal(await adminSnapshot(admin), original);

  const category = { name: names, sort: 1 };
  const forbidden: [string, string, unknown[]][] = [
    ["fiyat değiştirme", "saveProduct", [5, { ...product, priceTL: "999" }]],
    ["fotoğraf kaldırma", "saveProduct", [5, product, null]],
    ["ürün ekleme", "saveProduct", [null, product]],
    ["ürün silme", "deleteProduct", [5]],
    ["kategori ekleme", "saveCategory", [null, category]],
    ["kategori düzenleme", "saveCategory", [1, category]],
    ["kategori silme", "deleteCategory", [1]],
    ["masa sayısı", "setTableCount", [12]],
    ["QR yenileme", "renewTableToken", [40]],
  ];
  for (const [label, name, args] of forbidden) {
    assert.match(
      await callAsStaff(name, args),
      /"status":"unauthorized"/,
      label,
    );
    assert.equal(await adminSnapshot(admin), original, label);
  }
  for (const path of ["/admin?sekme=masalar", "/admin/qr"]) {
    const response = await fetch(origin + path, {
      headers: { Cookie: `${COOKIE}=${staff}` },
    });
    assert.doesNotMatch(await response.text(), /demo-masa-|<svg/, path);
  }
});
