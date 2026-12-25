"use client";

import { useEffect, useState } from "react";
import { ProductPhoto } from "@/components/product-photo";
import { SECONDARY_BUTTON } from "./ui";

const SIDE = 640;

/** Ortadan kare keser ve küçültür; telefonun birkaç MB'lık fotoğrafı ~100 KB'a iner. */
async function toSquareJpeg(file: File): Promise<Blob> {
  const image = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  const crop = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIDE;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas yok");
  // Saydam PNG'nin arkası siyah kalmasın.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, SIDE, SIDE);
  context.drawImage(
    image,
    (image.width - crop) / 2,
    (image.height - crop) / 2,
    crop,
    crop,
    0,
    0,
    SIDE,
    SIDE,
  );
  image.close();
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("jpeg yok"))),
      "image/jpeg",
      0.82,
    );
  });
}

/** `value`: undefined değişmedi, null kaldırıldı, Blob yeni fotoğraf. */
export function PhotoField({
  current,
  value,
  onChange,
}: {
  current: string | null;
  value: Blob | null | undefined;
  onChange: (value: Blob | null | undefined) => void;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!value) return setPreview(null);
    const url = URL.createObjectURL(value);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);

  const hasPhoto = value === undefined ? current !== null : value !== null;
  const box = "size-24 rounded-2xl";

  return (
    <div role="group" aria-label="Fotoğraf">
      <p className="text-sm font-semibold">Fotoğraf</p>
      <div className="mt-1 flex items-center gap-4">
        {preview ? (
          <img
            src={preview}
            alt="Yeni fotoğraf"
            className={`shrink-0 object-cover ${box}`}
          />
        ) : (
          <ProductPhoto
            path={value === undefined ? current : null}
            className={box}
          />
        )}
        <div className="flex flex-wrap gap-2">
          <label
            className={`${SECONDARY_BUTTON} cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-harbor`}
          >
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={async (event) => {
                const input = event.currentTarget;
                const file = input.files?.[0];
                if (!file) return;
                setError("");
                try {
                  onChange(await toSquareJpeg(file));
                } catch {
                  setError(
                    "Bu dosya açılamadı. JPEG ya da PNG bir fotoğraf seç.",
                  );
                }
                // Aynı dosya yeniden seçilebilsin.
                input.value = "";
              }}
            />
            {hasPhoto ? "Fotoğrafı değiştir" : "Fotoğraf seç"}
          </label>
          {hasPhoto ? (
            <button
              type="button"
              onClick={() => onChange(current === null ? undefined : null)}
              className="min-h-11 rounded-full px-3 text-harbor underline underline-offset-4 hover:text-ink"
            >
              Fotoğrafı kaldır
            </button>
          ) : null}
        </div>
      </div>
      <p className="mt-1.5 text-sm text-muted">
        Ortasından kare kesilir. Kaydet’e basınca menüde görünür.
      </p>
      {error ? (
        <p role="alert" className="text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
