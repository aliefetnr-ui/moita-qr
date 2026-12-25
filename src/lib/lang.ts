import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { detectLang } from "./i18n.ts";
import type { Lang } from "./types.ts";
import { isLang } from "./validation.ts";

export const LANG_COOKIE = "moita_lang";

export const getLang = cache(async (): Promise<Lang> => {
  const saved = (await cookies()).get(LANG_COOKIE)?.value;
  if (isLang(saved)) return saved;
  return detectLang((await headers()).get("accept-language"));
});
