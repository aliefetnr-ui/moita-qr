import type { Metadata } from "next";
import { Board } from "@/components/barista/board";
import { LoginForm } from "@/components/login-form";
import { hasRole } from "@/lib/auth/current";
import { getDemoPasscode, isAuthConfigured } from "@/lib/auth/session";
import { getBoard } from "@/lib/board";
import { getStore } from "@/lib/store";

export const metadata: Metadata = {
  title: "Barista panosu",
  robots: { index: false, follow: false },
};

export default async function BaristaPage() {
  if (!(await hasRole("staff"))) {
    return (
      <LoginForm
        title="Barista girişi"
        demoPasscode={getDemoPasscode("staff")}
        isConfigured={isAuthConfigured()}
      />
    );
  }
  return <Board initial={await getBoard(getStore())} />;
}
