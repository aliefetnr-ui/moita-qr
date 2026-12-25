import { BackToMenu } from "@/components/back-to-menu";
import { Wordmark } from "@/components/wordmark";
import { getDictionary } from "@/lib/i18n";
import { getLang } from "@/lib/lang";

export default async function OrderNotFound() {
  const dict = getDictionary(await getLang());
  return (
    <main className="mx-auto max-w-md px-5 py-14">
      <h1>
        <Wordmark className="text-5xl" />
      </h1>
      <p className="mt-8 text-lg leading-relaxed">{dict.orderNotFound}</p>
      <BackToMenu label={dict.backToMenu} />
    </main>
  );
}
