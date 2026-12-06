import About from "./About";
import Contact from "./Contact";
import Hero from "./Hero";
import Lively from "./Lively";
import Services from "./Services";
import Works from "./Works";
import { ACTIVE, HEIGHTS, type SectionId } from "./meta";

export { ACTIVE, HEIGHTS, stageHeight } from "./meta";
export type { SectionId } from "./meta";

const COMPONENTS: Record<SectionId, React.ComponentType<{ top: number }>> = {
  hero: Hero,
  about: About,
  services: Services,
  works: Works,
  lively: Lively,
  contact: Contact,
};

export function layout() {
  let top = 0;
  return ACTIVE.map((id) => {
    const entry = { id, top, Component: COMPONENTS[id], height: HEIGHTS[id] };
    top += HEIGHTS[id];
    return entry;
  });
}
