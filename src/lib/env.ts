import "server-only";

export type DataMode = "demo" | "supabase";

const REQUIRED_IN_PRODUCTION = [
  "SUPABASE_URL",
  "SUPABASE_SECRET_KEY",
  "STAFF_PASSCODE",
  "ADMIN_PASSCODE",
  "SESSION_SECRET",
] as const;

// Testler derlenmiş uygulamayı demo modunda açar (tests/support/demo-server.ts).
// Ortam değişkeni değil: yanlış bir ayar yayındaki siteyi demo moduna düşüremez.
const holder = globalThis as typeof globalThis & {
  __moitaAllowDemoInTests?: boolean;
};

function isProduction(): boolean {
  if (process.env.VERCEL || process.env.VERCEL_ENV) return true;
  return (
    process.env.NODE_ENV === "production" && !holder.__moitaAllowDemoInTests
  );
}

/** Yayında zorunlu olup eksik kalan değişkenlerin adları; geliştirmede hep boş. */
export function getMissingSettings(): string[] {
  if (!isProduction()) return [];
  return REQUIRED_IN_PRODUCTION.filter((name) => !process.env[name]?.trim());
}

/** Yarım kalmış bir ayar, canlı siteyi sessizce demo moduna düşürmesin. */
export function getDataMode(): DataMode {
  const missing = getMissingSettings();
  if (missing.length > 0) {
    throw new Error(`Ortam değişkeni eksik: ${missing.join(", ")}`);
  }
  const hasUrl = Boolean(process.env.SUPABASE_URL?.trim());
  const hasKey = Boolean(process.env.SUPABASE_SECRET_KEY?.trim());
  if (hasUrl !== hasKey) {
    const empty = hasUrl ? "SUPABASE_SECRET_KEY" : "SUPABASE_URL";
    throw new Error(
      `${empty} boş. Supabase için iki değişkeni de doldur, demo modu için ikisini de boş bırak.`,
    );
  }
  return hasUrl ? "supabase" : "demo";
}
