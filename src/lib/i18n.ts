import { LANGS, type Lang, type Localized } from "./types.ts";

export const DEFAULT_LANG: Lang = "tr";

const CAFE_TIME_ZONE = "Europe/Istanbul";

const LOCALES: Record<Lang, string> = { tr: "tr-TR", en: "en-GB", ru: "ru-RU" };

type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & {
  other: string;
};

const tr = {
  table: "Masa {n}",
  language: "Dil",
  categories: "Kategoriler",
  myOrders: "Siparişlerim",
  soldOut: "Şu an yok",
  add: "Sepete ekle: {name}",
  remove: "Bir azalt: {name}",
  inCart: "{name}, sepette {n}",
  ratingLabel: "5 üzerinden {average}, {n} değerlendirme",
  cart: "Sepetin",
  viewCart: "Sepeti gör",
  itemCount: { one: "{n} ürün", other: "{n} ürün" } as PluralForms,
  emptyCart: "Sepetin boş. Menüden bir şey ekle.",
  close: "Kapat",
  note: "Sipariş notu",
  notePlaceholder: "Yulaf sütü, şekersiz…",
  total: "Toplam",
  submit: "Siparişi gönder",
  submitting: "Gönderiliyor…",
  payment: "Ödeme kasada ya da masada alınır.",
  orderReceived: "Siparişin alındı",
  backToMenu: "Menüye dön",
  orderNotFound:
    "Bu sipariş bu masada bulunamadı. Menüye dönüp yeni sipariş verebilir ya da kasaya sorabilirsin.",
  changedUnavailable: "Şu an yok, sepetinden çıkardık: {names}.",
  changedPrice: "Fiyatı değişti: {names}.",
  changedAction: "Sepetini kontrol edip tekrar gönder.",
  errorTooManyOpen:
    "Bu masanın hazırlanmayı bekleyen 5 siparişi var. Biri hazır olunca tekrar gönder ya da kasaya söyle.",
  errorTooManyLines:
    "Bir siparişte en fazla 30 farklı ürün olabilir. Birkaçını çıkarıp tekrar gönder.",
  errorTable:
    "Bu QR kod artık geçerli değil. Masadaki kodu yeniden okut ya da kasaya söyle.",
  errorNetwork:
    "Yanıt alınamadı. Bağlantını kontrol et ve sepetini değiştirmeden tekrar gönder. Siparişin iki kez oluşmaz.",
  errorUnknown:
    "Sipariş kaydedilemedi. Biraz sonra tekrar gönder ya da kasaya söyle.",
  order: "Sipariş #{n}",
  noteShort: "Not",
  steps: {
    new: "Alındı",
    preparing: "Hazırlanıyor",
    ready: "Hazır",
    served: "Masanda",
  },
  statusText: {
    new: "Siparişin baristalara ulaştı.",
    preparing: "Baristalar siparişini hazırlıyor.",
    ready: "Siparişin hazır, birazdan masanda.",
    served: "Siparişin masanda. Afiyet olsun.",
    cancelled:
      "Bu sipariş iptal edildi. Nedenini kasaya sorabilir ya da menüden yeni sipariş verebilirsin.",
  },
  progress: "Sipariş durumu",
  statusStale: "Bağlantı yok, durum güncel olmayabilir. Yeniden deniyoruz.",
  ratingTitle: "Nasıl buldun?",
  rateProducts: "İstersen içtiklerini ve yediklerini de puanla.",
  rateCafe: "Moita'yı puanla",
  required: "zorunlu",
  stars: { one: "{n} yıldız", other: "{n} yıldız" } as PluralForms,
  comment: "Yorumun (isteğe bağlı)",
  submitRating: "Değerlendirmeyi gönder",
  cafeScoreMissing: "Göndermek için Moita'ya yıldız ver.",
  ratingThanks: "Teşekkürler, değerlendirmen bize ulaştı.",
  errorRating:
    "Değerlendirme kaydedilemedi. Bağlantını kontrol edip tekrar gönder.",
};

export type Dictionary = typeof tr;

