// Demo sunucusunu Playwright'ın dışında, ayrı bir süreçte çalıştırır: Playwright
// kendi sürecindeki derlenmiş dosyaları da dönüştürmeye çalışıp bozuyor.
// Demo deposuna yalnızca süreçler arası kanaldan erişilir, HTTP adresi yoktur.
import type { Store } from "../../src/lib/store/types.ts";
import { startDemoServer } from "../support/demo-server.ts";

export type ServerRequest = { id: number; method: string; args: unknown[] };
export type ServerReply =
  | { origin: string }
  | { startError: string }
  | { id: number; value?: unknown; error?: string };

const holder = globalThis as typeof globalThis & { __moitaDemoStore?: Store };
const reply = (message: ServerReply) => process.send?.(message);

// Playwright kapanırsa sunucu da kapansın.
process.on("disconnect", () => process.exit());

try {
  const { origin } = await startDemoServer();

  const commands: Record<string, (value: string) => unknown> = {
    async reset() {
      delete holder.__moitaDemoStore;
      await fetch(origin);
    },
    setSiteUrl(value) {
      process.env.SITE_URL = value;
    },
  };

  process.on("message", async ({ id, method, args }: ServerRequest) => {
    try {
      const command = commands[method];
      const store = holder.__moitaDemoStore as unknown as Record<
        string,
        (...args: unknown[]) => unknown
      >;
      const value = command
        ? await command(String(args[0] ?? ""))
        : await store[method]?.(...args);
      reply({ id, value });
    } catch (error) {
      reply({ id, error: String(error) });
    }
  });
  reply({ origin });
} catch (error) {
  reply({ startError: String(error) });
}
