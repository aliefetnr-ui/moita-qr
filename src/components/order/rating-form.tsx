"use client";

import { useRef, useState, useTransition } from "react";
import {
  submitRating,
  type SubmitRatingResult,
} from "@/app/t/[token]/o/[orderId]/actions";
import type { Dictionary } from "@/lib/i18n";
import { LIMITS } from "@/lib/limits";
import type { Lang } from "@/lib/types";
import { StarRating } from "./star-rating";

export type RateableProduct = { id: number; name: string };

export function RatingForm({
  token,
  orderId,
  products,
  lang,
  dict,
  isRated,
  onRated,
}: {
  token: string;
  orderId: string;
  products: RateableProduct[];
  lang: Lang;
  dict: Dictionary;
  isRated: boolean;
  onRated: () => void;
}) {
  const [scores, setScores] = useState<Record<number, number>>({});
  const [cafeScore, setCafeScore] = useState(0);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  const sectionRef = useRef<HTMLElement>(null);
  const cafeRef = useRef<HTMLInputElement>(null);

  function send(formData: FormData) {
    if (isPending) return;
    if (cafeScore === 0) {
      setMessage(dict.cafeScoreMissing);
      cafeRef.current?.focus();
      return;
    }
    setMessage("");
    startTransition(async () => {
      let result: SubmitRatingResult;
      try {
        result = await submitRating({
          token,
          orderId,
          cafeScore,
          comment: String(formData.get("comment") ?? ""),
          products: Object.entries(scores).map(([id, score]) => ({
            productId: Number(id),
            score,
          })),
        });
      } catch {
        setMessage(dict.errorRating);
        return;
      }
      // Daha önce gönderildiyse (ör. yanıt kaybolduysa) sonuç müşteri için aynı.
      if (result.status === "ok" || result.code === "ALREADY_RATED") {
        // Form kaybolacak; odak teşekkür mesajının bölümünde kalsın.
        sectionRef.current?.focus();
        onRated();
      } else {
        setMessage(dict.errorRating);
      }
    });
  }

  return (
    <section
      ref={sectionRef}
      tabIndex={-1}
      aria-labelledby="rating-title"
      className="mt-10 border-t border-line pt-7 outline-none"
    >
      <h2
        id="rating-title"
        className="font-serif text-4xl font-medium text-harbor italic"
      >
        {dict.ratingTitle}
      </h2>
      <p role="status" className="text-lg not-empty:mt-3">
        {isRated ? dict.ratingThanks : null}
      </p>

      {isRated ? null : (
        <form
          onSubmit={(event) => {
            // action yerine onSubmit: hata olursa yazılan yorum silinmesin.
            event.preventDefault();
            send(new FormData(event.currentTarget));
          }}
          className="mt-5 space-y-6"
        >
          <StarRating
            name="cafe"
            legend={
              <>
                {dict.rateCafe}{" "}
                <span className="font-sans text-sm font-normal text-muted">
                  ({dict.required})
                </span>
              </>
            }
            value={cafeScore}
            onChange={(score) => {
              setCafeScore(score);
              setMessage("");
            }}
            lang={lang}
            dict={dict}
            errorId="rating-message"
            firstRef={cafeRef}
          />

          {products.length > 0 ? (
            <div className="space-y-4">
              <p className="text-muted">{dict.rateProducts}</p>
              {products.map((product) => (
                <StarRating
                  key={product.id}
                  name={`product-${product.id}`}
                  legend={product.name}
                  value={scores[product.id] ?? 0}
                  onChange={(score) =>
                    setScores((prev) => ({ ...prev, [product.id]: score }))
                  }
                  lang={lang}
                  dict={dict}
                />
              ))}
            </div>
          ) : null}

          <label className="block">
            <span className="text-sm font-semibold">{dict.comment}</span>
            <textarea
              name="comment"
              rows={3}
              autoComplete="off"
              maxLength={LIMITS.commentLength}
              className="mt-1.5 block w-full rounded-2xl border border-muted bg-white px-4 py-3 text-base"
            />
          </label>

          <div>
            <p
              id="rating-message"
              role="alert"
              className="text-danger not-empty:mb-4"
            >
              {message}
            </p>
            <button
              type="submit"
              aria-disabled={isPending}
              className="min-h-14 w-full rounded-full bg-harbor px-6 text-lg font-semibold text-white hover:bg-harbor/90 aria-disabled:opacity-60"
            >
              {isPending ? dict.submitting : dict.submitRating}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
