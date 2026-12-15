import type { Metadata } from "next";

// The admin is its own document: none of the site's board, cursor or global
// styles reach it.
export const metadata: Metadata = {
  title: "Dict portfolio — CMS",
  robots: { index: false, follow: false },
};

export default function KeystaticLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