const en: Dictionary = {
  table: "Table {n}",
  language: "Language",
  categories: "Categories",
  myOrders: "My orders",
  soldOut: "Not available now",
  add: "Add to cart: {name}",
  remove: "Remove one: {name}",
  inCart: "{name}, {n} in cart",
  ratingLabel: "{average} out of 5, {n} ratings",
  cart: "Your cart",
  viewCart: "View cart",
  itemCount: { one: "{n} item", other: "{n} items" },
  emptyCart: "Your cart is empty. Add something from the menu.",
  close: "Close",
  note: "Order note",
  notePlaceholder: "Oat milk, no sugar…",
  total: "Total",
  submit: "Send order",
  submitting: "Sending…",
  payment: "Pay at the counter or at your table.",
  orderReceived: "Order received",
  backToMenu: "Back to menu",
  orderNotFound:
    "This order was not found at this table. Go back to the menu to order again, or ask at the counter.",
  changedUnavailable: "Not available now, removed from your cart: {names}.",
  changedPrice: "Price changed: {names}.",
  changedAction: "Check your cart and send it again.",
  errorTooManyOpen:
    "This table already has 5 orders waiting. Send again when one is ready, or tell the counter.",
  errorTooManyLines:
    "One order can hold up to 30 different products. Remove a few and send again.",
  errorTable:
    "This QR code is no longer valid. Scan the code on your table again, or tell the counter.",
  errorNetwork:
    "No response. Check your connection and send again without changing your cart. Your order will not be placed twice.",
  errorUnknown:
    "The order was not saved. Send it again in a moment, or tell the counter.",
  order: "Order #{n}",
  noteShort: "Note",
  steps: {
    new: "Received",
    preparing: "Preparing",
    ready: "Ready",
    served: "Served",
  },
  statusText: {
    new: "Your order has reached the baristas.",
    preparing: "The baristas are preparing your order.",
    ready: "Your order is ready and will be at your table shortly.",
    served: "Your order is at your table. Enjoy!",
    cancelled:
      "This order was cancelled. Ask at the counter why, or place a new order from the menu.",
  },
  progress: "Order status",
  statusStale: "No connection, the status may be out of date. Trying again.",
  ratingTitle: "How was it?",
  rateProducts: "You can also rate what you had.",
  rateCafe: "Rate Moita",
  required: "required",
  stars: { one: "{n} star", other: "{n} stars" },
  comment: "Your comment (optional)",
  submitRating: "Send rating",
  cafeScoreMissing: "Give Moita a star rating to send.",
  ratingThanks: "Thank you, we received your rating.",
  errorRating:
    "The rating was not saved. Check your connection and send it again.",
};

