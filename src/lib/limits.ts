export const LIMITS = {
  openOrdersPerTable: 5,
  qtyPerLine: 20,
  linesPerOrder: 30,
  noteLength: 300,
  commentLength: 1000,
  maxTables: 200,
  nameLength: 120,
  descLength: 300,
  /** 10.000 TL. En büyük sipariş toplamı Postgres integer sınırının altında kalır. */
  maxPriceKurus: 1_000_000,
  maxSort: 100_000,
} as const;
