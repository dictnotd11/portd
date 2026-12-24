/**
 * A sheet of paper in flight (owner, 2026-12-21: the Works page's posters
 * only hovered; they slid along the rail as stiff cards and nothing read as
 * a poster flying).
 *
 * What the air does to a light sheet that is moving, on top of the pose the
 * rail gives it at that place (lib/rail.ts). Everything answers the sheet's
 * speed, levels off with tanh however fast the reader scrolls, and is
 * nothing at rest, where the idle float takes over:
 *
 *   tip      the leading edge dips into the air (pitch)
 *   bank     it tilts over into its travel (roll), the way a sheet slides
 *            sideways down the air rather than flat
 *   turn     it swings round a little to follow where it is going (yaw)
 *   air      the air presses the bow it already has deeper (never flips it:
 *            tanh of the bow, as the rail's wind curl)
 *   flutter  the paper flaps: its two bows wave, out of step, faster the
 *            faster it goes, and each sheet on its own phase
 *   rise     it lifts off the line while it travels and settles back
 *
 * Values in motion.rail.fly (design/tokens.json), live on the owner's panel
 * on /works (group Lúc bay, lib/railTuning.ts).
 */
import type { Pose } from "./paper3d";

export type Fly = {
  tip: number;
  bank: number;
  turn: number;
  air: number;
  flutter: number;
  flutterHz: number;
  rise: number;
  /** The speed (projects per second) at which the effects reach about three quarters of their full size. */
  speedRef: number;
};

const TAU = Math.PI * 2;

/**
 * Smoothed flight state for one deck: the speed the effects answer, eased so
 * a spring setting off or a scroll stopping never steps the sheet's shape.
 */
export function flightState() {
  let v = 0;
  let phase = 0;
  return {
    /** Feed the deck's signed speed (projects per second) once a frame. */
    step(speed: number, dt: number, lag: number, fly: Fly) {
      v += (speed - v) * (1 - Math.exp(-dt / Math.max(0.01, lag)));
      // The flap's clock runs faster with the speed, so a sheet in a strong
      // wind flaps quicker; its phase is integrated, so a change of speed
      // never jumps the wave.
      const a = Math.tanh(Math.abs(v) / Math.max(0.05, fly.speedRef));
      phase += TAU * fly.flutterHz * (0.55 + 0.45 * a) * dt;
      return { v, a, phase };
    },
  };
}

/**
 * Apply flight to one sheet's pose. `v` is the smoothed signed speed, `a` its
 * strength 0…1, `phase` the flap clock, `ph` the sheet's own phase and `size`
 * its size against the middle slot (for the rise, in board pixels).
 */
export function fly(pose: Pose, s: { v: number; a: number; phase: number }, ph: number, size: number, k: Fly) {
  const dir = Math.tanh(s.v / Math.max(0.05, k.speedRef));
  const a = s.a;
  pose.pitch += k.tip * dir;
  pose.roll += k.bank * dir;
  pose.yaw += k.turn * dir;
  pose.cv += Math.tanh(pose.cv / 0.25) * k.air * a;
  pose.cu += Math.tanh(pose.cu / 0.25) * k.air * 0.5 * a;
  const w = s.phase + ph;
  pose.cv += k.flutter * a * Math.sin(w);
  pose.cu += k.flutter * 0.55 * a * Math.sin(w * 1.37 + 1.1);
  pose.roll += k.flutter * 0.18 * a * Math.sin(w * 0.83 + 2.3);
  pose.y -= k.rise * size * a;
  return pose;
}

/** The flutter in place: motion.flight.idle in design/tokens.json. */
export type Flap = {
  bend: number;
  waves: number;
  bow: number;
  lean: number;
  sway: number;
  roll: number;
  yaw: number;
  lift: number;
};

/** How wide a bowed sheet stands, against the same sheet flat. */
const across = (cu: number) => (Math.abs(cu) > 1e-5 ? Math.sin(cu) / cu : 1);

/**
 * A sheet fluttering where it is (owner, 2026-12-23).
 *
 * The paper bends in an S: a slow wave runs through it from its leading edge
 * to its loose one, so one half rises as the other falls (`bend`, `waves`).
 * Bowing the whole sheet one way and then the other was tried first and read
 * as a V flapping, coarse and too quick. The sheet's own bow eases to `bow`
 * so the wave shows, and it keeps leaning the way it was, about `lean`: a
 * wave is only seen on a sheet that is not flat on to the reader. Around
 * that it sways, rocks and swings a little, slower than the wave.
 *
 * It grows out of the shape the sheet stands in (owner, 2026-12-24: it
 * jerked over into the S): the wave starts lying along the bow the sheet
 * already has, with nothing else moved, and runs on from there.
 *
 * `turns` is the clock in waves, 0 as the flutter sets off, `m` the sheet's
 * number (each keeps a beat of its own), `size` its size
 * against the middle slot, `on` 0…1 how far the flutter has come up and
 * `amount` its strength (1 the design).
 */
export function flutter(pose: Pose, turns: number, m: number, size: number, on: number, amount: number, k: Flap) {
  const w = TAU * turns * (m % 2 ? 0.88 : 1.06) + (m % 2 ? 0.35 : -0.35);
  const phase = w - (Math.PI / 2) * Math.sign(pose.cu || 1);
  const g = on * amount;
  const ease = on * Math.min(1, amount);
  pose.pitch += (k.lean * Math.tanh(pose.pitch / 0.06) - pose.pitch) * ease + k.sway * g * Math.sin(w * 0.61);
  // Bowed less, a sheet reaches wider: drawn that much smaller it keeps the
  // room it had between its neighbours.
  const was = across(pose.cu);
  pose.cu += (k.bow * Math.tanh(pose.cu / 0.25) - pose.cu) * ease;
  pose.s *= was / across(pose.cu);
  pose.roll += k.roll * g * Math.sin(w * 0.61);
  pose.yaw += k.yaw * g * Math.sin(w * 0.43);
  pose.y -= k.lift * size * g * Math.sin(w * 0.61);
  // Gusts: no two waves quite as deep.
  pose.wave = { bend: k.bend * g * (0.88 + 0.12 * Math.sin(w * 0.37)), count: k.waves, phase };
  return pose;
}
