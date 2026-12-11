import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import Anchors from "@/components/Anchors";
import RootScale from "@/components/RootScale";

export const metadata: Metadata = {
  metadataBase: new URL("https://portd.vercel.app"),
  title: "Dict — Interface Designer",
  description:
    "Ngan Nguyen (Dict) is a UI/UX designer with a huge love for clean visuals, micro-interaction and user-centric products.",
  openGraph: {
    title: "Dict — Interface Designer",
    description:
      "Ngan Nguyen (Dict) is a UI/UX designer with a huge love for clean visuals, micro-interaction and user-centric products.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/fonts/moraic-regular.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/swear-display-cilati.woff2" as="font" type="font/woff2" crossOrigin="" />
        {/*
          The board's unit, set before the first paint. The stylesheet's rule
          uses 100vw, which counts the scrollbar; on a platform with classic
          scrollbars that draws the board about a per cent wider than the page
          and the right edge of it is cut off until RootScale mounts. This runs
          first and measures the page itself.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){var e=document.documentElement,w=e.clientWidth;" +
              "if(w)e.style.fontSize=(w/(w<768?24.375:90))+'px';})();",
          }}
        />
      </head>
      <body>
        <RootScale />
        <Anchors />
        {children}
      </body>
    </html>
  );
}
