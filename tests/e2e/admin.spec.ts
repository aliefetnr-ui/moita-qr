import QRCode from "qrcode";
import {
  addButton,
  ADMIN_PASSCODE,
  expect,
  login,
  placeOrder,
  STAFF_PASSCODE,
  TABLET,
  test,
} from "./fixtures.ts";

test("menü düzenleme müşteri ekranına yansır", async ({ open }) => {
  const admin = await open("/admin");
  await login(admin, ADMIN_PASSCODE);
  const guest = await open("/t/demo-masa-5");
  const dialog = admin.getByRole("dialog");
  const save = dialog.getByRole("button", { name: "Kaydet" });

  const latte = admin.getByRole("switch", { name: "Latte satışta", exact: true });
  await latte.click();
  await expect(latte).toHaveAttribute("aria-checked", "false");
  await expect(async () => {
    await guest.reload();
    await expect(addButton(guest, "Latte")).toHaveCount(0, { timeout: 500 });
  }).toPass();

  await admin.getByRole("button", { name: "Düzenle: Mocha", exact: true }).click();
  await dialog.getByLabel("Fiyat (TL)").fill("12,345");
  await save.click();
  await expect(dialog.getByRole("alert")).toContainText("185,50 gibi");
  await dialog.getByLabel("Fiyat (TL)").fill("215,50");
  await save.click();
  await expect(admin.getByText("₺215,50")).toBeVisible();

  await admin.getByRole("button", { name: "Kategori ekle" }).click();
  await dialog.getByLabel("Ad, Türkçe").fill("Kahvaltı");
  await save.click();
  await admin
    .getByRole("button", { name: "Kahvaltı kategorisine ürün ekle" })
    .click();
  await dialog.getByLabel("Ad, Türkçe").fill("Simit <b>");
  await dialog.getByLabel("Fiyat (TL)").fill("45");
  await save.click();
  await expect(dialog).toHaveCount(0);
  await guest.reload();
  await expect(guest.getByRole("heading", { name: "Simit <b>" })).toBeVisible();
  await expect(guest.getByText("₺215,50")).toBeVisible();

  const deleteCategory = async () => {
    await admin.getByRole("button", { name: "Sil: Kahvaltı kategorisi" }).click();
    await dialog.getByRole("button", { name: "Kategoriyi sil" }).click();
  };
  await deleteCategory();
  await expect(dialog.getByRole("alert")).toContainText(
    "Bu kategoride ürün var",
  );
  await dialog.getByRole("button", { name: "Vazgeç" }).click();
  await admin.getByRole("button", { name: "Sil: Simit <b>" }).click();
  await dialog.getByRole("button", { name: "Ürünü sil" }).click();
  await expect(dialog).toHaveCount(0);
  await deleteCategory();
  await expect(admin.getByRole("heading", { name: "Kahvaltı" })).toHaveCount(0);
});

test("ürün fotoğrafı eklenir, menüde görünür, kaldırılır", async ({ open }) => {
  const admin = await open("/admin");
  await login(admin, ADMIN_PASSCODE);
  const guest = await open("/t/demo-masa-5");
  const dialog = admin.getByRole("dialog");
  const edit = admin.getByRole("button", { name: "Düzenle: Mocha", exact: true });
  const input = dialog.locator("input[type=file]");
  const photo = guest
    .getByRole("listitem")
    .filter({ has: guest.getByRole("heading", { name: "Mocha" }) })
    .locator("img");
  await expect(photo).toHaveCount(0);

  await edit.click();
  await input.setInputFiles({
    name: "bozuk.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from("fotoğraf değil"),
  });
  await expect(dialog.getByText("Bu dosya açılamadı.")).toBeVisible();
  await input.setInputFiles("tests/support/yatay-foto.jpg");
  await expect(dialog.getByRole("img", { name: "Yeni fotoğraf" })).toBeVisible();
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toHaveCount(0);

  await guest.reload();
  await expect(photo).toHaveAttribute("src", /^\/foto\/[0-9a-f]{24}\.jpg$/);
  await photo.scrollIntoViewIfNeeded();
  await expect
    .poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBe(640);

  await edit.click();
  await dialog.getByRole("button", { name: "Fotoğrafı kaldır" }).click();
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toHaveCount(0);
  await guest.reload();
  await expect(photo).toHaveCount(0);
});

