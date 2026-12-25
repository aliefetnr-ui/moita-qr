import "server-only";
import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { getDataMode } from "../env.ts";

export type Role = "staff" | "admin";

export const SESSION_COOKIE = "moita_session";
export const SESSION_SECONDS = 16 * 60 * 60;

type AuthConfig = { passcodes: Record<Role, string>; secret: string };

// Demo'da SESSION_SECRET boşsa her sunucu açılışında yeni bir anahtar üretilir.
const holder = globalThis as typeof globalThis & { __moitaDemoSecret?: string };

/** Ayarlar eksikse null; o zaman kimse giriş yapamaz ve hiçbir oturum geçerli olmaz. */
function getAuthConfig(): AuthConfig | null {
  let staff = process.env.STAFF_PASSCODE ?? "";
  let admin = process.env.ADMIN_PASSCODE ?? "";
  let secret = process.env.SESSION_SECRET ?? "";
  if (getDataMode() === "demo") {
    staff ||= "1111";
    admin ||= "9999";
    secret ||= holder.__moitaDemoSecret ??= randomBytes(32).toString("hex");
  }
  if (!staff || !admin || !secret) return null;
  // Aynı şifre baristaya yönetici yetkisi verirdi.
  if (staff === admin) return null;
  return { passcodes: { staff, admin }, secret };
}

export function isAuthConfigured(): boolean {
  return getAuthConfig() !== null;
}

/** Giriş ekranında gösterilecek demo şifresi; şifre env'de tanımlıysa null. */
export function getDemoPasscode(role: Role): string | null {
  if (getDataMode() !== "demo") return null;
  if (role === "staff") return process.env.STAFF_PASSCODE ? null : "1111";
  return process.env.ADMIN_PASSCODE ? null : "9999";
}

function safeEqual(a: string, b: string): boolean {
  // Özetler eşit uzunluktadır; timingSafeEqual farklı uzunlukta hata verir.
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

export function checkPasscode(passcode: string): Role | null {
  const config = getAuthConfig();
  if (!config) return null;
  const isAdmin = safeEqual(passcode, config.passcodes.admin);
  const isStaff = safeEqual(passcode, config.passcodes.staff);
  if (isAdmin) return "admin";
  return isStaff ? "staff" : null;
}

/** Şifre imzaya girer: şifre değişince o şifreyle açılmış oturumlar da düşer. */
function sign(config: AuthConfig, role: Role, expires: string): string {
  return createHmac("sha256", config.secret)
    .update(`${role}.${expires}.${config.passcodes[role]}`)
    .digest("base64url");
}

export function createSession(role: Role, now = Date.now()): string {
  const config = getAuthConfig();
  if (!config) throw new Error("Personel girişi ayarlanmamış.");
  const expires = String(now + SESSION_SECONDS * 1000);
  return `${role}.${expires}.${sign(config, role, expires)}`;
}

export function readSession(
  value: string | undefined,
  now = Date.now(),
): Role | null {
  const match = /^(staff|admin)\.(\d{1,15})\.([\w-]{43})$/.exec(value ?? "");
  const config = getAuthConfig();
  if (!match || !config) return null;
  const role = match[1] as Role;
  const expires = match[2] ?? "";
  if (!safeEqual(match[3] ?? "", sign(config, role, expires))) return null;
  return Number(expires) > now ? role : null;
}
