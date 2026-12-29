import type { Metadata, Viewport } from "next";
import { Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import { AccessibilityProvider } from "@/components/AccessibilityProvider";
import { OfflineReadyBanner } from "@/components/OfflineReadyBanner";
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
  title: "LexaNusa — Platform Kerja Hukum Indonesia",
  description:
    "Platform kerja hukum terpadu Indonesia — kelengkapan berkas, pemeriksaan risiko, pembanding dokumen, studio draf, memo & audit hukum, kurator & PKPU, mode LBH, dan kalender tenggat.",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#0B2545",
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
      <body className="min-h-screen overflow-x-clip bg-[#F4F7FB] text-[#0B2545] antialiased selection:bg-[#1D4ED8]/15 selection:text-[#0B2545]">
        <AccessibilityProvider>
          <MotionProvider>
            <AmbientBackdrop />
            {children}
            <OfflineReadyBanner />
          </MotionProvider>
        </AccessibilityProvider>
      </body>
    </html>
  );
}
