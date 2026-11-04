import type { Metadata, Viewport } from "next";
import { Inter_Tight, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { site } from "@/lib/site";
import { photo } from "@/lib/photos";

const inter = Inter_Tight({ subsets: ["latin"], variable: "--font-inter-tight", display: "swap" });
const instrument = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-instrument", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "David Slaughter — Photographer · Cincinnati", template: "%s — David Slaughter Photography" },
  description:
    "Sports, wedding, event and portrait photography by David Slaughter. Based in Cincinnati, serving Ohio, Kentucky, Indiana and destination clients.",
  openGraph: {
    title: "David Slaughter — Photographer",
    description: "Images | Moments | Stories. Sports, weddings, events and portraits from Cincinnati, Ohio.",
    images: [photo("8a443324").src],
  },
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = { themeColor: "#0b0b0c" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${instrument.variable}`} suppressHydrationWarning>
      <head>
        {/* skip the intro loader instantly for visitors who've already seen it this session (`?intro` replays it) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(sessionStorage.getItem("ds-preloaded")==="1"&&!/[?&]intro\\b/.test(location.search))document.documentElement.classList.add("ds-seen")}catch(e){}`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
