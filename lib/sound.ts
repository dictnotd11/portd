import { inCmsPreview } from "./cmsPreview";

/**
 * The site's sounds (owner, 2027-01-02, chosen over thirteen rounds on a
 * listening page: direction Ding, in the manner of product interface sounds).
 * Everything is drawn here with Web Audio: there are no sound files.
 *
 * - Off until the reader turns it on; the choice stays in localStorage.
 * - One small bright bell, stopped before it can ring. Dry: no room, no echo,
 *   no tail, no swoosh.
 * - Only browsing projects changes its note, one per project, and only while
 *   it moves: nothing sounds when a poster stops.
 * - Over a button the bell opens to both sides with the cursor's lens, always
 *   on one note.
 * - Pinky comes out with one short bop in the same bell. She lands in silence.
 *
 * A browser lets a page sound only once it has been pressed. Until then, and
 * in the CMS preview, play() does nothing.
 */
export type Moment = "hover" | "press" | "slide" | "pageIn" | "pageOut" | "pinky" | "on";
type Say = { index?: number; dir?: number };
type Voice = (c: AudioContext, o: AudioNode, t: number, s: { index: number; dir: number; fast: number }) => void;

/** The owner's settings: the music, in semitones against a scale on D5, and which of its notes is Pinky's. */
const TONE = -2;
const PINKY = 3;

/** D major pentatonic over an octave, moved by TONE: one note per project, round and round. */
const SCALE = [587.33, 659.26, 739.99, 880, 987.77, 1174.66].map((f) => f * 2 ** (TONE / 12));
const note = (i: number) => SCALE[((i % 6) + 6) % 6];

// --- drawing a sound ---------------------------------------------------------
const N = 96;
const path = (f: (x: number) => number) => Float32Array.from({ length: N }, (_, i) => f(i / (N - 1)));
const ease = (x: number) => 1 - (1 - Math.min(1, x)) ** 3;
const half = (x: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, x)))) / 2;
/** Opens in `up` seconds, falls at k and is shut by the end, over the last `shut` seconds: nothing is left after d. */
const level = (a: number, d: number, up: number, k: number, shut: number) =>
  path((x) => a * half((x * d) / up) * Math.exp(-k * x) * half((d - x * d) / shut));

/** One sine whose pitch is hz(x), x from 0 to 1 along it. */
function line(c: AudioContext, o: AudioNode, t: number, d: number, hz: (x: number) => number, loud: Float32Array) {
  const v = c.createOscillator(), g = c.createGain();
  g.gain.value = 0;
  v.frequency.setValueCurveAtTime(path(hz), t, d);
  g.gain.setValueCurveAtTime(loud, t, d);
  v.connect(g).connect(o);
  v.start(t);
  v.stop(t + d);
}

/** From the left ear (-1) to the right (1) along the way. Old Safari has no panner: the middle then. */
function across(c: AudioContext, o: AudioNode, t: number, d: number, at: (x: number) => number): AudioNode {
  if (!c.createStereoPanner) return o;
  const p = c.createStereoPanner();
  p.pan.setValueCurveAtTime(path(at), t, d);
  p.connect(o);
  return p;
}

type Bell = { a?: number; d?: number; k?: number; up?: number; from?: number };
/** A small bell, its shine gone first, shut before it rings. `from` is where its pitch leaps up from, as a share of f. */
function ding(c: AudioContext, o: AudioNode, t: number, f: number, { a = 0.45, d = 0.13, k = 3.4, up = 0.002, from = 1 }: Bell = {}) {
  const v = c.createOscillator(), g = c.createGain(), shine = c.createOscillator(), much = c.createGain();
  g.gain.value = 0;
  much.gain.value = 0;
  v.frequency.setValueCurveAtTime(path((x) => f * (from + (1 - from) * ease(x / 0.2))), t, d);
  shine.frequency.value = f * 3.01;
  much.gain.setValueCurveAtTime(path((x) => f * 1.1 * Math.exp(-9 * x)), t, d);
  shine.connect(much).connect(v.frequency);
  g.gain.setValueCurveAtTime(level(a, d, up, k, 0.03), t, d);
  v.connect(g).connect(o);
  for (const z of [v, shine]) { z.start(t); z.stop(t + d); }
  line(c, o, t, d * 0.6, () => f * 2, level(a * 0.18, d * 0.6, up, 4, 0.02));
}

/** Two voices a hair apart that part from the middle to both sides. */
function spread(c: AudioContext, o: AudioNode, t: number, d: number, hz: (x: number) => number, loud: Float32Array) {
  for (const s of [-1, 1]) line(c, across(c, o, t, d, (x) => s * 0.95 * ease(x)), t, d, (x) => hz(x) * (1 + s * 0.005), loud);
}

