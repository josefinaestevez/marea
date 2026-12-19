import { AppFooter, LanguageProvider } from "@/components/LanguageProvider";
import { socialMetadata } from "@/lib/page-metadata";
import { getRequestLanguage } from "@/lib/request-language";
import { siteUrl } from "@/lib/site-url";
import { VercelAnalytics } from "@/components/VercelAnalytics";
import type { Metadata } from "next";
import { Inter, Newsreader } from "next/font/google";
import localFont from "next/font/local";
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

/*
 * The planet, sign and node glyphs and ☌ ☍, from the Noto Sans Symbols subsets the chart image uses. Inter and
 * Newsreader lack most of them, so each browser fell back to a different font, often drawing the planets at
 * about half the size of the signs (#308). unicode-range limits each to its glyphs, so the font stacks in
 * app/globals.css can list them first; no fallback font, so other characters go straight on to Inter.
 */
const symbols = localFont({
  src: "../assets/fonts/NotoSansSymbols-Astro.ttf",
  variable: "--font-symbols",
  declarations: [{ prop: "unicode-range", value: "U+260A-2653" }],
  adjustFontFallback: false,
  display: "swap",
});

// Noto Sans Symbols has no ☉, so the Sun comes from Noto Sans Symbols 2.
const sunSymbol = localFont({
  src: "../assets/fonts/NotoSansSymbols2-Sun.ttf",
  variable: "--font-sun-symbol",
  declarations: [{ prop: "unicode-range", value: "U+2609" }],
  adjustFontFallback: false,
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
      className={`${newsreader.variable} ${inter.variable} ${symbols.variable} ${sunSymbol.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-text text-base">
        <LanguageProvider language={language} hasPreference={hasPreference}>
          {children}
          <AppFooter />
        </LanguageProvider>
        {/* Vercel Web Analytics and Speed Insights: anonymous page views and load times, no cookies (#397, #406). Their
            scripts and events are same-origin (/_vercel/insights, /_vercel/speed-insights), which only exists on Vercel, so it's left out locally and in CI. */}
        {(process.env.VERCEL_ENV === "production" || process.env.VERCEL_ENV === "preview") && <VercelAnalytics />}
      </body>
    </html>
  );
}
