/**
 * How long ExtraPoster holds the page: one step per poster in Hero › Posters
 * (motion.flight.*Step), so the whole list has the scroll to run out past the
 * left edge. The markup is drawn with the list as it is, so the page has its
 * full height from the start and a reload lands where it was.
 */
import { fromContent } from "./contentNow";
import { posters } from "./content";
import { tokens } from "./tokens";

let count: number = fromContent(() => posters.filter((p) => p.image).length, (x) => (count = x));
export let FLIGHT_RUN: number = fromContent(() => count * tokens.motion.flight.desktopStep, (x) => (FLIGHT_RUN = x));
export let M_FLIGHT_RUN: number = fromContent(() => count * tokens.motion.flight.phoneStep, (x) => (M_FLIGHT_RUN = x));
