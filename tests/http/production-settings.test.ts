// Yayında zorunlu ayar eksikse uygulama demo moduna düşmemeli.
// Önce `npm run build` gerekir.
import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import {
  assertNoSupabase,
  startProductionServer,
} from "../support/demo-server.ts";

assertNoSupabase();

// ".invalid" alan adı hiçbir zaman var olamaz; gerçek veritabanına gidilemez.
const SETTINGS = {
  SUPABASE_URL: "https://moita-test.invalid",
  SUPABASE_SECRET_KEY: "deger-gizli-anahtar",
  STAFF_PASSCODE: "deger-barista",
  ADMIN_PASSCODE: "deger-yonetici",
  SESSION_SECRET: "deger-oturum",
};
type Setting = keyof typeof SETTINGS;
const NAMES = Object.keys(SETTINGS) as Setting[];

let origin = "";
let close: (() => Promise<void>) | undefined;

before(async () => {
  ({ origin, close } = await startProductionServer());
});
beforeEach(() => {
  Object.assign(process.env, SETTINGS);
});
after(() => close?.());

async function assertBlocked(path: string, init?: RequestInit) {
  const response = await fetch(origin + path, init);
  const text = await response.text();
  assert.equal(response.status, 503, path);
  assert.match(text, /Site ayarları eksik/);
  assert.doesNotMatch(text, /demo-masa|Demo|1111|9999|deger-/);
  for (const name of NAMES) assert.ok(!text.includes(name), name);
}

test("eksik değişkenin adı günlüğe yazılır, değerler yazılmaz", async (t) => {
  const log = t.mock.method(console, "error", () => {});
  process.env.SESSION_SECRET = "";
  await assertBlocked("/");
  const output = log.mock.calls.map((call) => call.arguments.join(" ")).join();
  assert.match(output, /Eksik ortam değişkeni: SESSION_SECRET$/);
  assert.doesNotMatch(output, /deger-/);
});

for (const name of NAMES) {
  test(`yayında ${name} eksikse hiçbir sayfa açılmaz`, async () => {
    for (const value of ["", "  "]) {
      process.env[name] = value;
      for (const path of ["/", "/barista", "/admin", "/t/demo-masa-1"]) {
        await assertBlocked(path);
      }
    }
  });
}

test("hiçbiri yoksa demo sayfası, demo şifresi ve sipariş çalışmaz", async () => {
  for (const name of NAMES) process.env[name] = "";
  for (const path of ["/", "/barista", "/barista/orders", "/admin/qr"]) {
    await assertBlocked(path);
  }
  for (const path of ["/barista", "/admin", "/t/demo-masa-1"]) {
    await assertBlocked(path, {
      method: "POST",
      headers: { "Next-Action": "0".repeat(42) },
      body: "[]",
    });
  }
});

test("Vercel'de test izni bile demo modunu açmaz", async () => {
  const holder = globalThis as { __moitaAllowDemoInTests?: boolean };
  for (const name of NAMES) process.env[name] = "";
  holder.__moitaAllowDemoInTests = true;
  process.env.VERCEL_ENV = "production";
  try {
    await assertBlocked("/");
  } finally {
    delete holder.__moitaAllowDemoInTests;
    delete process.env.VERCEL_ENV;
  }
});

test("bütün ayarlar varsa site demo olmadan açılır", async () => {
  const home = await fetch(origin);
  assert.equal(home.status, 200);
  const homeText = await home.text();
  assert.doesNotMatch(homeText, /demo-masa|Demo masaları/);
  // Ana sayfada yalnızca iki giriş bağlantısı vardır, ikisi de şifre sorar.
  assert.deepEqual(
    [...homeText.matchAll(/<a [^>]*href="(\/[^"]*)"[^>]*>([^<]*)<\/a>/g)].map(
      ([, href, label]) => [href, label],
    ),
    [
      ["/barista", "Barista girişi"],
      ["/admin", "Yönetici girişi"],
    ],
  );
  const adminLogin = await (await fetch(`${origin}/admin`)).text();
  assert.match(adminLogin, /Yönetici girişi/);
  assert.doesNotMatch(adminLogin, /Kategori ekle/);
  const login = await (await fetch(`${origin}/barista`)).text();
  assert.match(login, /Barista girişi/);
  assert.doesNotMatch(login, /Demo şifresi/);
});
