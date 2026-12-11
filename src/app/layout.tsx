import type { Metadata } from "next";
import { Be_Vietnam_Pro, Noto_Sans_SC } from "next/font/google";
import "./globals.css";

const beVietnam = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "700", "800"],
  variable: "--font-be-vietnam",
});
const notoSC = Noto_Sans_SC({
  weight: ["400", "500", "700"],
  variable: "--font-noto-sc",
  preload: false,
});

export const metadata: Metadata = {
  title: "Học Tiếng Trung HSK 3.0 — Vui như chơi",
  description: "Lộ trình học tiếng Trung (giản thể) theo HSK 3.0 cấp 1–6 dành cho người Việt.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${beVietnam.variable} ${notoSC.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
