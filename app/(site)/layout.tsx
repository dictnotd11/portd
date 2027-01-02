import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import { FACES } from "@/lib/fonts";
import "../globals.css";
import SiteAnalytics from "@/components/SiteAnalytics";
import Anchors from "@/components/Anchors";
import SmoothScroll from "@/components/SmoothScroll";
import ClickTracking from "@/components/ClickTracking";
import Cursor from "@/components/Cursor";
import OwnerDeployStatus from "@/components/OwnerDeployStatus";
import PageTransition from "@/components/PageTransition";
import TransitionTuner from "@/components/TransitionTuner";
import RootScale from "@/components/RootScale";
import { ROOT_SIZE_JS } from "@/lib/board";
import { tokens } from "@/lib/tokens";
import { COVER_KEY, PRELOAD_KEY } from "@/lib/arrival";
import { SITE_URL, shareImage, siteAbout, siteName, siteTitle } from "@/lib/site";
import { BUILT_SHA, loadContent } from "@/lib/contentServer";
import ContentNow from "@/components/ContentNow";
import { PREVIEW_NAME } from "@/lib/cmsPreview";

/** Without a Save heard of, a page visited looks for newer content once a minute (lib/contentServer.ts). */
export const revalidate = 60;

export const generateMetadata = async (): Promise<Metadata> => (await loadContent(), {
  metadataBase: new URL(SITE_URL),
  title: siteTitle(),
  description: siteAbout(),
  openGraph: {
    title: siteTitle(),
    description: siteAbout(),
    type: "website",
    siteName: siteName(),
    images: [shareImage()],
  },
  twitter: { card: "summary_large_image" },
  // The name under the icon when the site is pinned to an iPhone home screen.
  appleWebApp: { title: siteName() },
  // The site stays in English: browsers do not offer to translate it (owner,
  // 2026-12-26). The faces have no Vietnamese, and a translated page swaps the
  // text nodes the masks and letter splits hold on to.
  other: { google: "notranslate" },
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: tokens.color.bg,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const now = await loadContent();
  return (
    // The inline script below writes the board's unit and the first-paint
    // hold onto <html> before React arrives; those two attributes are meant
    // to differ from the server's markup.
    <html lang="en" translate="no" data-content={now?.sha ?? BUILT_SHA} suppressHydrationWarning>
      <head>
        {/* Every face, so none is first asked for mid-scroll (lib/fonts.ts). */}
        {FACES.map((f) => (
          <link key={f.file} rel="preload" fetchPriority="high" href={`/fonts/${f.file}`} as="font" type="font/woff2" crossOrigin="" />
        ))}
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
              // The CMS preview (lib/cmsPreview.ts): the page holds still, every
              // section at rest with its words in place, so an edit can be
              // shown where it lands.
              "if(window.name==='" + PREVIEW_NAME + "'){e.classList.add('cmsPreview');var mm=window.matchMedia.bind(window);" +
              "window.matchMedia=function(q){if(/prefers-reduced-motion/.test(q)){var n=function(){};" +
              "return{matches:/:\\s*reduce/.test(q),media:q,onchange:null,addListener:n,removeListener:n,addEventListener:n,removeEventListener:n,dispatchEvent:function(){return false}}}return mm(q)}}" +
              "if(w)e.style.fontSize=(" + ROOT_SIZE_JS + ")+'px';" +
              // The Archive, reloaded, opens on project (01) (owner,
              // 2026-12-23), not part-way along its strip. The browser
              // settles where a reload lands from what the page left behind,
              // before this runs, so here it never restores the scroll; the
              // page itself goes back to its place on back and forward.
              "try{if(/^\\/collect\\/?$/.test(location.pathname)){history.scrollRestoration='manual';" +
              "var q=performance.getEntriesByType('navigation')[0];" +
              "var b=function(){var y=+sessionStorage.getItem('portd:collectAt');if(y>0)window.scrollTo({top:y,behavior:'instant'})};" +
              "if(q&&q.type==='back_forward')addEventListener('DOMContentLoaded',b);" +
              // Taken whole from the browser's memory, nothing here runs again
              // and WebKit shows it from its start.
              "addEventListener('pageshow',function(ev){if(ev.persisted)b()});" +
              "addEventListener('pagehide',function(){try{sessionStorage.setItem('portd:collectAt',String(Math.round(window.scrollY)))}catch(_){}});}}catch(_){}" +
              // The type that is going to arrive is kept off the first paint.
              // Painted, it was on screen in its final place for the half a
              // second the fonts take, and then the entrance hid it and
              // brought it up again: the words appeared, vanished and
              // appeared. Each section lets its own type be seen once its
              // entrance has put it behind its masks (data-armed). With
              // motion off nothing is hidden, and if the script never runs
              // the page lets everything be seen after three seconds.
              "if(matchMedia('(prefers-reduced-motion: no-preference)').matches){" +
              "e.classList.add('mwait');setTimeout(function(){e.classList.remove('mwait')},3000);" +
              // Opened by the page transition (components/PageTransition.tsx):
              // the leaving page flooded the screen pink, put this page's
              // name up and left a note. This page opens under the same pink
              // with the same name, painted before anything else, and draws
              // them back once its type is ready. A note older than fifteen
              // seconds is from some other visit.
              "try{var s=sessionStorage.getItem('" + COVER_KEY + "');if(s){sessionStorage.removeItem('" + COVER_KEY + "');" +
              "var o=JSON.parse(s);if(o&&Date.now()-o.t<15000){e.classList.add('arriving');" +
              "if(typeof o.name==='string')e.style.setProperty('--cover-name',JSON.stringify(o.name));" +
              // A project's name: its second line, in Swear, and the scale it was drawn at.
              "if(typeof o.tail==='string'&&o.tail){e.classList.add('arrivingProject');e.style.setProperty('--cover-tail',JSON.stringify(o.tail));" +
              "if(typeof o.k==='number'&&o.k>0)e.style.setProperty('--cover-k',String(o.k));}" +
              // From one project to another: the next number and the total,
              // drawn over the pink where the count stands (lib/coverCount.ts).
              "if(typeof o.count==='string'&&typeof o.total==='string'){e.classList.add('arrivingCount');e.style.setProperty('--cover-count',JSON.stringify(o.count));e.style.setProperty('--cover-total',JSON.stringify(o.total));}}}}catch(_){}" +
              // ExtraPoster used to leave the page once passed and noted it
              // here; it stays now (owner, 2026-12-20). Clear an old note.
              "try{sessionStorage.removeItem('portd:flightGone');}catch(_){}" +
              // The preloader (components/Preloader.tsx): the home page, opened
              // fresh (not reloaded, not from history, no anchor), on either
              // board, once a visit. Painted from the first frame;
              // if the script never takes it over it lets go after 15 s.
              "try{var n=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];" +
              // `/?preloader` plays it again on demand, reloads included.
              "var f=/[?&]preloader(=|&|$)/.test(location.search);" +
              "if(!e.classList.contains('arriving')&&location.pathname==='/'" +
              "&&(f||(!location.hash&&(!n||n.type==='navigate')&&!sessionStorage.getItem('" + PRELOAD_KEY + "')))){" +
              "sessionStorage.setItem('" + PRELOAD_KEY + "','1');e.classList.add('preloading');" +
              "setTimeout(function(){e.classList.remove('preloading')},15000);}" +
              // Any page opened without the preloader: if Pinky is on it she
              // jumps out of her hole (components/PinkyAppear.tsx; owner,
              // 2026-12-24 and 26). Under the pink the hole waits for it to
              // be gone (`pinkyWait`).
              "else{e.classList.add('pinkyJump');" +
              "if(e.classList.contains('arriving'))e.classList.add('pinkyWait');" +
              "e.pinkyTimer=setTimeout(function(){e.classList.remove('pinkyJump','pinkyWait')},15000);}}catch(_){}" +
              "}})();",
          }}
        />
      </head>
      <body>
        <ContentNow now={now}>
        <RootScale />
        <Anchors />
        <SmoothScroll />
        {children}
        <PageTransition />
        <TransitionTuner />
        <Cursor />
        <ClickTracking />
        <OwnerDeployStatus />
        <SiteAnalytics />
        </ContentNow>
      </body>
    </html>
  );
}
