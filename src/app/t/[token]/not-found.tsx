import { Wordmark } from "@/components/wordmark";

const MESSAGES = [
  {
    lang: "tr",
    text: "Bu QR kod geçerli değil. Masandaki kodu yeniden okut ya da kasaya söyle.",
  },
  {
    lang: "en",
    text: "This QR code is not valid. Scan the code on your table again, or tell the counter.",
  },
  {
    lang: "ru",
    text: "Этот QR-код не действует. Отсканируйте код на столе ещё раз или скажите на кассе.",
  },
];

export default function InvalidTable() {
  return (
    <main className="mx-auto max-w-md px-5 py-14">
      <h1>
        <Wordmark className="text-6xl" />
      </h1>
      <div className="mt-8 divide-y divide-line">
        {MESSAGES.map(({ lang, text }) => (
          <p key={lang} lang={lang} className="py-4 text-lg leading-relaxed">
            {text}
          </p>
        ))}
      </div>
    </main>
  );
}
