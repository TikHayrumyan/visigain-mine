import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import localFont from "next/font/local";
import "./globals.css";
import { ClickTracker } from "@/components/layout/click-tracker";
import { CookieBanner } from "@/components/layout/cookie-banner";
import { Footer } from "@/components/layout/footer/footer";
import { Header } from "@/components/layout/header/header";
import { SiteJsonLd } from "@/components/layout/site-json-ld";
import { TopBar } from "@/components/layout/top-bar";
import { VisitMemory } from "@/components/layout/visit-memory";
import { APP_HOST } from "@/config/navigation";
import { companyFacts } from "@/lib/api/about";
import { liveLegalNotice } from "@/lib/api/legal";
import { hasNoticeChoice, noticeChoice, NOTICE_COOKIE } from "@/lib/consent";
import { BRAND } from "@/styles/tokens";

/** Geist, the text face (400 body, 500 labels and buttons), self-hosted from @fontsource. */
const geist = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource/geist/files/geist-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/geist/files/geist-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
  ],
  display: "swap",
  variable: "--font-geist",
});

/** Poppins, the display face (400 to 800), self-hosted from @fontsource. */
const poppins = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource/poppins/files/poppins-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/poppins/files/poppins-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/poppins/files/poppins-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/poppins/files/poppins-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/poppins/files/poppins-latin-800-normal.woff2",
      weight: "800",
      style: "normal",
    },
  ],
  display: "swap",
  variable: "--font-poppins",
});

export const metadata: Metadata = {
  metadataBase: new URL(APP_HOST),
  title: "Visigain: the Visibility Grade for local businesses",
  openGraph: {
    images: [{ url: "/og.webp", width: 1200, height: 630, alt: "Visigain: the Visibility Grade" }],
  },
};

export const viewport: Viewport = { themeColor: BRAND.ink, colorScheme: "light" };

/**
 * The root layout: light on every page, the top bar, the header laid over the page's hero, and the footer.
 * Dark panels on a page set their own data-theme.
 */
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [notice, company, jar, headerList] = await Promise.all([
    liveLegalNotice(),
    companyFacts(),
    cookies(),
    headers(),
  ]);
  const gpc = headerList.get("sec-gpc") === "1";
  const showNotice = notice !== null && !hasNoticeChoice(jar.get(NOTICE_COOKIE)?.value, notice.version);
  const analyticsAllowed =
    notice !== null && noticeChoice(jar.get(NOTICE_COOKIE)?.value, notice.version) === "agree" && !gpc;

  return (
    <html lang="en" className={`${geist.variable} ${poppins.variable}`} data-theme="light">
      <body className="min-h-dvh bg-bg text-fg antialiased">
        <SiteJsonLd />
        <ClickTracker allowed={analyticsAllowed} gpc={gpc} />
        <VisitMemory />
        <TopBar />
        <div className="relative">
          <Header />
          {children}
        </div>
        <Footer company={company ?? undefined} />
        {showNotice && notice ? (
          <CookieBanner
            version={notice.version}
            markdown={gpc ? notice.gpcMarkdown : notice.standardMarkdown}
            agree={notice.agree}
            optOut={notice.optOut}
          />
        ) : null}
      </body>
    </html>
  );
}
