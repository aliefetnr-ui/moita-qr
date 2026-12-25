import "server-only";
import { getDataMode } from "../env.ts";
import { createMemoryStore } from "./memory.ts";
import type { Store } from "./types.ts";

// Geliştirme sunucusu modülleri yeniden yüklediğinde demo verisi kaybolmasın.
const holder = globalThis as typeof globalThis & { __moitaDemoStore?: Store };

export function getStore(): Store {
  if (getDataMode() === "supabase") {
    throw new Error(
      "Supabase deposu henüz yazılmadı (yapım sırası, 6. adım). Demo modu için SUPABASE_URL ve SUPABASE_SECRET_KEY değerlerini boş bırak.",
    );
  }
  return (holder.__moitaDemoStore ??= createMemoryStore());
}
