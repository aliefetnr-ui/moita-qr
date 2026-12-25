import { setLang } from "@/app/actions";
import { LANGS, type Lang } from "@/lib/types";

const NAMES: Record<Lang, string> = {
  tr: "Türkçe",
  en: "English",
  ru: "Русский",
};

export function LangSwitch({ lang, label }: { lang: Lang; label: string }) {
  return (
    <form action={setLang} role="group" aria-label={label} className="-mt-2 -mr-3 flex">
      {LANGS.map((code) => (
        <button
          key={code}
          name="lang"
          value={code}
          lang={code}
          translate="no"
          aria-label={`${code.toUpperCase()}, ${NAMES[code]}`}
          aria-pressed={code === lang}
          className="min-h-11 min-w-11 rounded-full text-sm text-mist hover:text-white aria-pressed:bg-mist aria-pressed:font-semibold aria-pressed:text-harbor"
        >
          {code.toUpperCase()}
        </button>
      ))}
    </form>
  );
}
