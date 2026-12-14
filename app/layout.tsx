import { AppFooter, LanguageProvider } from "@/components/LanguageProvider";
import { socialMetadata } from "@/lib/page-metadata";
import { getRequestLanguage } from "@/lib/request-language";
import { siteUrl } from "@/lib/site-url";
import type { Metadata } from "next";
import { Inter, Newsreader } from "next/font/google";
import "./globals.css";

import { APP_FULL_NAME } from "@/lib/brand";

// The display serif. It fills the shared package's --font-cormorant variable, which font-serif reads, so the
// components keep working until the package names its font variables by role (ui#103).
const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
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
    <html lang={language} className={`${newsreader.variable} ${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <LanguageProvider language={language} hasPreference={hasPreference}>
          {children}
          <AppFooter />
        </LanguageProvider>
      </body>
    </html>
  );
}
