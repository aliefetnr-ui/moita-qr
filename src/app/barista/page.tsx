import type { Metadata } from "next";
import { Board } from "@/components/barista/board";
import { LoginForm } from "@/components/login-form";
import { getRole } from "@/lib/auth/current";
import { getDemoPasscode, isAuthConfigured } from "@/lib/auth/session";
import { getBoard } from "@/lib/board";
import { getStore } from "@/lib/store";

export const metadata: Metadata = {
  title: "Barista panosu",
  robots: { index: false, follow: false },
};

export default async function BaristaPage() {
  const role = await getRole();
  if (!role) {
    return (
      <LoginForm
        title="Barista girişi"
        demoPasscode={getDemoPasscode("staff")}
        isConfigured={isAuthConfigured()}
      />
    );
  }
  const store = getStore();
  const [board, menu] = await Promise.all([getBoard(store), store.getMenu()]);
  const products = menu.categories.flatMap((category) =>
    menu.products
      .filter((product) => product.categoryId === category.id)
      .map(({ id, name, isAvailable }) => ({ id, name: name.tr, isAvailable })),
  );
  return (
    <Board initial={board} products={products} isAdmin={role === "admin"} />
  );
}
