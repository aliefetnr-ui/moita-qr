import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import {
  checkPasscode,
  createSession,
  getDemoPasscode,
  isAuthConfigured,
  readSession,
  SESSION_SECONDS,
} from "../src/lib/auth/session.ts";
import { createMemoryStore } from "../src/lib/store/memory.ts";

const KEYS = [
  "SUPABASE_URL",
  "SUPABASE_SECRET_KEY",
  "STAFF_PASSCODE",
  "ADMIN_PASSCODE",
  "SESSION_SECRET",
];
const clearEnv = () => KEYS.forEach((key) => delete process.env[key]);
beforeEach(clearEnv);
afterEach(clearEnv);

test("demo şifreleri yalnızca env boşken geçerli", () => {
  assert.equal(checkPasscode("1111"), "staff");
  assert.equal(checkPasscode("9999"), "admin");
  assert.equal(checkPasscode(""), null);
  assert.equal(checkPasscode("11111"), null);
  process.env.STAFF_PASSCODE = "baristasifre";
  assert.equal(getDemoPasscode("staff"), null);
  assert.equal(checkPasscode("1111"), null);
  assert.equal(checkPasscode("baristasifre"), "staff");
});

test("gerçek modda eksik ya da aynı şifreyle giriş kapalı", () => {
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SECRET_KEY = "x";
  assert.equal(isAuthConfigured(), false);
  assert.equal(checkPasscode("1111"), null);
  assert.equal(getDemoPasscode("staff"), null);
  process.env.STAFF_PASSCODE = "a";
  process.env.ADMIN_PASSCODE = "a";
  process.env.SESSION_SECRET = "s";
  assert.equal(isAuthConfigured(), false);
  process.env.ADMIN_PASSCODE = "b";
  assert.equal(isAuthConfigured(), true);
});

test("oturum imzalıdır, 16 saatte biter, şifre değişince düşer", () => {
  const session = createSession("staff");
  assert.equal(readSession(session), "staff");
  const almost = Date.now() + (SESSION_SECONDS - 5) * 1000;
  assert.equal(readSession(session, almost), "staff");
  assert.equal(readSession(session, almost + 10_000), null);

  const [, expires, signature] = session.split(".");
  for (const forged of [
    undefined,
    "",
    "staff",
    `admin.${expires}.${signature}`,
    `staff.${Number(expires) + 1}.${signature}`,
    `staff.${expires}.${"A".repeat(43)}`,
  ]) {
    assert.equal(readSession(forged), null);
  }
  process.env.STAFF_PASSCODE = "yeni-sifre";
  assert.equal(readSession(session), null);
});

test("IP başına 10 dakikada 8 hatalı deneme", async () => {
  mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  try {
    const store = createMemoryStore();
    const good = await store.reserveLoginAttempt("1.1.1.1");
    assert.ok(good);
    await store.releaseLoginAttempt(good);
    // Aynı anda gelen denemeler de sınırı aşamaz.
    const results = await Promise.all(
      Array.from({ length: 12 }, () => store.reserveLoginAttempt("1.1.1.1")),
    );
    assert.equal(results.filter((id) => id !== null).length, 8);
    assert.ok(await store.reserveLoginAttempt("2.2.2.2"));
    mock.timers.tick(10 * 60 * 1000 + 1);
    assert.ok(await store.reserveLoginAttempt("1.1.1.1"));
  } finally {
    mock.timers.reset();
  }
});
