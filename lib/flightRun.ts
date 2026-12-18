/**
 * How long ExtraPoster holds the page: one step per poster in Hero › Posters
 * (motion.flight.*Step), so the whole list has the scroll to run out past the
 * left edge. The list is baked in at build, so the page is its full height in
 * the markup and a reload lands where it was.
 */
import { posters } from "./content";
import { tokens } from "./tokens";

const count = posters.filter((p) => p.image).length;
export const FLIGHT_RUN = count * tokens.motion.flight.desktopStep;
export const M_FLIGHT_RUN = count * tokens.motion.flight.phoneStep;

/** How much the page shortens once the section has been passed: all of it. */
export const FLIGHT_GONE = 817 + FLIGHT_RUN; // DESK_FLIGHT.board.h
export const M_FLIGHT_GONE = 343 + M_FLIGHT_RUN; // PHONE_FLIGHT.board.h
