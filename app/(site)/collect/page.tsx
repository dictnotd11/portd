import type { Metadata } from "next";
import { SHARE_IMAGE } from "@/lib/site";
import Collect from "@/components/sections/Collect";
import CollectMobile from "@/components/sections/mobile/CollectMobile";

// The page has one name everywhere: Archive (docs/SITEMAP.md).
const TITLE = "Archive — Dict";
const ABOUT = "Archived projects by Ngan Nguyen (Dict), read sideways.";

export const metadata: Metadata = {
  title: TITLE,
  description: ABOUT,
  alternates: { canonical: "/collect" },
  openGraph: { title: TITLE, description: ABOUT, type: "website", siteName: "Dict", images: [SHARE_IMAGE] },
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
