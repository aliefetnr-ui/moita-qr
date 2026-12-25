"use server";

import { isIP } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { cookies, headers } from "next/headers";
import {
  checkPasscode,
  createSession,
  isAuthConfigured,
  SESSION_COOKIE,
  SESSION_SECONDS,
} from "@/lib/auth/session";
import { getStore } from "@/lib/store";

const FAILURE_DELAY_MS = 600;

export type LoginState =
  | "idle"
  | "wrong"
  | "locked"
  | "not-configured"
  | "failed";

/** Vercel bu başlıkları kendisi yazar; dışarıdan gelen değeri geçirmez. */
async function getClientIp(): Promise<string> {
  const list = await headers();
  const ip =
    list.get("x-real-ip") ?? list.get("x-forwarded-for")?.split(",")[0] ?? "";
  return isIP(ip.trim()) ? ip.trim() : "unknown";
}

export async function login(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  if (!isAuthConfigured()) return "not-configured";
  const passcode = formData.get("passcode");
  try {
    const store = getStore();
    const attempt = await store.reserveLoginAttempt(await getClientIp());
    if (attempt === null) return "locked";

    const role = typeof passcode === "string" ? checkPasscode(passcode) : null;
    if (!role) {
      await delay(FAILURE_DELAY_MS);
      return "wrong";
    }
    await store.releaseLoginAttempt(attempt);
    (await cookies()).set(SESSION_COOKIE, createSession(role), {
      path: "/",
      maxAge: SESSION_SECONDS,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
    return "idle";
  } catch (error) {
    console.error("Giriş yapılamadı", error);
    return "failed";
  }
}

export async function logout(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
