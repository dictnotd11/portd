import { inCmsPreview } from "./cmsPreview";

/**
 * The site's sounds (owner, 2027-01-02, chosen over ten rounds on a listening
 * page). Everything is drawn here with Web Audio: there are no sound files.
 *
 * - Off until the reader turns it on; the choice stays in localStorage.
 * - Notes, short, clear and light (trong, thanh): no swoosh, no real water, no
 *   octave underneath.
 * - Only browsing projects changes its note, one per project, and only while
 *   it moves: nothing sounds when a poster stops.
 * - Over a button one voice opens with the cursor's lens, always on one note.
 * - Pinky comes out with one pop, on a note of the same scale and in the same
 *   glassy voice, that spreads to both sides. She lands in silence.
 *
 * A browser lets a page sound only once it has been pressed. Until then, and
 * in the CMS preview, play() does nothing.
 */
export type Moment = "hover" | "press" | "slide" | "pageIn" | "pageOut" | "pinky";
type Say = { index?: number; dir?: number };
type Voice = (c: AudioContext, o: AudioNode, t: number, s: { index: number; dir: number; fast: number }) => void;

/** The owner's settings: the music, in semitones against a scale on D5, and which of its notes is Pinky's. */
const TONE = -2;
const PINKY = 3;

/** D major pentatonic over an octave, moved by TONE: one note per project, round and round. */
const SCALE = [587.33, 659.26, 739.99, 880, 987.77, 1174.66].map((f) => f * 2 ** (TONE / 12));
const note = (i: number) => SCALE[((i % 6) + 6) % 6];

// --- drawing a sound ---------------------------------------------------------
const N = 64;
const path = (f: (x: number) => number) => Float32Array.from({ length: N }, (_, i) => f(i / (N - 1)));
/** Swells as a half cosine over `at` of its length, then dies away: no edge at either end. */
const round = (a: number, at: number, k: number) => path((x) =>
  x < at ? (a * (1 - Math.cos((Math.PI * x) / at))) / 2 : (a * (Math.exp((-k * (x - at)) / (1 - at)) - Math.exp(-k))) / (1 - Math.exp(-k)));
const ease = (x: number) => 1 - (1 - x) ** 3;
const smooth = (x: number) => x * x * (3 - 2 * x);

/** One sine whose pitch is hz(x), x from 0 to 1 along it. */
function line(c: AudioContext, o: AudioNode, t: number, d: number, hz: (x: number) => number, level: Float32Array) {
  const v = c.createOscillator(), g = c.createGain();
  g.gain.value = 0;
  v.frequency.setValueCurveAtTime(path(hz), t, d);
  g.gain.setValueCurveAtTime(level, t, d);
  v.connect(g).connect(o);
  v.start(t);
  v.stop(t + d);
}

/** Somewhere between the left ear (-1) and the right (1). Old Safari has no panner: the middle then. */
function side(c: AudioContext, o: AudioNode, at: number): AudioNode {
  if (!at || !c.createStereoPanner) return o;
  const p = c.createStereoPanner();
  p.pan.value = at;
  p.connect(o);
  return p;
}

/** A note: a short scoop into it and then the note itself, standing still, with a faint shine on top that goes first. */
function glass(c: AudioContext, o: AudioNode, t: number, f: number, { a = 0.5, d = 0.22, scoop = 0.84, by = 0.14 } = {}) {
  const hz = (m: number) => (x: number) => f * m * (scoop + (1 - scoop) * ease(Math.min(1, x / by)));
  line(c, o, t, d, hz(1), round(a, 0.06, 3.6));
  line(c, o, t, d * 0.6, (x) => hz(2)(x * 0.6), round(a * 0.1, 0.06, 3.6));
  for (const s of [-1, 1]) {
    const p = side(c, o, s * 0.75);
    line(c, p, t, d, hz(1 + s * 0.003), round(a * 0.22, 0.09, 3.6));
    line(c, p, t, d * 0.5, hz(s < 0 ? 3 : 4), round(a * (s < 0 ? 0.07 : 0.045), 0.08, 4.5));
  }
}

/** Soft noise in `ch` ears; `shape` is its level along the way, `dull` how dull it is. */
function air(c: BaseAudioContext, ch: number, secs: number, shape: (x: number) => number, dull: (x: number) => number) {
  const n = Math.floor(c.sampleRate * secs), b = c.createBuffer(ch, n, c.sampleRate);
  for (let k = 0; k < ch; k++) {
    const d = b.getChannelData(k);
    let p = 0;
    for (let i = 0; i < n; i++) {
      const x = i / n;
      p += (Math.random() * 2 - 1 - p) * dull(x);
      d[i] = p * shape(x);
    }
  }
  return b;
}

