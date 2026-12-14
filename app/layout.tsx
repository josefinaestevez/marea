import { AppFooter, LanguageProvider } from "@/components/LanguageProvider";
import { socialMetadata } from "@/lib/page-metadata";
import { getRequestLanguage } from "@/lib/request-language";
import { siteUrl } from "@/lib/site-url";
import type { Metadata } from "next";
import { Inter, Newsreader } from "next/font/google";
import "./globals.css";

import { APP_FULL_NAME } from "@/lib/brand";

// The display serif, set as the package's font-display role in app/globals.css.
const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-newsreader",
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
    // The ui theme sets smooth scrolling; this tells Next to turn it off for route changes (#254).
    <html
      lang={language}
      data-scroll-behavior="smooth"
      className={`${newsreader.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-text text-base">
        <LanguageProvider language={language} hasPreference={hasPreference}>
          {children}
          <AppFooter />
        </LanguageProvider>
      </body>
    </html>
  );
}
