import type { Metadata } from "next";
import { words } from "@/lib/content";
import { loadContent } from "@/lib/contentServer";
import NotFound from "@/components/sections/NotFound";

export const generateMetadata = async (): Promise<Metadata> => (await loadContent(), { title: words.notFound.seo.title });

export default async function NotFoundPage() {
  await loadContent();
  return (
    <main>
      <NotFound />
    </main>
  );
}
