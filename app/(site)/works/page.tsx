import type { Metadata } from "next";
import { words } from "@/lib/content";
import { SHARE_IMAGE, SITE_NAME } from "@/lib/site";
import Gallery from "@/components/sections/Gallery";
import GalleryMobile from "@/components/sections/mobile/GalleryMobile";
import RailTuner from "@/components/works/RailTuner";

const { title: TITLE, description: ABOUT } = words.gallery.seo;

export const metadata: Metadata = {
  title: TITLE,
  description: ABOUT,
  alternates: { canonical: "/works" },
  openGraph: { title: TITLE, description: ABOUT, type: "website", siteName: SITE_NAME, images: [SHARE_IMAGE] },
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
