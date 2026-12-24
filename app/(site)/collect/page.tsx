import type { Metadata } from "next";
import { words } from "@/lib/content";
import { SHARE_IMAGE, SITE_NAME } from "@/lib/site";
import Collect from "@/components/sections/Collect";
import CollectMobile from "@/components/sections/mobile/CollectMobile";

// The page has one name everywhere: Archive (docs/SITEMAP.md).
const { title: TITLE, description: ABOUT } = words.collect.seo;

export const metadata: Metadata = {
  title: TITLE,
  description: ABOUT,
  alternates: { canonical: "/collect" },
  openGraph: { title: TITLE, description: ABOUT, type: "website", siteName: SITE_NAME, images: [SHARE_IMAGE] },
};

/** The Collect page (10 · Collect): one strip per board, only one of them shown. */
export default function CollectPage() {
  return (
    <main>
      <div className="deskStage">
        <Collect />
      </div>
      <div className="mobStage">
        <CollectMobile />
      </div>
    </main>
  );
}
