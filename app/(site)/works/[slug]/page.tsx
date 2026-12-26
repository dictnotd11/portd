import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Detail from "@/components/sections/Detail";
import DetailMobile from "@/components/sections/mobile/DetailMobile";
import { siteName } from "@/lib/site";
import { loadContent } from "@/lib/contentServer";
import { numberOf, works } from "@/lib/content";

/**
 * A project's page (09 · Detail in design/site.yaml): /works/<slug>, the
 * project's name in the URL. /works/01, /works/02… open the same pages by
 * their number, so a link that has to outlive a rename (the CMS preview,
 * /map) can use one.
 */
export const dynamicParams = true; // a name that is no project's is the site's own 404 (find, below)

export function generateStaticParams() {
  return [...works.map((w) => ({ slug: w.slug })), ...works.map((_, i) => ({ slug: numberOf(i) }))];
}

const find = (slug: string) => {
  const byName = works.findIndex((w) => w.slug === slug);
  if (byName >= 0) return byName;
  const n = /^\d+$/.test(slug) ? parseInt(slug, 10) - 1 : -1;
  return n >= 0 && n < works.length ? n : -1;
};

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await loadContent();
  const i = find((await params).slug);
  if (i < 0) return {};
  const w = works[i];
  const intro = w.intro && !/^\(.*\)$/.test(w.intro) ? w.intro : `${w.title}, a project by Ngan Nguyen (Dict).`;
  return {
    title: `${w.title} — ${siteName()}`,
    description: intro,
    alternates: { canonical: w.href },
    openGraph: { title: `${w.title} — ${siteName()}`, description: intro, images: [w.gallery[0]] },
  };
}

export default async function WorkPage({ params }: Props) {
  await loadContent();
  const i = find((await params).slug);
  if (i < 0) notFound();
  return (
    <main>
      <div className="deskStage">
        <Detail index={i} />
      </div>
      <div className="mobStage">
        <DetailMobile index={i} />
      </div>
    </main>
  );
}
