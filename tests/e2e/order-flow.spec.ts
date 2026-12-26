import {
  addButton,
  ADMIN_PASSCODE,
  cartBar,
  expect,
  login,
  ORDER_URL,
  STAFF_PASSCODE,
  TABLET,
  test,
} from "./fixtures.ts";

test("menüden değerlendirmeye bütün akış", async ({ open }) => {
  const board = await open("/barista", { viewport: TABLET });
  await login(board, STAFF_PASSCODE);
  await expect(board.getByText("Yeni sipariş yok.")).toBeVisible();

  const guest = await open("/t/demo-masa-12");
  await expect(guest.getByText("Masa 12")).toBeVisible();
  await addButton(guest, "Latte").click();
  await addButton(guest, "Latte").click();
  await addButton(guest, "Flat White").click();
  await expect(cartBar(guest)).toContainText("3 ürün");
  await expect(cartBar(guest)).toContainText("₺565");
  await cartBar(guest).click();
  await guest.getByLabel("Sipariş notu").fill("yulaf sütü, şekersiz");
  await guest.getByRole("button", { name: "Siparişi gönder" }).click();
  await guest.waitForURL(ORDER_URL);

  // Brif: yeni sipariş panoda en geç 3 saniyede görünür.
  const card = board.getByRole("listitem", { name: "Masa 12, sipariş 1" });
  await expect(card).toBeVisible({ timeout: 3_000 });
  await expect(card).toContainText("yulaf sütü, şekersiz");
  await expect(guest.getByText("₺565")).toBeVisible();

  for (const [button, status] of [
    ["Hazırlamaya başla", "Baristalar siparişini hazırlıyor."],
    ["Hazır", "Siparişin hazır, birazdan masanda."],
    ["Servis edildi", "Siparişin masanda. Afiyet olsun."],
  ] as const) {
    await card.getByRole("button", { name: button, exact: true }).click();
    await expect(guest.getByText(status)).toBeVisible();
  }

  // Kafe puanı zorunlu; eksikse yazılan yorum silinmez.
  const send = guest.getByRole("button", { name: "Değerlendirmeyi gönder" });
  await guest.getByLabel("Yorumun").fill("Çok güzeldi");
  await send.click();
  await expect(
    guest.getByText("Göndermek için Moita'ya yıldız ver."),
  ).toBeVisible();
  await expect(guest.getByLabel("Yorumun")).toHaveValue("Çok güzeldi");
  const stars = (name: string | RegExp) =>
    guest.getByRole("group", { name }).locator("label");
  await stars(/Moita/).nth(3).click();
  await stars("Latte").nth(4).click();
  await send.click();
  await expect(guest.getByText("Teşekkürler")).toBeVisible();
  await guest.reload();
  await expect(guest.getByText("Teşekkürler")).toBeVisible();
  await expect(send).toHaveCount(0);

  const admin = await open("/admin?sekme=degerlendirmeler");
  await login(admin, ADMIN_PASSCODE);
  await expect(admin.getByText("Çok güzeldi")).toBeVisible();
  await expect(
    admin.getByText("Kafe ortalaması, 1 değerlendirme"),
  ).toBeVisible();
  await expect(admin.getByText("Latte 5/5")).toBeVisible();
});

test("yanıt kaybolursa yeniden gönderim ikinci sipariş açmaz", async ({
  open,
  store,
}) => {
  const page = await open("/t/demo-masa-17", { expectedErrors: /ERR_FAILED/ });
  await addButton(page, "Çay").click();
  await cartBar(page).click();
  let isDropped = false;
  await page.route("**/t/demo-masa-17", async (route) => {
    if (isDropped || route.request().method() !== "POST") {
      return route.continue();
    }
    isDropped = true;
    // Sunucu siparişi alır ama telefon yanıtı görmez.
    await route.fetch();
    await route.abort();
  });
  const send = page.getByRole("button", { name: "Siparişi gönder" });
  await send.click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "iki kez oluşmaz",
  );
  await send.click();
  await page.waitForURL(ORDER_URL);
  expect(await store.listActiveOrders()).toHaveLength(1);
});

test("menü telefonun dilinde açılır ve dil değişir", async ({ open }) => {
  const page = await open("/t/demo-masa-7", { locale: "ru-RU" });
  const html = page.locator("html");
  await expect(html).toHaveAttribute("lang", "ru");
  await page
    .getByRole("button", { name: "Добавить в корзину: Капучино" })
    .click();
  await page.getByRole("button", { name: "EN, English" }).click();
  await expect(page.getByText("Table 7")).toBeVisible();
  await expect(html).toHaveAttribute("lang", "en");
  await page.reload();
  await expect(page.getByText("1 item")).toBeVisible();

  const german = await open("/t/demo-masa-7", { locale: "de-DE" });
  await expect(german.locator("html")).toHaveAttribute("lang", "en");
});

test("ana sayfada barista ve yönetici girişi ayrıdır", async ({ open }) => {
  const barista = await open("/");
  await barista.getByRole("link", { name: "Barista girişi" }).click();
  await expect(barista).toHaveURL(/\/barista$/);
  await expect(
    barista.getByRole("heading", { name: "Barista girişi" }),
  ).toBeVisible();
  await login(barista, STAFF_PASSCODE);
  await expect(barista.getByText("Yeni sipariş yok.")).toBeVisible();

  const admin = await open("/");
  await admin.getByRole("link", { name: "Yönetici girişi" }).click();
  await expect(admin).toHaveURL(/\/admin$/);
  await expect(
    admin.getByRole("heading", { name: "Yönetici girişi" }),
  ).toBeVisible();
  await login(admin, ADMIN_PASSCODE);
  await expect(
    admin.getByRole("heading", { name: "Yönetim", exact: true }),
  ).toBeVisible();

  // Yönetici iki ekran arasında şifre yazmadan geçer.
  await admin.getByRole("link", { name: "Barista panosu" }).click();
  await expect(admin.getByText("Yeni sipariş yok.")).toBeVisible();
  await admin.getByRole("link", { name: "Yönetim" }).click();
  await expect(admin).toHaveURL(/\/admin$/);
});

test("ana sayfada seçilen dil menüde de geçerli olur", async ({ open }) => {
  const page = await open("/");
  await expect(page.getByRole("link", { name: "Yol tarifi al" })).toBeVisible();
  await page.getByRole("button", { name: "EN, English" }).click();
  await expect(page.getByRole("link", { name: "Get directions" })).toBeVisible();
  await page.getByRole("button", { name: "RU, Русский" }).click();
  await expect(page.getByRole("link", { name: "Как добраться" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");

  await page.goto("/t/demo-masa-7");
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(
    page.getByRole("button", { name: "Добавить в корзину: Капучино" }),
  ).toBeVisible();
});
