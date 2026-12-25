"use client";

import { useActionState } from "react";
import { login, type LoginState } from "@/app/staff-actions";
import { Wordmark } from "./wordmark";

const MESSAGES: Record<LoginState, string> = {
  idle: "",
  wrong: "Şifre yanlış. Kontrol edip tekrar dene.",
  locked:
    "Bu ağdan çok fazla hatalı deneme yapıldı. 10 dakika sonra tekrar dene.",
  "not-configured":
    "Personel girişi ayarlanmamış. STAFF_PASSCODE, ADMIN_PASSCODE ve SESSION_SECRET değerlerini tanımla; iki şifre farklı olmalı.",
  failed: "Giriş yapılamadı. Bağlantını kontrol edip tekrar dene.",
};

export function LoginForm({
  title,
  notice,
  demoPasscode,
  isConfigured,
}: {
  title: string;
  notice?: string;
  demoPasscode: string | null;
  isConfigured: boolean;
}) {
  const [state, action, isPending] = useActionState(
    login,
    isConfigured ? "idle" : "not-configured",
  );

  return (
    <main lang="tr" className="mx-auto max-w-sm px-5 py-14">
      <Wordmark className="text-5xl" />
      <h1 className="mt-10 font-serif text-4xl font-medium text-harbor italic">
        {title}
      </h1>
      <p role="status" className="not-empty:mt-4">
        {notice}
      </p>
      <form action={action} className="mt-6">
        <label className="block">
          <span className="text-sm font-semibold">Şifre</span>
          <input
            type="password"
            name="passcode"
            required
            autoComplete="current-password"
            aria-describedby="login-message"
            className="mt-1.5 block min-h-14 w-full rounded-2xl border border-muted bg-white px-4 text-lg"
          />
        </label>
        {demoPasscode ? (
          <p className="mt-2 text-muted">Demo şifresi: {demoPasscode}</p>
        ) : null}
        <p
          id="login-message"
          role="alert"
          className="text-danger not-empty:mt-4"
        >
          {isPending ? null : MESSAGES[state]}
        </p>
        <button
          type="submit"
          disabled={isPending}
          className="mt-5 min-h-14 w-full rounded-full bg-harbor px-6 text-lg font-semibold text-white hover:bg-harbor/90 disabled:opacity-60"
        >
          {isPending ? "Giriş yapılıyor…" : "Giriş yap"}
        </button>
      </form>
    </main>
  );
}
