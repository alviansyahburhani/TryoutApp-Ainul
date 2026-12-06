import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ABDI Institute — Platform Modul & Simulasi CAT",
  description:
    "Platform belajar modul materi PDF, simulasi ujian CAT berstandar nasional, dan bimbingan mentor ABDI Institute.",
  icons: {
    icon: [{ url: "/logo.png?v=2", type: "image/png" }],
    shortcut: ["/logo.png?v=2"],
    apple: [{ url: "/logo.png?v=2", type: "image/png" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-white text-slate-900">
        {/* Skip link untuk pengguna keyboard & pembaca layar (Screen Reader) */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-xl focus:bg-[#0b1f3f] focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-white focus:shadow-lg focus:outline-3 focus:outline-offset-2 focus:outline-amber-400"
        >
          Lewati ke konten utama
        </a>
        {children}
      </body>
    </html>
  );
}
