import type { Metadata } from "next";
import { Manrope, Unbounded } from "next/font/google";
import Metrika from "./Metrika";
import Motion from "./motion";
import "./globals.css";

const manrope = Manrope({ variable: "--font-manrope", subsets: ["cyrillic", "latin"] });
const unbounded = Unbounded({ variable: "--font-unbounded", subsets: ["cyrillic", "latin"] });

export const metadata: Metadata = {
  title: "UGC Creator Team — Kupin Media",
  description: "Обучение, практика с брендом и возможность войти в команду UGC-креаторов Kupin Media.",
  // Файлы генерируются скриптом scripts/gen-logo.py
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "16x16 24x24 32x32 48x48 64x64" },
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ru"><body className={`${manrope.variable} ${unbounded.variable}`}>{children}<Motion /><Metrika /></body></html>;
}
