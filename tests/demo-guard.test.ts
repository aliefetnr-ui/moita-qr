import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { assertNoSupabase } from "./support/demo-server.ts";

const ROOT = `${import.meta.dirname}/..`;
const FAKE = { SUPABASE_URL: "https://ornek.invalid" };

test("Supabase değişkeni yoksa ya da boşsa testler çalışabilir", () => {
  assertNoSupabase({ NODE_ENV: "test" });
  assertNoSupabase({ NODE_ENV: "test", SUPABASE_URL: " " });
});

for (const [name, args] of [
  ["test:e2e", ["node_modules/@playwright/test/cli.js", "test"]],
  ["test:http", ["--test", "tests/http/permissions.test.ts"]],
] as const) {
  test(`${name} gerçek veritabanı ayarıyla başlamaz`, () => {
    // node:test alt süreci kendi çalıştırıcısı sanmasın.
    const { NODE_TEST_CONTEXT: _, ...env } = process.env;
    const result = spawnSync(process.execPath, args, {
      cwd: ROOT,
      env: { ...env, ...FAKE },
      encoding: "utf8",
    });
    const output = result.stdout + result.stderr;
    assert.notEqual(result.status, 0);
    assert.match(output, /TESTLER DURDURULDU: SUPABASE_URL/);
    assert.doesNotMatch(output, /ornek\.invalid/);
    assert.doesNotMatch(output, /Running \d+ tests|✔ /);
  });
}
