export const LANGS = ["tr", "en", "ru"] as const;
export type Lang = (typeof LANGS)[number];

/** Türkçe zorunlu; diğer diller boşsa ekranda Türkçeye düşülür. */
export type Localized = Record<Lang, string>;

export const ORDER_STATUSES = [
  "new",
  "preparing",
  "ready",
  "served",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type Category = {
  id: number;
  slug: string;
  name: Localized;
  sort: number;
};

export type Product = {
  id: number;
  categoryId: number;
  name: Localized;
  desc: Localized;
  priceKurus: number;
  isAvailable: boolean;
  sort: number;
  /** Adrese `photoUrl` ile çevrilir; fotoğraf yoksa null. */
  imagePath: string | null;
};

export type Menu = { categories: Category[]; products: Product[] };

export type CafeTable = {
  id: number;
  number: number;
  token: string;
  isActive: boolean;
};

export type OrderItem = {
  id: number;
  /** Ürün sonradan silindiyse null. */
  productId: number | null;
  /** Sipariş anındaki Türkçe ad. */
  nameSnapshot: string;
  unitPriceKurus: number;
  qty: number;
};

export type Order = {
  id: string;
  orderNo: number;
  tableId: number;
  tableNumber: number;
  status: OrderStatus;
  note: string;
  totalKurus: number;
  lang: Lang;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
};

export type ProductScore = { productId: number; score: number };

export type Rating = {
  id: number;
  orderId: string;
  orderNo: number;
  tableNumber: number;
  cafeScore: number;
  comment: string;
  createdAt: string;
  products: ProductScore[];
};

export type ProductRatingSummary = {
  productId: number;
  average: number;
  count: number;
};

export type CafeRatingSummary = { average: number | null; count: number };

export type OrderLineInput = { productId: number; qty: number };

export type PlaceOrderInput = {
  token: string;
  items: OrderLineInput[];
  note: string;
  lang: Lang;
  /** Aynı anahtarla gelen ikinci gönderim yeni sipariş açmaz. */
  clientKey: string;
};

export type SubmitRatingInput = {
  token: string;
  orderId: string;
  cafeScore: number;
  comment: string;
  products: ProductScore[];
};

export type StatusChange = {
  /** Baristanın ekranda gördüğü durum. */
  from: OrderStatus;
  to: OrderStatus;
};

export type CategoryInput = { name: Localized; sort: number };

export type ProductInput = {
  categoryId: number;
  name: Localized;
  desc: Localized;
  priceKurus: number;
  isAvailable: boolean;
  sort: number;
};

/** undefined: fotoğraf değişmez, null: kaldırılır. */
export type PhotoChange = Uint8Array | null | undefined;