// --- the moments ---------------------------------------------------------------
const VOICES: Record<Moment, Voice> = {
  // Opens as the lens does.
  hover(c, o, t) {
    const f = note(2), d = 0.11;
    ding(c, o, t, f, { a: 0.3, d, up: 0.012 });
    spread(c, o, t, d, () => f, level(0.24, d, 0.025, 2, 0.03));
  },
  press: (c, o, t) => ding(c, o, t, note(0), { d: 0.06 }),
  // The project's own note, crossing with the poster.
  slide: (c, o, t, { index, dir, fast }) =>
    ding(c, dir ? across(c, o, t, 0.12, (x) => dir * 0.4 * (1 - 2 * x)) : o, t, note(index), { d: 0.14 - 0.045 * fast }),
  // Up and quickening while the pink floods out…
  pageIn: (c, o, t) => ([[0, 0, 0.08], [0.08, 2, 0.08], [0.15, 3, 0.08], [0.21, 5, 0.17]] as const)
    .forEach(([w, i, d]) => ding(c, o, t + w, note(i), { d, a: 0.4 })),
  // …down and slowing while it draws back.
  pageOut: (c, o, t) => ([[0, 4, 0.08], [0.08, 3, 0.08], [0.17, 0, 0.15]] as const)
    .forEach(([w, i, d]) => ding(c, o, t + w, note(i), { d, a: 0.4 })),
  // One short bop: leaps up to its note and shuts, out to both sides.
  pinky(c, o, t) {
    const f = note(PINKY), d = 0.1;
    ding(c, o, t, f, { d, from: 0.5, k: 1.6 });
    spread(c, o, t, d, (x) => f * (0.5 + 0.5 * ease(x / 0.2)), level(0.24, d, 0.006, 1.4, 0.025));
  },
  on(c, o, t) {
    ding(c, o, t, note(0), { d: 0.09 });
    ding(c, o, t + 0.1, note(3), { d: 0.15 });
  },
};
/** Levels matched by ear-weighted measurement: page changes and projects lead, hover is the quietest. */
const LEVEL: Record<Moment, number> = { hover: 0.132, press: 0.427, slide: 0.347, pageIn: 0.269, pageOut: 0.398, pinky: 0.164, on: 0.288 };

// --- on, off, and when the browser lets us ---------------------------------------
const KEY = "portd:sound";
let on = false;
let read = false;
const heard = new Set<() => void>();
function load() {
  if (read || typeof window === "undefined") return;
  read = true;
  try { on = localStorage.getItem(KEY) === "1" && !inCmsPreview(); } catch {}
}
export const soundOn = () => { load(); return on; };
export function onSound(f: () => void) { heard.add(f); return () => void heard.delete(f); }

let ctx: AudioContext | null = null;
let into: AudioNode | null = null;
function open(): AudioContext | null {
  if (ctx) return ctx;
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  const c = new Ctx();
  // sound → volume → a limiter, so nothing ever adds up to a shout.
  const out = c.createGain();
  out.gain.value = 2.2;
  const lim = c.createDynamicsCompressor();
  lim.threshold.value = -10; lim.ratio.value = 8; lim.attack.value = 0.002; lim.release.value = 0.12;
  out.connect(lim).connect(c.destination);
  into = out;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) void c.suspend();
    else if (on) void c.resume();
  });
  return (ctx = c);
}

export function setSound(v: boolean) {
  load();
  if (inCmsPreview()) return;
  on = v;
  try { localStorage.setItem(KEY, v ? "1" : "0"); } catch {}
  heard.forEach((f) => f());
  if (v) play("on");
  else if (ctx) void ctx.suspend();
}

/** Any press lets the browser sound from then on. Called by components/SoundRoom.tsx. */
export function wake() {
  if (soundOn()) void open()?.resume().catch(() => {});
}

const last: Partial<Record<Moment, number>> = {};
/** What is still ringing and must give way to the next of its kind. */
const ringing: Partial<Record<Moment, GainNode>> = {};
const hush = (m: Moment, t: number, over: number) => {
  ringing[m]?.gain.cancelScheduledValues(t);
  ringing[m]?.gain.setTargetAtTime(0, t, over);
  delete ringing[m];
};

export function play(m: Moment, { index = 0, dir = 0 }: Say = {}) {
  if (!soundOn() || document.hidden) return;
  const c = open();
  if (!c || !into) return;
  if (c.state !== "running") {
    // Just opened: it may be a moment before it runs. Later than that the moment is gone.
    const asked = performance.now();
    void c.resume().then(() => { if (performance.now() - asked < 200) sing(c, m, index, dir); }).catch(() => {});
    return;
  }
  sing(c, m, index, dir);
}

function sing(c: AudioContext, m: Moment, index: number, dir: number) {
  if (!on || !into) return;
  const t = c.currentTime;
  const gap = t - (last[m] ?? -9);
  if (gap < 0.07) return;
  last[m] = t;
  // One after another in quick succession: softer and shorter.
  const fast = gap < 0.5 ? 1 - gap * 2 : 0;
  if (m === "slide") hush("slide", t, 0.015);
  if (m !== "slide") hush("hover", t, 0.012);
  const g = c.createGain();
  g.gain.value = LEVEL[m] * (m === "slide" || m === "hover" ? 1 - 0.45 * fast : 1);
  g.connect(into);
  // A press on a link is followed by its page: the second waits for the first.
  const wait = m === "pageIn" && t - (last.press ?? -9) < 0.09 ? 0.09 : 0.005;
  VOICES[m](c, g, t + wait, { index, dir: Math.sign(dir), fast });
  if (m === "slide" || m === "hover") ringing[m] = g;
}
