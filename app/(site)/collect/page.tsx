import type { Metadata } from "next";
import Collect from "@/components/sections/Collect";
import CollectMobile from "@/components/sections/mobile/CollectMobile";

export const metadata: Metadata = {
  title: "Collect — Dict",
  description: "Archived projects by Ngan Nguyen (Dict), read sideways.",
  alternates: { canonical: "/collect" },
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
