import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveSiteUrl } from "../src/lib/site-url.ts";

const REQUEST = "https://moita.vercel.app";

test("QR adresi önce SITE_URL'den alınır", () => {
  assert.deepEqual(resolveSiteUrl(" https://menu.moitacoffee.com/ ", REQUEST), {
    base: "https://menu.moitacoffee.com",
    warning: null,
  });
});

test("SITE_URL boş ya da geçersizse istek adresi ve uyarı", () => {
  for (const bad of [undefined, "", "menu.moitacoffee.com", "ftp://a.com"]) {
    const { base, warning } = resolveSiteUrl(bad, REQUEST);
    assert.equal(base, REQUEST);
    assert.ok(warning, String(bad));
  }
});

test("yerel adres uyarı verir", () => {
  for (const host of ["localhost:3000", "192.168.1.4", "172.20.0.1", "[::1]"]) {
    assert.ok(resolveSiteUrl(`http://${host}`, REQUEST).warning, host);
  }
  assert.equal(resolveSiteUrl("https://172.40.0.1", REQUEST).warning, null);
});
