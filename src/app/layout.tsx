import type { Metadata } from "next";
import { Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import { AmbientBackdrop } from "@/components/motion/AmbientBackdrop";
import { MotionProvider } from "@/components/motion/MotionProvider";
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
  title: "LexaNusa — Asisten Kerja Hukum Indonesia",
  description:
    "Asisten kerja hukum berbasis AI, dari berkas masuk sampai laporan selesai — kelengkapan berkas, pemeriksaan & pembanding kontrak, studio draf, memo & audit hukum, mode LBH, dan kalender tenggat.",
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
      <body className="min-h-screen overflow-x-clip bg-[#F7F6F3] text-[#18181B] antialiased selection:bg-[#111827]/10 selection:text-[#111827]">
        <MotionProvider>
          <AmbientBackdrop />
          {children}
        </MotionProvider>
      </body>
    </html>
  );
}
