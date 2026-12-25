"use client";

import type { ReactNode, Ref } from "react";
import { plural, type Dictionary } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

const SCORES = [1, 2, 3, 4, 5];

/** Gerçek radyo düğmeleri: ok tuşları ve ekran okuyucu ek kod olmadan çalışır. */
export function StarRating({
  name,
  legend,
  value,
  onChange,
  lang,
  dict,
  errorId,
  firstRef,
}: {
  name: string;
  legend: ReactNode;
  /** 0: puan verilmedi */
  value: number;
  onChange: (value: number) => void;
  lang: Lang;
  dict: Dictionary;
  errorId?: string;
  firstRef?: Ref<HTMLInputElement>;
}) {
  return (
    <fieldset aria-describedby={errorId}>
      <legend className="font-serif text-xl leading-tight font-semibold break-words">
        {legend}
      </legend>
      <div className="mt-1 -ml-2 flex">
        {SCORES.map((score) => (
          <label
            key={score}
            className="flex size-12 cursor-pointer items-center justify-center rounded-full touch-manipulation has-focus-visible:outline-2 has-focus-visible:outline-harbor"
          >
            <input
              ref={score === 1 ? firstRef : undefined}
              type="radio"
              name={name}
              value={score}
              checked={value === score}
              onChange={() => onChange(score)}
              className="sr-only"
            />
            <span className="sr-only">{plural(dict.stars, score, lang)}</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              strokeLinejoin="round"
              className={`size-8 stroke-muted stroke-1 ${score <= value ? "fill-cinema" : "fill-none"}`}
            >
              <path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4-5.7-3.1-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z" />
            </svg>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
