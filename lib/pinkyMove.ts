import { tokens } from "./tokens";
import { EYE, eyeToFile } from "./pinkyArt";

/**
 * Pinky's jump out of the hole, as the preloader makes it (components/
 * Preloader.tsx) and every page without it (components/PinkyAppear.tsx): what the two
 * share, so they cannot drift apart.
 */
const P = tokens.motion.preloader;

/** The sheets of one train that follows her out in the preloader. */
export const TRAIN = 3;
/** From leaving the hole to touching the ground: she lands as the last sheet goes under. */
export const LAND = P.trainDelay + (TRAIN - 1) * P.trainLag + P.trainFly;
/** The way down from her apex in the preloader, over the trains. */
export const FALL = LAND - P.jump;

/**
 * The turnaround (owner, 2026-12-18): as she jumps out of the hole she spins
 * once about her upright axis. Drawn flat, a turn is told by the eye: it
 * slides across her face and narrows towards the edge, goes round the back
 * (hidden) and comes in from the other side, while she slims a touch side on.
 * Two streaks sweep across her front with the turn, for the swoosh.
 */
const SPIN_R = 58; // how far the eye slides from her middle, side on (asset units)
export const SWOOSH = [
  { d: "M-22 108 A103.5 20 0 0 0 185 108", len: 330 },
  { d: "M2 62 A79.5 15 0 0 0 161 62", len: 254 },
];

/** How wide she is at this point of the turn: a touch slimmer side on. */
export const turnWidth = (spin: number) => 0.93 + 0.07 * Math.abs(Math.cos(spin * Math.PI * 2));

/** Writes the turn: the eye's place on her face and the two streaks. */
export function paintTurn(
  eye: SVGGElement | null,
  swoosh: SVGGElement | null,
  st: { spin: number; streak: number; blink?: number; file: number },
) {
  const a = st.spin * Math.PI * 2;
  const face = Math.cos(a);
  eye?.setAttribute("visibility", face > 0.03 ? "visible" : "hidden");
  eye?.setAttribute(
    "transform",
    `translate(${EYE.cx + SPIN_R * Math.sin(a)} ${EYE.cy}) scale(${Math.max(0.03, face)} ${st.blink ?? 1}) translate(${-EYE.cx} ${-EYE.cy}) ${eyeToFile(st.file)}`,
  );
  swoosh?.querySelectorAll("path").forEach((el, i) => {
    const { len } = SWOOSH[i];
    const t = Math.min(1, Math.max(0, st.streak * 1.15 - i * 0.15));
    el.setAttribute("opacity", String(0.85 * Math.sin(Math.PI * t)));
    // The streak runs along her front with the turn, left to right.
    el.setAttribute("stroke-dashoffset", String(len * (0.35 - 1.35 * t)));
  });
}
