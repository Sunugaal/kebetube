import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Absolute base for link-preview URLs (Open Graph). Set SITE_URL at build time in production.
const siteUrl = process.env.SITE_URL ?? "http://localhost:3000";
const umamiUrl = process.env.NEXT_PUBLIC_UMAMI_URL?.trim().replace(/\/$/, "");
const umamiWebsiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID?.trim();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Kebetube | Les tendances du Sénégal, avec le contexte",
  description: "Les vidéos YouTube et TikTok qui font parler le Sénégal et la diaspora, expliquées.",
  appleWebApp: { capable: true, title: "Kebetube" },
  icons: { icon: "/favicon.ico", apple: "/icons/icon-192.png" },
  openGraph: { siteName: "Kebetube", locale: "fr_SN", type: "website" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-gray-50 text-gray-900 min-h-screen`}
      >
        {children}
        {umamiUrl && umamiWebsiteId && (
          <Script defer src={`${umamiUrl}/script.js`} data-website-id={umamiWebsiteId} strategy="afterInteractive" />
        )}
      </body>
    </html>
  );
}
