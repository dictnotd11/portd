import type { Metadata } from "next";
import { words } from "@/lib/content";
import { shareImage, siteName } from "@/lib/site";
import { loadContent } from "@/lib/contentServer";
import Gallery from "@/components/sections/Gallery";
import GalleryMobile from "@/components/sections/mobile/GalleryMobile";
import RailTuner from "@/components/works/RailTuner";

export async function generateMetadata(): Promise<Metadata> {
  await loadContent();
  const { title, description } = words.gallery.seo;
  return {
    title,
    description,
    alternates: { canonical: "/works" },
    openGraph: { title, description, type: "website", siteName: siteName(), images: [shareImage()] },
  };
}

/** The Works page: one held section per board, only one of them shown. */
export default async function WorksPage() {
  await loadContent();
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
