export const LIMITS = {
  openOrdersPerTable: 5,
  qtyPerLine: 20,
  linesPerOrder: 30,
  noteLength: 300,
  commentLength: 1000,
  maxTables: 200,
  failedLogins: 8,
  failedLoginWindowMs: 10 * 60 * 1000,
  loginAttemptTtlMs: 24 * 60 * 60 * 1000,
  nameLength: 120,
  descLength: 300,
  /** 10.000 TL. En büyük sipariş toplamı Postgres integer sınırının altında kalır. */
  maxPriceKurus: 1_000_000,
  maxSort: 100_000,
  /** Tarayıcı fotoğrafı küçültüp gönderir; bu sınır yalnızca kötüye kullanım içindir. */
  photoBytes: 500_000,
} as const;
