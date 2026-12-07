import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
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
      </head>
      <body>
        <RootScale />
        {children}
      </body>
    </html>
  );
}
