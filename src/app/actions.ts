"use server";

import { cookies } from "next/headers";
import { LANG_COOKIE } from "@/lib/lang";
import { isLang } from "@/lib/validation";

const ONE_YEAR = 60 * 60 * 24 * 365;

export async function setLang(formData: FormData): Promise<void> {
  const lang = formData.get("lang");
  if (!isLang(lang)) return;
  (await cookies()).set(LANG_COOKIE, lang, {
    path: "/",
    maxAge: ONE_YEAR,
    sameSite: "lax",
    httpOnly: true,
  });
}
