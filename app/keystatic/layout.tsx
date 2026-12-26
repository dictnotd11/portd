import type { Metadata } from "next";
import ListHost from "./lists/ListHost";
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

/**
 * The page's ground before Keystatic has drawn anything: dark for who has the
 * CMS dark, so opening it does not flash white. Keystatic keeps the choice in
 * localStorage and paints over this as it starts.
 */
const GROUND = `try{var t=localStorage.getItem("keystatic-color-scheme");if(t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches)){var s=document.createElement("style");s.textContent=":where(html){background:#1f1f1f;color-scheme:dark}";document.head.appendChild(s)}}catch(e){}`;

export default function KeystaticLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: GROUND }} />
      </head>
      <body>
        {children}
        <ListHost />
        <Notices />
        <Preview />
      </body>
    </html>
  );
}
