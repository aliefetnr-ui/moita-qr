import "server-only";

export type DataMode = "demo" | "supabase";

/** Yarım kalmış bir Supabase ayarı, canlı siteyi sessizce demo moduna düşürmesin. */
export function getDataMode(): DataMode {
  const hasUrl = Boolean(process.env.SUPABASE_URL?.trim());
  const hasKey = Boolean(process.env.SUPABASE_SECRET_KEY?.trim());
  if (hasUrl !== hasKey) {
    const missing = hasUrl ? "SUPABASE_SECRET_KEY" : "SUPABASE_URL";
    throw new Error(
      `${missing} boş. Supabase için iki değişkeni de doldur, demo modu için ikisini de boş bırak.`,
    );
  }
  return hasUrl ? "supabase" : "demo";
}
