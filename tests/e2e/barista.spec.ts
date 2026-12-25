import {
  advance,
  expect,
  login,
  orderCard,
  placeOrder,
  STAFF_PASSCODE,
  TABLET,
  test,
} from "./fixtures.ts";

const COUNT_BEEPS = `
  window.beeps = 0;
  const start = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (...args) {
    window.beeps++;
    return start.apply(this, args);
  };
`;

test("yeni sipariş uyarır, geri alınan iptal uyarmaz", async ({
  open,
  store,
  browserName,
}) => {
  // Test WebKit'inde Web Audio yok; ses yalnızca Edge'de denetlenir.
  const hasAudio = browserName === "chromium";
  const page = await open("/barista", {
    viewport: TABLET,
    initScript: hasAudio ? COUNT_BEEPS : "window.beeps = 0;",
  });
  const beeps = () => page.evaluate<number>("window.beeps");
  await login(page, STAFF_PASSCODE);
  if (hasAudio) {
    await page.getByRole("button", { name: "Sesi aç" }).click();
    await expect(page.getByRole("button", { name: "Ses açık" })).toBeVisible();
  }
  const before = await beeps();
  const alerted = before + (hasAudio ? 2 : 0);

  const order = await placeOrder(store, 2, ["Latte"]);
  const card = orderCard(page, order);
  await expect(card).toBeVisible();
  await expect(page).toHaveTitle("(1) Yeni sipariş");
  await expect.poll(beeps).toBe(alerted);

  await card.getByRole("button", { name: "İptal", exact: true }).click();
  await card.getByRole("button", { name: "Vazgeç" }).click();
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "İptal", exact: true }).click();
  await card.getByRole("button", { name: "Evet, iptal et" }).click();
  await expect(page.getByText("Yeni sipariş yok.")).toBeVisible();

  await page.getByText("Son 2 saatte servis edilen").click();
  await card.getByRole("button", { name: "Geri al" }).click();
  await expect(
    card.getByRole("button", { name: "Hazırlamaya başla" }),
  ).toBeVisible();
  // İki sorgu boyunca bekle: ses ve başlık uyarısı çıkmamalı.
  await page.waitForTimeout(5_500);
  expect(await beeps()).toBe(alerted);
  await expect(page).not.toHaveTitle(/Yeni sipariş/);
});

test("ses açılınca iPhone'un sessiz modunu aşan ayar kullanılır", async ({
  open,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Test WebKit'inde Web Audio yok.");
  // Ayar yalnızca Safari'de var; burada taklit edilir. Sesin kendisi iPhone'da denenir.
  const page = await open("/barista", {
    initScript: `Object.defineProperty(navigator, "audioSession", { value: { type: "auto" } });`,
  });
  const session = () => page.evaluate<string>("navigator.audioSession.type");
  await login(page, STAFF_PASSCODE);
  await page.getByRole("button", { name: "Sesi aç" }).click();
  await expect(page.getByRole("button", { name: "Ses açık" })).toBeVisible();
  expect(await session()).toBe("playback");
  await page.getByRole("button", { name: "Ses açık" }).click();
  await expect(page.getByRole("button", { name: "Sesi aç" })).toBeVisible();
  expect(await session()).toBe("auto");
});

test("başka ekranda değişen sipariş iki kez ilerlemez", async ({
  open,
  store,
}) => {
  const order = await placeOrder(store, 3, ["Çay"]);
  const page = await open("/barista", {
    viewport: TABLET,
    expectedErrors: /ERR_FAILED/,
  });
  await login(page, STAFF_PASSCODE);
  const card = orderCard(page, order);
  await expect(card).toBeVisible();
  // Ekran eski kalsın: yenileme isteklerini kes.
  await page.route("**/barista/orders", (route) => route.abort());
  await advance(store, order, "preparing");
  await card.getByRole("button", { name: "Hazırlamaya başla" }).click();
  await expect(page.getByText("başka bir ekranda değişti")).toBeVisible();
  const [current] = await store.listActiveOrders();
  expect(current?.status).toBe("preparing");
});

test("bağlantı kopunca uyarır, dönünce toparlar", async ({ open }) => {
  const page = await open("/barista", {
    viewport: TABLET,
    expectedErrors: /ERR_INTERNET_DISCONNECTED|WebKit encountered an internal/,
  });
  await login(page, STAFF_PASSCODE);
  await expect(page.getByText("Yeni sipariş yok.")).toBeVisible();
  await page.context().setOffline(true);
  await expect(page.getByText("Bağlantı yok.")).toBeVisible();
  await page.context().setOffline(false);
  await expect(page.getByText("Bağlantı yok.")).toHaveCount(0);
});
