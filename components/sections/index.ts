import { fromContent } from "@/lib/contentNow";
import About from "./About";
import Contact from "./Contact";
import Hero from "./Hero";
import Flight from "./Flight";
import { FLIGHT_RUN } from "@/lib/flightRun";
import Lively from "./Lively";
import Services, { SVC_RUN } from "./Services";
import Works, { WORKS_RUN } from "./Works";
import { ACTIVE, HEIGHTS, type SectionId } from "./meta";

export { ACTIVE, HEIGHTS } from "./meta";

/**
 * The scroll a section holds the page for, in design pixels.
 *
 * It is part of the section's height in the markup: the page is as long as it
 * is going to be before any script runs, so nothing moves under the reader
 * once it does and the browser can put a reloaded page back where it was.
 */
let ROOM: Partial<Record<SectionId, number>> = fromContent(() => ({ flight: FLIGHT_RUN, services: SVC_RUN, works: WORKS_RUN }), (x) => (ROOM = x));
const tall = (id: SectionId) => HEIGHTS[id] + (ROOM[id] ?? 0);

export let stageHeight: number = fromContent(() => ACTIVE.reduce((h, id) => h + tall(id), 0), (x) => (stageHeight = x));
export type { SectionId } from "./meta";

const COMPONENTS: Record<SectionId, React.ComponentType<{ top: number }>> = {
  hero: Hero,
  flight: Flight,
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
    top += tall(id);
    return entry;
  });
}
