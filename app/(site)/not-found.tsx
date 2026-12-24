import type { Metadata } from "next";
import { words } from "@/lib/content";
import NotFound from "@/components/sections/NotFound";

export const metadata: Metadata = { title: words.notFound.seo.title };

export default function NotFoundPage() {
  return (
    <main>
      <NotFound />
    </main>
  );
}
