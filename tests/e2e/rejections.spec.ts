import {
  addButton,
  advance,
  cartBar,
  expect,
  login,
  placeOrder,
  STAFF_PASSCODE,
  test,
} from "./fixtures.ts";

test("geçersiz QR üç dilde açıklanır", async ({ open, request, origin }) => {
  const page = await open("/t/0123456789abcdef", { expectedErrors: /404/ });
  await expect(page.getByText("Bu QR kod geçerli değil")).toBeVisible();
  await expect(page.getByText("This QR code")).toBeVisible();
  await expect(page.getByText("Этот QR-код")).toBeVisible();
  for (const path of ["/t/demo-masa-41", "/t/%3Cx%3E", "/t/demo-masa-1/o/abc"]) {
    expect((await request.get(origin + path)).status(), path).toBe(404);
  }
});

test("sepetteyken tükenen ürün siparişe girmez", async ({ open, store }) => {
  const page = await open("/t/demo-masa-8");
  await addButton(page, "San Sebastian").click();
  const { products } = await store.getMenu();
  const cake = products.find((p) => p.name.tr === "San Sebastian");
  await store.setProductAvailability(cake?.id ?? 0, false);

  await cartBar(page).click();
  await page.getByRole("button", { name: "Siparişi gönder" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "San Sebastian",
  );
  expect(await store.listActiveOrders()).toHaveLength(0);
  await page.keyboard.press("Escape");
  await expect(page.getByText("Şu an yok", { exact: true })).toBeVisible();
  await expect(addButton(page, "San Sebastian")).toHaveCount(0);
});

test("başka masa siparişi göremez", async ({ open, store, request, origin }) => {
  const order = await placeOrder(store, 5, ["Latte"], { note: "gizli not" });
  await advance(store, order, "preparing", "ready");
  const own = `/t/demo-masa-5/o/${order.id}`;
  const other = `/t/demo-masa-6/o/${order.id}`;
  expect((await request.get(origin + own)).status()).toBe(200);
  expect((await request.get(`${origin}${other}/status`)).status()).toBe(404);

  const page = await open(other, { expectedErrors: /404/ });
  await expect(page.getByText("gizli not")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Değerlendirmeyi gönder" }),
  ).toHaveCount(0);
});

test("yanlış şifre girişi reddeder, 8 denemeden sonra kilitler", async ({
  open,
}) => {
  const page = await open("/barista");
  for (let attempt = 1; attempt <= 8; attempt++) {
    await login(page, `yanlis-${attempt}`);
    await expect(page.getByText("Şifre yanlış.")).toBeVisible();
  }
  await login(page, STAFF_PASSCODE);
  await expect(page.getByText("çok fazla hatalı deneme")).toBeVisible();
  expect((await page.request.get("/barista/orders")).status()).toBe(401);
});
