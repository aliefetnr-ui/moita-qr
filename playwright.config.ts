import { defineConfig } from "@playwright/test";
import { assertNoSupabase } from "./tests/support/demo-server.ts";

// Gerçek veritabanı ayarı varsa tek bir test bile başlamadan durur.
assertNoSupabase();

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  reporter: "list",
  fullyParallel: true,
  // Her işçi kendi demo sunucusunu açar.
  workers: 4,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  use: {
    // Bilgisayardaki Edge kullanılır; ayrıca tarayıcı indirmek gerekmez.
    channel: "msedge",
    screenshot: "only-on-failure",
  },
});
