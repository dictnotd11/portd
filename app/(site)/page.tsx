import type { Metadata } from "next";
import Desktop from "@/components/Desktop";
import KeepPlace from "@/components/KeepPlace";
import Mobile from "@/components/Mobile";
import Preloader from "@/components/Preloader";
import RailTuner from "@/components/works/RailTuner";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Page() {
  return (
    <main id="home">
      <Desktop />
      <Mobile />
      <KeepPlace />
      <Preloader board="desk" />
      <Preloader board="phone" />
      {/* Owner only: ExtraPoster's spacing and size contrast. */}
      <RailTuner groups={["ExtraPoster"]} />
    </main>
  );
}
