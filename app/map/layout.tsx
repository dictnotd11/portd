import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./map.css";

// Its own root: none of the board, the cursor, the analytics or the click
// counting of the site reaches the map, and the map is kept out of search.
export const metadata: Metadata = {
  title: "Section map · Dict portfolio",
  robots: { index: false, follow: false },
};

export default function MapLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
