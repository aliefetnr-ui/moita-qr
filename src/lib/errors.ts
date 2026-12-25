export type AppErrorCode =
  | "INVALID_INPUT"
  | "INVALID_TABLE"
  | "EMPTY_ORDER"
  | "TOO_MANY_OPEN_ORDERS"
  | "NOT_FOUND"
  | "INVALID_TRANSITION"
  | "STATUS_CONFLICT"
  | "NOT_RATEABLE"
  | "ALREADY_RATED"
  | "CATEGORY_NOT_EMPTY";

/** Beklenen hatalar. Kullanıcıya gösterilecek metni ekran, koda bakarak seçer. */
export class AppError extends Error {
  readonly code: AppErrorCode;
  /** INVALID_INPUT için hatalı alanın adı. */
  readonly detail: string | undefined;

  constructor(code: AppErrorCode, detail?: string) {
    super(detail ? `${code}: ${detail}` : code);
    this.name = "AppError";
    this.code = code;
    this.detail = detail;
  }
}
