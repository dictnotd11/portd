import Desktop from "@/components/Desktop";
import Mobile from "@/components/Mobile";
import Preloader from "@/components/Preloader";

export default function Page() {
  return (
    <main id="home">
      <Desktop />
      <Mobile />
      <Preloader />
    </main>
  );
}
