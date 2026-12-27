import type { Metadata } from "next";
import { Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Lexara — Asisten Legal Korporat",
  description:
    "Ruang kerja legal korporat Indonesia untuk peninjauan kontrak, revisi redline, legal memorandum IRAC, bedah 4 perspektif hukum, dan verifikasi sitasi regulasi RI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} ${newsreader.variable}`}
    >
      <body className="min-h-screen bg-[#F8F8F7] text-[#18181B] antialiased selection:bg-[#111827]/10 selection:text-[#111827]">
        {children}
      </body>
    </html>
  );
}
