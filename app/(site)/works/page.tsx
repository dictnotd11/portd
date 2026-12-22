import type { Metadata } from "next";
import { SHARE_IMAGE } from "@/lib/site";
import Gallery from "@/components/sections/Gallery";
import GalleryMobile from "@/components/sections/mobile/GalleryMobile";
import RailTuner from "@/components/works/RailTuner";

const TITLE = "Works — Dict";
const ABOUT = "Projects by Ngan Nguyen (Dict): pick a work.";

export const metadata: Metadata = {
  title: TITLE,
  description: ABOUT,
  alternates: { canonical: "/works" },
  openGraph: { title: TITLE, description: ABOUT, type: "website", siteName: "Dict", images: [SHARE_IMAGE] },
};

/** The Works page: one held section per board, only one of them shown. */
export default function WorksPage() {
  return (
    <main>
      <div className="deskStage">
        <Gallery />
      </div>
      <div className="mobStage">
        <GalleryMobile />
      </div>
      <RailTuner />
    </main>
  );
}
