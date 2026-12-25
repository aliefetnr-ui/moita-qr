import "server-only";
import { getDataMode } from "../env.ts";
import { createMemoryStore } from "./memory.ts";
import { createSupabaseStore } from "./supabase.ts";
import type { Store } from "./types.ts";

// Geliştirme sunucusu modülleri yeniden yüklediğinde demo verisi kaybolmasın.
const holder = globalThis as typeof globalThis & { __moitaDemoStore?: Store };

let supabaseStore: Store | undefined;

export function getStore(): Store {
  if (getDataMode() === "supabase") {
    return (supabaseStore ??= createSupabaseStore(
      process.env.SUPABASE_URL?.trim() ?? "",
      process.env.SUPABASE_SECRET_KEY?.trim() ?? "",
    ));
  }
  return (holder.__moitaDemoStore ??= createMemoryStore());
}
