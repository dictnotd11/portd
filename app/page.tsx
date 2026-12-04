import Stage from "@/components/Stage";
import Desktop from "@/components/Desktop";
import Mobile from "@/components/Mobile";

export default function Page() {
  return (
    <main id="home">
      <Stage>
        <Desktop />
      </Stage>
      <Mobile />
    </main>
  );
}
