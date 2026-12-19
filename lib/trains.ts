/**
 * The preloader's two trains of posters (owner, 2026-12-18; canvas A2), drawn
 * as real sheets of paper: the same bent, perspective sheet as the Works rail
 * and the hero deck (lib/paper3d.ts, lib/railGL.ts), not flat cards.
 *
 * A sheet's place along its path is given from outside (a tween of u, 0 at
 * the hole, 1 at the gathering point under the bottom edge). How it flies is
 * physics, worked out every frame from how it moves:
 *
 *   · it tips into its direction of travel, top first (roll from the
 *     sideways speed, pitch from the up-and-down speed);
 *   · it turns its face to the reader as it swings out in front (yaw);
 *   · the air bows it further the faster it goes, levelling off (tanh), as
 *     on the Works rail;
 *   · paper has weight and give: every one of these follows its target
 *     through a soft spring, so it answers late, overshoots a little and
 *     flutters as it settles.
 *
 * Nothing fades and nothing smears: speed shows as tip, turn and curl.
 */
import { paperMesh, type Pose } from "./paper3d";
import { makePainter } from "./railGL";
import { loadArt } from "./art";

type Pt = [number, number];

export type Train = {
  /** The path, a cubic Bézier on the 1440 × 800 board. */
  path: Pt[];
  /** −1 the left train, 1 the right. */
  side: number;
  /** The picture on the sheet. */
  image: string;
  /** Where the sheet is along the path; set from outside. */
  flight: { u: number };
};

/** How large a sheet is along its flight: small out of the hole, biggest as
 *  it swings in front of the screen, a little smaller going under. 1 is a
 *  357 × 231 sheet (lib/paper3d.ts). */
export const trainScale = (u: number) =>
  0.62 * (0.2 + 1.5 * Math.sin((Math.PI / 2) * Math.min(u / 0.62, 1)) ** 2 - 0.55 * Math.max(0, (u - 0.62) / 0.38) ** 2);

const bez = (P: Pt[], t: number): Pt => {
  const m = 1 - t;
  const a = m * m * m, b = 3 * m * m * t, c = 3 * m * t * t, d = t * t * t;
  return [a * P[0][0] + b * P[1][0] + c * P[2][0] + d * P[3][0], a * P[0][1] + b * P[1][1] + c * P[2][1] + d * P[3][1]];
};

/** The lens the sheets are seen through, in board pixels: a little deeper
 *  than the Works rail, so a sheet swinging forward visibly comes closer. */
const FOCAL = 1800;
/** Speeds, in board pixels per second, at which the tip and the bow are
 *  about three quarters of their most. */
const TIP_AT = 1400;
const WIND_AT = 1600;
/** The paper's give: a soft, lightly damped spring (it overshoots and flutters). */
const FREQ = 2.4; // Hz
const DAMP = 0.38;

type Spring = { x: number; v: number };
const spring = (s: Spring, target: number, h: number) => {
  const w = 2 * Math.PI * FREQ;
  s.v += (-w * w * (s.x - target) - 2 * DAMP * w * s.v) * h;
  s.x += s.v * h;
};

/**
 * Starts drawing the trains on `canvas`, which covers the overlay; `board`
 * is the 1440 × 800 board the paths are drawn on. Returns a stop function
 * that also frees the GL context.
 */
export function flyTrains(
  canvas: HTMLCanvasElement,
  board: HTMLElement,
  trains: Train[],
  /** The board's width in design pixels, the sheets' size against the
   *  desktop's, and the lens (phone: 390, 0.5, 900). */
  opts: { boardW: number; size: number; focal: number } = { boardW: 1440, size: 1, focal: FOCAL },
): () => void {
  const pictures = [...new Set(trains.map((t) => t.image))];
  const art = pictures.map((src) => loadArt(src).img);
  const picOf = trains.map((t) => pictures.indexOf(t.image));
  const paint = makePainter(canvas, art, [0.93, 0.93, 0.92]);

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);

  const state = trains.map(() => ({
    last: null as Pt | null,
    vx: 0,
    vy: 0,
    roll: { x: 0, v: 0 },
    pitch: { x: 0, v: 0 },
    yaw: { x: 0, v: 0 },
    wind: { x: 0, v: 0 },
  }));

  let last = performance.now();
  let raf = 0;
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    const br = board.getBoundingClientRect(), cr = canvas.getBoundingClientRect();
    const k = br.width / opts.boardW;
    paint.begin(dpr * k, dpr * (br.left - cr.left), dpr * (br.top - cr.top));

    trains.forEach((t, i) => {
      const u = t.flight.u;
      const s = state[i];
      if (u <= 0 || u >= 1) { s.last = null; return; }
      const [x, y] = bez(t.path, u);
      // Velocity, smoothed over a few frames so a long frame cannot kick it.
      if (s.last && dt > 0) {
        const a = 1 - Math.exp(-dt / 0.05);
        s.vx += ((x - s.last[0]) / dt - s.vx) * a;
        s.vy += ((y - s.last[1]) / dt - s.vy) * a;
      }
      s.last = [x, y];
      const speed = Math.hypot(s.vx, s.vy);

      // Targets: tip into the travel, face the reader out in front, bow in the air.
      const rollT = 0.42 * Math.tanh(s.vx / TIP_AT);
      const pitchT = -0.5 * Math.tanh(s.vy / TIP_AT);
      const yawT = -t.side * 0.45 * Math.sin(Math.PI * Math.min(1, u / 0.75)) + 0.2 * Math.tanh(s.vx / TIP_AT);
      const windT = 0.5 * Math.tanh(speed / WIND_AT);
      let left = dt;
      while (left > 0) {
        const h = Math.min(left, 1 / 240);
        spring(s.roll, rollT, h);
        spring(s.pitch, pitchT, h);
        spring(s.yaw, yawT, h);
        spring(s.wind, windT, h);
        left -= h;
      }

      const pose: Pose = {
        x,
        y,
        s: trainScale(u) * opts.size,
        yaw: s.yaw.x,
        pitch: s.pitch.x,
        roll: s.roll.x,
        cu: 0.45 + s.wind.x,
        cv: -(0.18 + 0.6 * s.wind.x),
      };
      paint.sheet(paperMesh(pose, opts.focal), picOf[i], 0.12);
    });
  };
  frame();

  return () => {
    cancelAnimationFrame(raf);
    paint.dispose();
  };
}
