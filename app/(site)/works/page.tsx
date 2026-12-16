import type { Metadata } from "next";
import Gallery from "@/components/sections/Gallery";
import GalleryMobile from "@/components/sections/mobile/GalleryMobile";

export const metadata: Metadata = {
  title: "Works — Dict",
  description: "Projects by Ngan Nguyen (Dict): pick a work.",
  alternates: { canonical: "/works" },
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
    </main>
  );
}