const ru: Dictionary = {
  table: "Стол {n}",
  language: "Язык",
  categories: "Категории",
  myOrders: "Мои заказы",
  soldOut: "Сейчас нет",
  add: "Добавить в корзину: {name}",
  remove: "Убрать одну порцию: {name}",
  inCart: "{name}, в корзине: {n}",
  ratingLabel: "{average} из 5, оценок: {n}",
  cart: "Ваша корзина",
  viewCart: "Корзина",
  itemCount: {
    one: "{n} позиция",
    few: "{n} позиции",
    many: "{n} позиций",
    other: "{n} позиции",
  },
  emptyCart: "Корзина пуста. Добавьте что-нибудь из меню.",
  close: "Закрыть",
  note: "Комментарий к заказу",
  notePlaceholder: "На овсяном молоке, без сахара…",
  total: "Итого",
  submit: "Отправить заказ",
  submitting: "Отправляем…",
  payment: "Оплата на кассе или за столом.",
  orderReceived: "Заказ принят",
  backToMenu: "Вернуться в меню",
  orderNotFound:
    "Такого заказа за этим столом нет. Вернитесь в меню, чтобы сделать новый, или спросите на кассе.",
  changedUnavailable: "Сейчас нет, убрали из корзины: {names}.",
  changedPrice: "Цена изменилась: {names}.",
  changedAction: "Проверьте корзину и отправьте заказ ещё раз.",
  errorTooManyOpen:
    "У этого стола уже 5 заказов в очереди. Отправьте ещё раз, когда один будет готов, или скажите на кассе.",
  errorTooManyLines:
    "В одном заказе может быть до 30 разных позиций. Уберите несколько и отправьте ещё раз.",
  errorTable:
    "Этот QR-код больше не действует. Отсканируйте код на столе ещё раз или скажите на кассе.",
  errorNetwork:
    "Нет ответа. Проверьте соединение и отправьте ещё раз, не меняя корзину. Заказ не задвоится.",
  errorUnknown:
    "Заказ не сохранён. Отправьте ещё раз чуть позже или скажите на кассе.",
  order: "Заказ #{n}",
  noteShort: "Комментарий",
  steps: {
    new: "Принят",
    preparing: "Готовится",
    ready: "Готов",
    served: "На столе",
  },
  statusText: {
    new: "Бариста получили ваш заказ.",
    preparing: "Бариста готовят ваш заказ.",
    ready: "Заказ готов, скоро он будет у вас на столе.",
    served: "Заказ у вас на столе. Приятного аппетита!",
    cancelled:
      "Этот заказ отменён. Уточните причину на кассе или сделайте новый заказ в меню.",
  },
  progress: "Статус заказа",
  statusStale: "Нет связи, статус мог устареть. Пробуем ещё раз.",
  ratingTitle: "Как вам у нас?",
  rateProducts: "Можно оценить и то, что вы заказали.",
  rateCafe: "Оцените Moita",
  required: "обязательно",
  stars: {
    one: "{n} звезда",
    few: "{n} звезды",
    many: "{n} звёзд",
    other: "{n} звезды",
  },
  comment: "Ваш отзыв (по желанию)",
  submitRating: "Отправить оценку",
  cafeScoreMissing: "Чтобы отправить, поставьте оценку Moita.",
  ratingThanks: "Спасибо, мы получили вашу оценку.",
  errorRating:
    "Оценка не сохранена. Проверьте соединение и отправьте ещё раз.",
};

const DICTIONARIES: Record<Lang, Dictionary> = { tr, en, ru };

export function getDictionary(lang: Lang): Dictionary {
  return DICTIONARIES[lang];
}

export function localize(text: Localized, lang: Lang): string {
  return text[lang] || text.tr;
}

export function fill(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    String(values[key] ?? match),
  );
}

export function plural(forms: PluralForms, n: number, lang: Lang): string {
  const rule = new Intl.PluralRules(LOCALES[lang]).select(n);
  return fill(forms[rule] ?? forms.other, { n });
}

export function formatPrice(kurus: number, lang: Lang): string {
  const amount = new Intl.NumberFormat(LOCALES[lang], {
    minimumFractionDigits: kurus % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(kurus / 100);
  return `₺${amount}`;
}

export function formatAverage(average: number, lang: Lang): string {
  return new Intl.NumberFormat(LOCALES[lang], {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(average);
}

/** Yönetim ekranları için: "25.12.2026 16:42" */
export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat(LOCALES.tr, {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: CAFE_TIME_ZONE,
  }).format(new Date(iso));
}

/** Kafenin saati; telefon başka bir saat diliminde olabilir. */
export function formatTime(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(LOCALES[lang], {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: CAFE_TIME_ZONE,
  }).format(new Date(iso));
}

/**
 * Accept-Language başlığındaki en çok istenen desteklenen dil.
 * Yalnızca başka diller isteniyorsa İngilizce, dil bilgisi yoksa Türkçe.
 */
export function detectLang(acceptLanguage: string | null): Lang {
  let best: { lang: Lang; q: number } | null = null;
  let wantsOther = false;
  for (const part of (acceptLanguage ?? "").split(",")) {
    const [tag = "", ...params] = part.trim().toLowerCase().split(";");
    const quality = params.find((param) => param.trim().startsWith("q="));
    const q = quality ? Number(quality.trim().slice(2)) : 1;
    if (!(q > 0)) continue;
    const lang = LANGS.find((candidate) => candidate === tag.split("-")[0]);
    if (!lang) wantsOther ||= /^[a-z]/.test(tag);
    else if (q > (best?.q ?? 0)) best = { lang, q };
  }
  return best?.lang ?? (wantsOther ? "en" : DEFAULT_LANG);
}
