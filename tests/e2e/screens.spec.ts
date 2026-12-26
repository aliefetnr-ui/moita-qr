import type { Page } from "@playwright/test";
import {
  addButton,
  ADMIN_PASSCODE,
  advance,
  cartBar,
  expect,
  login,
  PHONE,
  placeOrder,
  TABLET,
  test,
} from "./fixtures.ts";

/** Yatay taşma, 40 pikselden küçük dokunma hedefi, adsız öğe ve başlık düzeni. */
function findProblems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const problems: string[] = [];
    if (document.documentElement.scrollWidth > innerWidth) {
      problems.push("yatay taşma");
    }
    const describe = (element: Element) =>
      `${element.tagName} "${element.textContent?.trim().slice(0, 30)}"`;
    const targets = document.querySelectorAll<HTMLElement>(
      "a, button, summary, select, textarea, input:not([type=radio], [type=checkbox]), label:has([type=radio], [type=checkbox])",
    );
    for (const target of targets) {
      if (!target.checkVisibility()) continue;
      const { width, height } = target.getBoundingClientRect();
      if (width < 40 || height < 40) {
        problems.push(`küçük hedef: ${describe(target)} ${width}x${height}`);
      }
      const isLabelled =
        target.textContent?.trim() ||
        target.ariaLabel ||
        (target as HTMLInputElement).labels?.length;
      if (!isLabelled) problems.push(`adsız: ${target.outerHTML.slice(0, 80)}`);
    }
    const levels = [...document.querySelectorAll("h1, h2, h3, h4")]
      .filter((heading) => heading.checkVisibility())
      .map((heading) => Number(heading.tagName[1]));
    if (levels.filter((level) => level === 1).length !== 1) {
      problems.push("sayfada tek h1 yok");
    }
    levels.forEach((level, i) => {
      if (level > (levels[i - 1] ?? level) + 1) problems.push("başlık atlanmış");
    });
    return problems;
  });
}

for (const [device, viewport] of [
  ["telefon", PHONE],
  ["tablet", TABLET],
] as const) {
  test(`ekranlar ${device} boyutunda sağlam`, async ({ open, store }, info) => {
    const check = async (page: Page, name: string) => {
      await page.evaluate(() => document.fonts.ready);
      // Dokununca küçülen düğme, animasyonu bitmeden olduğundan küçük ölçülür.
      await page.evaluate(async () => {
        await Promise.allSettled(
          document.getAnimations().map((animation) => animation.finished),
        );
      });
      await page.screenshot({
        path: info.outputPath(`${name}.png`),
        fullPage: true,
        // iPhone'un 3 kat çözünürlüğünde uzun sayfalar görüntü sınırını aşıyor.
        scale: "css",
      });
      expect(await findProblems(page), name).toEqual([]);
    };
    const { products } = await store.getMenu();
    await store.setProductAvailability(products[4]?.id ?? 0, false);
    const ready = await placeOrder(
      store,
      31,
      ["Tereyağlı kruvasan", "Chemex (2 kişilik)"],
      { note: "Без сахара, пожалуйста. ".repeat(6), lang: "ru" },
    );
    await advance(store, ready, "preparing", "ready");
    await placeOrder(store, 12, ["Latte", "V60"], { note: "yulaf sütü" });
    await advance(store, await placeOrder(store, 7, ["Çay"]), "preparing");

    await check(await open("/", { viewport }), "ana-sayfa");
    const menu = await open("/t/demo-masa-5", { viewport });
    await addButton(menu, "Latte").click();
    await check(menu, "menu");
    await cartBar(menu).click();
    await check(menu, "sepet");
    await check(
      await open("/t/demo-masa-5", { viewport, locale: "ru-RU" }),
      "menu-ru",
    );
    await check(
      await open(`/t/demo-masa-31/o/${ready.id}`, {
        viewport,
        locale: "ru-RU",
      }),
      "bilet-ru",
    );

    const staff = await open("/barista", { viewport });
    await check(staff, "giris");
    await login(staff, ADMIN_PASSCODE);
    await expect(staff.getByText("yulaf sütü")).toBeVisible();
    await staff.getByText(/^Ürünler/).click();
    await check(staff, "barista");
    for (const [path, name, content] of [
      ["/admin", "yonetim-menu", "Espresso bazlı"],
      ["/admin?sekme=masalar", "yonetim-masalar", "Masa sayısı"],
      [
        "/admin?sekme=degerlendirmeler",
        "yonetim-degerlendirmeler",
        "Henüz değerlendirme yok.",
      ],
      ["/admin/qr", "qr", "Bu QR’ları henüz basma."],
    ] as const) {
      await staff.goto(path);
      // Oturum düşerse giriş ekranı denetlenip test yanlışlıkla geçmesin.
      await expect(staff.getByText(content).first()).toBeVisible();
      await check(staff, name);
    }
  });
}
