import type { Metadata } from "next";
import Notices from "./notices/Notices";
import "./notices/notices.css";
import Preview from "./preview/Preview";
import "./preview/preview.css";

// The admin is its own document: none of the site's board, cursor or global
// styles reach it. The notices sit beside it and say what each action did;
// the preview panel shows where the field being edited lands on the site.
export const metadata: Metadata = {
  title: "Dict portfolio — CMS",
  robots: { index: false, follow: false },
};

export default function KeystaticLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        {children}
        <Notices />
        <Preview />
      </body>
    </html>
  );
}
