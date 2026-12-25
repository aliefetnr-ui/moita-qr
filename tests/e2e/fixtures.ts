import { fork } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  expect,
  test as base,
  type Locator,
  type Page,
} from "@playwright/test";
import type { Store } from "../../src/lib/store/types.ts";
import type { Lang, Order, OrderStatus } from "../../src/lib/types.ts";
import type { ServerReply, ServerRequest } from "./server-process.ts";

export { ADMIN_PASSCODE, STAFF_PASSCODE } from "../support/demo-server.ts";
export { expect };

export const PHONE = { width: 375, height: 812 };
export const TABLET = { width: 768, height: 1024 };
export const ORDER_URL = /\/t\/[^/]+\/o\/[0-9a-f-]{36}$/;

type DemoServer = {
  origin: string;
  store: Store;
  reset: () => Promise<void>;
  setSiteUrl: (value: string) => Promise<void>;
  stop: () => void;
};

async function forkDemoServer(): Promise<DemoServer> {
  const child = fork(`${import.meta.dirname}/server-process.ts`, {
    // Playwright'ın kendi yükleyicisi alt sürece geçmesin.
    execArgv: [],
    env: { ...process.env, NODE_OPTIONS: "" },
  });
  const waiting = new Map<number, PromiseWithResolvers<unknown>>();
  const started = Promise.withResolvers<string>();
  child.on("message", (message: ServerReply) => {
    if ("origin" in message) started.resolve(message.origin);
    else if ("startError" in message) {
      started.reject(new Error(message.startError));
    } else {
      const call = waiting.get(message.id);
      waiting.delete(message.id);
      if (message.error) call?.reject(new Error(message.error));
      else call?.resolve(message.value);
    }
  });
  child.on("exit", (code) => {
    const error = new Error(`Demo sunucusu kapandı (${code}).`);
    started.reject(error);
    for (const call of waiting.values()) call.reject(error);
  });

  let lastId = 0;
  const call = (method: string, args: unknown[]) => {
    const request: ServerRequest = { id: ++lastId, method, args };
    const result = Promise.withResolvers<unknown>();
    waiting.set(request.id, result);
    child.send(request);
    return result.promise;
  };
  const store = new Proxy({} as Store, {
    // `then` yok: depo bir Promise sanılmasın.
    get: (_, method) =>
      typeof method === "string" && method !== "then"
        ? (...args: unknown[]) => call(method, args)
        : undefined,
  });
  return {
    origin: await started.promise,
    store,
    reset: async () => void (await call("reset", [])),
    setSiteUrl: async (value) => void (await call("setSiteUrl", [value])),
    stop: () => child.kill(),
  };
}

type OpenOptions = {
  viewport?: { width: number; height: number };
  locale?: string;
  /** Senaryonun bilerek yol açtığı konsol hataları */
  expectedErrors?: RegExp;
  initScript?: string;
};
type Open = (path: string, options?: OpenOptions) => Promise<Page>;

export const test = base.extend<
  { store: Store; origin: string; open: Open },
  { server: DemoServer }
>({
  server: [
    async ({}, use) => {
      const server = await forkDemoServer();
      await use(server);
      server.stop();
    },
    { scope: "worker" },
  ],

  origin: ({ server }, use) => use(server.origin),

  /** Her test 40 masalı, siparişsiz, yeni bir demo deposuyla başlar. */
  store: [
    async ({ server }, use) => {
      await server.reset();
      await use(server.store);
    },
    { auto: true },
  ],

  /** Ayrı bir cihaz gibi yeni sayfa açar; beklenmeyen konsol hatası testi düşürür. */
  open: async ({ browser, origin, isMobile, viewport: screen }, use) => {
    const errors: string[] = [];
    const pages: Page[] = [];
    await use(async (path, options = {}) => {
      const { locale = "tr-TR", expectedErrors } = options;
      const viewport = isMobile ? screen : (options.viewport ?? PHONE);
      const context = await browser.newContext({
        viewport,
        locale,
        baseURL: origin,
      });
      if (options.initScript) await context.addInitScript(options.initScript);
      const page = await context.newPage();
      pages.push(page);
      const record = (text: string) => {
        if (!expectedErrors?.test(text)) errors.push(text);
      };
      page.on("pageerror", (error) => record(String(error)));
      page.on("console", (message) => {
        const { url } = message.location();
        // Logo dosyası gelene kadar favicon yok.
        if (message.type() !== "error" || url.endsWith("/favicon.ico")) return;
        record(`${message.text()} ${url}`);
      });
      await page.goto(path);
      return page;
    });
    await Promise.all(pages.map((page) => page.context().close()));
    expect(errors, "konsol hataları").toEqual([]);
  },
});

export async function login(page: Page, passcode: string): Promise<void> {
  await page.getByLabel("Şifre").fill(passcode);
  const answered = page.waitForResponse(
    (response) => response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await answered;

  // Safari, Secure çerezi http://localhost adresine göndermez. Sitede HTTPS var;
  // burada yalnızca test tarayıcısındaki kopya yerel adrese uygun hale gelir.
  // Çerezin Secure olduğunu tests/http denetler.
  const context = page.context();
  if (context.browser()?.browserType().name() !== "webkit") return;
  const cookies = await context.cookies();
  const session = cookies.find((cookie) => cookie.name === "moita_session");
  if (!session) return;
  await context.clearCookies({ name: session.name });
  await context.addCookies([{ ...session, secure: false }]);
}

export const addButton = (page: Page, product: string): Locator =>
  page.getByRole("button", { name: `Sepete ekle: ${product}`, exact: true });

export const cartBar = (page: Page): Locator =>
  page.getByRole("button", { name: /Sepeti gör/ });

export const orderCard = (page: Page, order: Order): Locator =>
  page.getByRole("listitem", {
    name: `Masa ${order.tableNumber}, sipariş ${order.orderNo}`,
    exact: true,
  });

export async function placeOrder(
  store: Store,
  table: number,
  products: string[],
  { note = "", lang = "tr" }: { note?: string; lang?: Lang } = {},
): Promise<Order> {
  const menu = await store.getMenu();
  return store.placeOrder({
    token: `demo-masa-${table}`,
    clientKey: randomUUID(),
    note,
    lang,
    items: products.map((name) => {
      const product = menu.products.find((p) => p.name.tr === name);
      if (!product) throw new Error(`${name} örnek menüde yok.`);
      return { productId: product.id, qty: 1 };
    }),
  });
}

export async function advance(
  store: Store,
  order: Order,
  ...path: OrderStatus[]
): Promise<void> {
  let from = order.status;
  for (const to of path) {
    await store.setOrderStatus(order.id, { from, to });
    from = to;
  }
}
