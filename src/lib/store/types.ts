import type {
  CafeRatingSummary,
  CafeTable,
  Category,
  CategoryInput,
  Menu,
  Order,
  PhotoChange,
  PlaceOrderInput,
  Product,
  ProductInput,
  ProductRatingSummary,
  Rating,
  StatusChange,
  SubmitRatingInput,
} from "../types.ts";

/**
 * Bütün veri erişimi bu arayüzden geçer. Beklenen hatalar AppError olarak fırlatılır.
 * Yetki kontrolü burada değil, çağıran Server Action içindedir.
 */
export interface Store {
  // Müşteri
  getMenu(): Promise<Menu>;
  /** Geçersiz token veya kapalı masa için null. */
  getTableByToken(token: string): Promise<CafeTable | null>;
  /**
   * Fiyatlar menüden alınır; satışta olmayan ürünler siparişe girmez.
   * Aynı masadan aynı clientKey ikinci kez gelirse ilk sipariş döner.
   */
  placeOrder(input: PlaceOrderInput): Promise<Order>;
  getOrderByClientKey(token: string, clientKey: string): Promise<Order | null>;
  /** Sipariş o masaya ait değilse null. */
  getOrderForTable(token: string, orderId: string): Promise<Order | null>;
  getRatingForOrder(orderId: string): Promise<Rating | null>;
  submitRating(input: SubmitRatingInput): Promise<Rating>;

  // Barista
  /** new, preparing ve ready; eskiden yeniye. */
  listActiveOrders(): Promise<Order[]>;
  /** `since` sonrasında served veya cancelled olanlar; yeniden eskiye. */
  listClosedOrders(since: Date): Promise<Order[]>;
  /** Durum artık `from` değilse STATUS_CONFLICT; iki barista aynı siparişi iki kez ilerletemez. */
  setOrderStatus(orderId: string, change: StatusChange): Promise<Order>;

  // Personel girişi
  /**
   * Şifre denetlenmeden önce çağrılır; sayma ve yazma tek işlemdir.
   * Bu IP'nin deneme hakkı dolduysa null.
   */
  reserveLoginAttempt(ip: string): Promise<number | null>;
  /** Şifre doğruysa deneme hatalı sayılmaz. */
  releaseLoginAttempt(id: number): Promise<void>;

  // Yönetim: menü
  createCategory(input: CategoryInput): Promise<Category>;
  updateCategory(id: number, input: CategoryInput): Promise<Category>;
  deleteCategory(id: number): Promise<void>;
  createProduct(input: ProductInput, photo?: PhotoChange): Promise<Product>;
  updateProduct(
    id: number,
    input: ProductInput,
    photo?: PhotoChange,
  ): Promise<Product>;
  setProductAvailability(id: number, isAvailable: boolean): Promise<Product>;
  deleteProduct(id: number): Promise<void>;
  /** Yüklenmiş ürün fotoğrafı (JPEG); yoksa null. */
  getPhoto(name: string): Promise<Uint8Array | null>;

  // Yönetim: masalar
  listTables(): Promise<CafeTable[]>;
  /** Fazla masalar silinmez, kapatılır; böylece eski siparişler korunur. */
  setTableCount(count: number): Promise<CafeTable[]>;
  renewTableToken(id: number): Promise<CafeTable>;

  // Değerlendirmeler
  getProductRatingSummary(): Promise<ProductRatingSummary[]>;
  getCafeRatingSummary(): Promise<CafeRatingSummary>;
  listRatings(limit: number): Promise<Rating[]>;
}
