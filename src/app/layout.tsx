import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import type { ReactNode } from "react";
import { getLang } from "@/lib/lang";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin", "latin-ext", "cyrillic"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Moita Coffee",
  description: "Moita Coffee, Liman Mahallesi, Konyaaltı, Antalya.",
};

export const viewport: Viewport = {
  themeColor: "#f1f4f2",
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html
      lang={await getLang()}
      className={`${cormorant.variable} ${manrope.variable}`}
    >
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