test("masa sayısı ve QR yenileme", async ({ open, store }) => {
  await placeOrder(store, 40, ["Çay"]);
  const page = await open("/admin?sekme=masalar");
  await login(page, ADMIN_PASSCODE);
  const dialog = page.getByRole("dialog");
  const status = async (path: string) => (await page.request.get(path)).status();

  await page.getByLabel("Masa sayısı").fill("38");
  await page.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toContainText("Açık siparişi olan masalar: 40");
  await dialog.getByRole("button", { name: "Masaları kapat" }).click();
  await expect(page.getByText("Kapalı")).toHaveCount(2);
  expect(await status("/t/demo-masa-40")).toBe(404);

  await page.getByLabel("Masa sayısı").fill("42");
  await page.getByRole("button", { name: "Kaydet" }).click();
  await expect(page.getByText("Masa sayısı 42 oldu.")).toBeVisible();
  expect(await status("/t/demo-masa-40")).toBe(200);

  await page
    .getByRole("button", { name: "QR’ı yenile: Masa 5", exact: true })
    .click();
  await dialog.getByRole("button", { name: "QR’ı yenile" }).click();
  await expect(dialog).toHaveCount(0);
  expect(await status("/t/demo-masa-5")).toBe(404);
  const link = page.getByRole("link", { name: /^Masa 5 QR/ });
  await expect(link).toHaveAttribute("href", /^\/t\/[0-9a-f]{16}$/);
  expect(await status((await link.getAttribute("href")) ?? "")).toBe(200);
});

test("QR çıktısı 7 sayfa, adresler doğru, yerel adreste uyarır", async ({
  open,
  origin,
  server,
  browserName,
}) => {
  const page = await open("/admin/qr", { viewport: TABLET });
  await login(page, ADMIN_PASSCODE);
  const warning = page.getByText("Bu QR’ları henüz basma.");
  await expect(warning).toBeVisible();

  const expectQr = async (table: number, base: string) => {
    const svg = await QRCode.toString(`${base}/t/demo-masa-${table}`, {
      type: "svg",
      errorCorrectionLevel: "M",
      margin: 4,
    });
    const modules = /stroke[^>]* d="([^"]+)"/.exec(svg)?.[1];
    expect(modules).toBeTruthy();
    await expect(
      page
        .getByRole("img", { name: `Masa ${table} QR kodu`, exact: true })
        .locator("path")
        .last(),
    ).toHaveAttribute("d", modules ?? "");
  };
  await expectQr(1, origin);

  await server.setSiteUrl("https://menu.example.com");
  try {
    await page.reload();
    await expect(warning).toHaveCount(0);
    for (const table of [1, 12, 40]) {
      await expectQr(table, "https://menu.example.com");
    }
  } finally {
    await server.setSiteUrl("");
  }

  // PDF çıktısını yalnızca Chromium tabanlı tarayıcılar üretebiliyor.
  if (browserName === "chromium") {
    const pdf = await page.pdf({ preferCSSPageSize: true });
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page\b/g);
    expect(pages).toHaveLength(7);
  }
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: "Yazdır" })).toBeHidden();
  await expect(page.getByText("Masa 40")).toBeVisible();
});

test("barista yönetim paneline giremez", async ({ open }) => {
  const page = await open("/admin");
  await login(page, STAFF_PASSCODE);
  await expect(page.getByText("Barista olarak giriş yaptın.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Kategori ekle" })).toHaveCount(0);
});

test("barista panosunda yönetim bağlantısı yok, adresi elle açınca giremez", async ({
  open,
}) => {
  const page = await open("/barista");
  await login(page, STAFF_PASSCODE);
  await expect(page.getByText("Yeni sipariş yok.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Yönetim" })).toHaveCount(0);
  await expect(page.locator('a[href^="/admin"]')).toHaveCount(0);

  for (const path of ["/admin", "/admin?sekme=degerlendirmeler", "/admin/qr"]) {
    await page.goto(path);
    await expect(page.getByText("Barista olarak giriş yaptın.")).toBeVisible();
    await expect(page.getByLabel("Şifre")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Yönetim" })).toHaveCount(0);
  }
});
