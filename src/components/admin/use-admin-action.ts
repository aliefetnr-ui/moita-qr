"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { AdminResult } from "@/app/admin/actions";

const FIELD_MESSAGES: Record<string, string> = {
  "name.tr": "Türkçe adı yaz (en fazla 120 karakter).",
  "name.en": "İngilizce ad en fazla 120 karakter olabilir.",
  "name.ru": "Rusça ad en fazla 120 karakter olabilir.",
  "desc.tr": "Türkçe açıklama en fazla 300 karakter olabilir.",
  "desc.en": "İngilizce açıklama en fazla 300 karakter olabilir.",
  "desc.ru": "Rusça açıklama en fazla 300 karakter olabilir.",
  price: "Fiyatı 185 ya da 185,50 gibi yaz; en fazla 10.000 TL.",
  sort: "Sıra 0 ile 100000 arasında bir tam sayı olmalı.",
  photo: "Fotoğraf kaydedilemedi. Başka bir JPEG ya da PNG seç.",
  tableCount: "Masa sayısı 1 ile 200 arasında bir tam sayı olmalı.",
};

function errorMessage(
  result: Extract<AdminResult, { status: "error" }>,
): string {
  switch (result.code) {
    case "INVALID_INPUT":
      return (
        FIELD_MESSAGES[result.field ?? ""] ??
        "Bir alan geçerli değil. Kontrol edip tekrar kaydet."
      );
    case "CATEGORY_NOT_EMPTY":
      return "Bu kategoride ürün var. Önce ürünleri sil ya da başka kategoriye taşı.";
    case "NOT_FOUND":
      return "Bu kayıt silinmiş. Sayfayı yenile.";
    default:
      return "Kaydedilemedi. Biraz sonra tekrar dene.";
  }
}

export function useAdminAction() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function run(action: () => Promise<AdminResult>, onSuccess: () => void) {
    if (isPending) return;
    setError("");
    startTransition(async () => {
      let result: AdminResult;
      try {
        result = await action();
      } catch {
        setError("Yanıt alınamadı. Bağlantını kontrol edip tekrar dene.");
        return;
      }
      if (result.status === "ok") onSuccess();
      // Oturum bitti; sayfa yeniden çizilince şifre ekranı gelir.
      else if (result.status === "unauthorized") router.refresh();
      else setError(errorMessage(result));
    });
  }

  return { run, isPending, error };
}
