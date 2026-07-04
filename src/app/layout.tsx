import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import AppShell from "@/components/AppShell";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export const metadata: Metadata = {
  title: "SchoolQuest – Impara con divertimento",
  description: "App educativa per bambini della scuola elementare nel Canton Ticino. Missioni, progressi e premi per imparare ogni giorno.",
  keywords: ["scuola", "educazione", "Ticino", "bambini", "apprendimento", "elementare"],
  icons: { icon: "/icon.svg" },
  openGraph: {
    title: "SchoolQuest",
    description: "App educativa per la scuola elementare – Ticino",
    locale: "it_CH",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="it" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col" style={{ backgroundColor: "#f0f7ff" }}>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
