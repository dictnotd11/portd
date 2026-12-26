import type { Metadata } from "next";
import { words } from "@/lib/content";
import { shareImage, siteName } from "@/lib/site";
import { loadContent } from "@/lib/contentServer";
import Collect from "@/components/sections/Collect";
import CollectMobile from "@/components/sections/mobile/CollectMobile";

// The page has one name everywhere: Archive (docs/SITEMAP.md).
export async function generateMetadata(): Promise<Metadata> {
  await loadContent();
  const { title, description } = words.collect.seo;
  return {
    title,
    description,
    alternates: { canonical: "/collect" },
    openGraph: { title, description, type: "website", siteName: siteName(), images: [shareImage()] },
  };
}

/** The Collect page (10 · Collect): one strip per board, only one of them shown. */
export default async function CollectPage() {
  await loadContent();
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
