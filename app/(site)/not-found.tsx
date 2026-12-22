import type { Metadata } from "next";
import NotFound from "@/components/sections/NotFound";

export const metadata: Metadata = { title: "Page not found — Dict" };

export default function NotFoundPage() {
  return (
    <main>
      <NotFound />
    </main>
  );
}