// --- the moments ---------------------------------------------------------------
const VOICES: Record<Moment, Voice> = {
  // One voice that opens as the lens does.
  hover(c, o, t) {
    const d = 0.3, f = note(2), wide = (x: number) => smooth(Math.min(1, x / 0.5));
    line(c, o, t, d, (x) => f * (0.8 + 0.2 * wide(x)), round(0.5, 0.42, 3.2));
    line(c, o, t + d * 0.2, d * 0.6, (x) => f * 3 * (0.94 + 0.06 * wide(x)), round(0.05, 0.45, 3.5));
  },
  press: (c, o, t) => glass(c, o, t, note(0), { d: 0.11, scoop: 1.2, by: 0.3 }),
  // The project's own note, crossing with the poster.
  slide(c, o, t, { index, dir, fast }) {
    let p = o;
    if (dir && c.createStereoPanner) {
      const pan = c.createStereoPanner();
      pan.pan.setValueAtTime(dir * 0.4, t);
      pan.pan.linearRampToValueAtTime(-dir * 0.4, t + 0.2);
      pan.connect(o);
      p = pan;
    }
    glass(c, p, t, note(index), { d: 0.24 - 0.07 * fast });
  },
  // Up and quickening while the pink floods out…
  pageIn: (c, o, t) => ([[0, 0, 0.14], [0.13, 2, 0.13], [0.24, 3, 0.12], [0.335, 5, 0.25]] as const)
    .forEach(([w, i, d]) => glass(c, o, t + w, note(i), { d, a: i === 5 ? 0.4 : 0.5 })),
  // …down and slowing while it draws back.
  pageOut: (c, o, t) => ([[0, 4, 0.11], [0.1, 3, 0.14], [0.235, 0, 0.26]] as const)
    .forEach(([w, i, d]) => glass(c, o, t + w, note(i), { d, scoop: 1.1 })),
  // Let go with a pop, in the middle; then the note parts to both sides.
  pinky(c, o, t) {
    const f = note(PINKY);
    const v = c.createOscillator(), g = c.createGain();
    v.frequency.setValueAtTime(f * 0.7, t);
    v.frequency.exponentialRampToValueAtTime(f, t + 0.007);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.42, t + 0.0015);
    g.gain.setTargetAtTime(0, t + 0.003, 0.009);
    v.connect(g).connect(o);
    v.start(t);
    v.stop(t + 0.08);
    glass(c, o, t, f, { d: 0.3, scoop: 0.72, by: 0.05 });
    for (const s of [-1, 1]) {
      const d = 0.5;
      let p = o;
      if (c.createStereoPanner) {
        const pan = c.createStereoPanner();
        pan.pan.setValueCurveAtTime(path((x) => s * 0.9 * ease(x)), t, d);
        pan.connect(o);
        p = pan;
      }
      line(c, p, t, d, () => f * (1 + s * 0.003), round(0.24, 0.22, 3));
      line(c, p, t + 0.03, d * 0.7, () => f * (s < 0 ? 2 : 3), round(0.035, 0.25, 3.5));
    }
  },
};
/** Levels matched by ear-weighted measurement: page changes and projects lead, hover is the quietest. */
const LEVEL: Record<Moment, number> = { hover: 0.064, press: 0.186, slide: 0.193, pageIn: 0.254, pageOut: 0.193, pinky: 0.160 };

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
let out: GainNode | null = null;
function open(): AudioContext | null {
  if (ctx) return ctx;
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  const c = new Ctx();
  // sound → a small bright room → volume → a limiter, so nothing ever adds up to a shout.
  out = c.createGain();
  out.gain.value = 2.2;
  const lim = c.createDynamicsCompressor();
  lim.threshold.value = -10; lim.ratio.value = 8; lim.attack.value = 0.002; lim.release.value = 0.12;
  out.connect(lim).connect(c.destination);
  const low = c.createBiquadFilter(), room = c.createConvolver(), wet = c.createGain();
  low.type = "lowpass"; low.frequency.value = 6500; low.Q.value = 0.5;
  room.buffer = air(c, 2, 0.22, (x) => Math.exp(-6 * x) * Math.min(1, x * 24), () => 0.12);
  wet.gain.value = 0.28;
  low.connect(out);
  low.connect(room).connect(wet).connect(out);
  into = low;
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
  if (v) play("pinky");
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
