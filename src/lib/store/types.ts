import type {
  CafeRatingSummary,
  CafeTable,
  Category,
  CategoryInput,
  Menu,
  Order,
  OrderStatus,
  PlaceOrderInput,
  Product,
  ProductInput,
  ProductRatingSummary,
  Rating,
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
  setOrderStatus(orderId: string, status: OrderStatus): Promise<Order>;

  // Yönetim: menü
  createCategory(input: CategoryInput): Promise<Category>;
  updateCategory(id: number, input: CategoryInput): Promise<Category>;
  deleteCategory(id: number): Promise<void>;
  createProduct(input: ProductInput): Promise<Product>;
  updateProduct(id: number, input: ProductInput): Promise<Product>;
  setProductAvailability(id: number, isAvailable: boolean): Promise<Product>;
  deleteProduct(id: number): Promise<void>;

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
