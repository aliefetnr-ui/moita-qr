import { defineConfig, devices } from "@playwright/test";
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
  use: { screenshot: "only-on-failure" },
  projects: [
    // Bilgisayardaki Edge kullanılır; ayrıca indirmek gerekmez.
    { name: "edge", use: { channel: "msedge" } },
    // Safari'nin motoru. Bir kez kurulur: npx playwright install webkit
    { name: "safari", use: { ...devices["Desktop Safari"] } },
    {
      name: "iphone",
      use: { ...devices["iPhone 15"] },
      // iPhone projesi her sayfayı telefonun kendi ekran boyutunda açar.
      grepInvert: /tablet boyutunda/,
    },
  ],
});
