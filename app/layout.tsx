import { AppFooter, LanguageProvider } from "@/components/LanguageProvider";
import { socialMetadata } from "@/lib/page-metadata";
import { getRequestLanguage } from "@/lib/request-language";
import { siteUrl } from "@/lib/site-url";
import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";

import { APP_FULL_NAME } from "@/lib/brand";
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const { language } = await getRequestLanguage();
  return {
    metadataBase: new URL(siteUrl()),
    title: APP_FULL_NAME,
    ...socialMetadata(language, APP_FULL_NAME),
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { language, hasPreference } = await getRequestLanguage();
  return (
    <html lang={language} className={`${cormorant.variable} ${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <LanguageProvider language={language} hasPreference={hasPreference}>
          {children}
          <AppFooter />
        </LanguageProvider>
      </body>
    </html>
  );
}
