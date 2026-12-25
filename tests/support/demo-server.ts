// Sunucuyu açan testler (test:http ve test:e2e) yalnızca bu dosyayla sunucu açar.
// Demo modu dışında hiçbir şeye bağlanmazlar; gerçek Supabase'e kayıt yazılamaz.
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import next from "next";

const ROOT = `${import.meta.dirname}/../..`;
const SUPABASE_VARIABLES = ["SUPABASE_URL", "SUPABASE_SECRET_KEY"] as const;

export const STAFF_PASSCODE = "test-barista";
export const ADMIN_PASSCODE = "test-yonetici";
export const SESSION_SECRET = "test-secret";

/** Terminalde ya da sistemde Supabase değişkeni tanımlıysa testler hiç başlamaz. */
export function assertNoSupabase(env: NodeJS.ProcessEnv = process.env): void {
  const found = SUPABASE_VARIABLES.filter((name) => env[name]?.trim());
  if (found.length === 0) return;
  throw new Error(
    `TESTLER DURDURULDU: ${found.join(" ve ")} bu terminalde tanımlı. ` +
      "Testler gerçek veritabanına bağlanmaz, yalnızca demo modunda çalışır. " +
      "Değişkeni terminalden kaldırıp yeniden dene (.env.local dosyasına dokunman gerekmez).",
  );
}

async function listen() {
  const app = next({ dev: false, dir: ROOT });
  await app.prepare();
  const server = createServer(app.getRequestHandler());
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const origin = `http://localhost:${(server.address() as AddressInfo).port}`;
  const close = async () => {
    server.closeAllConnections();
    server.close();
    await app.close();
  };
  return { origin, close };
}

/**
 * Yayındaki gibi, demo izni olmadan açar. Boş değerler .env.local'i yok saydırır;
 * testin vereceği ayarlar gerçek bir projeyi göstermemelidir.
 */
export function startProductionServer() {
  assertNoSupabase();
  Object.assign(process.env, {
    NODE_ENV: "production",
    SUPABASE_URL: "",
    SUPABASE_SECRET_KEY: "",
    SITE_URL: "",
    STAFF_PASSCODE: "",
    ADMIN_PASSCODE: "",
    SESSION_SECRET: "",
  });
  return listen();
}

/** Derlenmiş uygulamayı demo modunda açar; demo olduğu doğrulanmadan adresi vermez. */
export async function startDemoServer() {
  assertNoSupabase();
  // Tanımlı ama boş değerler, .env dosyalarındaki gerçek ayarların yüklenmesini önler.
  Object.assign(process.env, {
    NODE_ENV: "production",
    SUPABASE_URL: "",
    SUPABASE_SECRET_KEY: "",
    SITE_URL: "",
    STAFF_PASSCODE,
    ADMIN_PASSCODE,
    SESSION_SECRET,
  });

  // Derlenmiş uygulama normalde demo modunu reddeder (src/lib/env.ts).
  (globalThis as { __moitaAllowDemoInTests?: boolean }).__moitaAllowDemoInTests =
    true;
  const { origin, close } = await listen();

  // Ana sayfa masa bağlantılarını yalnızca demo modunda listeler.
  const home = await (await fetch(origin)).text();
  const usesSupabase = SUPABASE_VARIABLES.some((name) => process.env[name]);
  if (usesSupabase || !home.includes("/t/demo-masa-1")) {
    await close();
    throw new Error(
      "TESTLER DURDURULDU: uygulama demo modunda açılmadı, hiçbir istek gönderilmedi.",
    );
  }
  return { origin, close };
}
