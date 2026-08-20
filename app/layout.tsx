import type { Metadata } from "next";
import { Manrope, Unbounded } from "next/font/google";
import Motion from "./motion";
import "./globals.css";

const manrope = Manrope({ variable: "--font-manrope", subsets: ["cyrillic", "latin"] });
const unbounded = Unbounded({ variable: "--font-unbounded", subsets: ["cyrillic", "latin"] });

export const metadata: Metadata = {
  title: "UGC Creator Team — Kupin Media",
  description: "Обучение, практика с брендом и возможность войти в команду UGC-креаторов Kupin Media.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ru"><body className={`${manrope.variable} ${unbounded.variable}`}>{children}<Motion /></body></html>;
}
