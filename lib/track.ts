/**
 * The service track, as geometry.
 *
 * Both boards run the same track: columns on a line a pitch apart, the line
 * sliding left while the page is held, each column filling in as it arrives.
 * What differs between them is only shape — how wide a column is, where the
 * first one starts, how many the board can show at once — so the shape is a
 * value, declared by the section that draws the columns and read back by the
 * score from the markup. One piece of motion code, two boards.
 *
 * Every length is in design pixels of the board the track is on.
 */
export type TrackGeo = {
  /** the first column's left edge at rest, and the pitch between columns */
  x0: number;
  pitch: number;
  /** where a column comes to rest at the far left */
  home: number;
  /** how many columns there are, and how many the board shows side by side */
  count: number;
  visible: number;
  /**
   * When a column arrives, in pitches still to travel: nothing at the first
   * number, everything at the second. The desktop column is fully arrived
   * one and a half pitches out, where the frame draws it; a phone shows one
   * column at a time, so its columns arrive as they come on to the screen.
   */
  arrive: [number, number];
  /** the picture's window: full height, the height the frame draws, growth per pitch */
  shotMax: number;
  shotRest: number;
  shotFall: number;
  /** the rule between columns, drawn down from its top */
  ruleMin: number;
  ruleMax: number;
  /** the scroll, in design pixels: the intro leaving, then the settle */
  lead: number;
  tail: number;
  /**
   * Held scroll after the settle, in design pixels, in which nothing moves:
   * every column on the board is all the way up and the reader has the time
   * to read the last of them before the page moves on. 0 when left out.
   */
  read?: number;
  /** scroll per pixel of track; 1 when left out */
  pace?: number;
  /** the share of each column's scroll it stands at home; 0 when left out */
  dwell?: number;
  /**
   * Where in the intro the track sets off, as a share of `lead`; 1 when left
   * out. On the desktop the first column is on the board from the start and
   * the track can wait for the headline to be gone. On a phone every column
   * starts off the edge, so a track that waited left the screen empty between
   * the last word sinking and the first column coming on: there it sets off
   * part way through the intro, and the column comes in as the type goes.
   */
  enter?: number;
  /**
   * The columns start off the board. The desktop draws the waiting clusters'
   * titles faded at its right edge, so a title there sinks with the intro and
   * comes back with its cluster; with nothing drawn waiting, a title is
   * simply below its edge until its column arrives.
   */
  offstage?: boolean;
};

/** Where the track sets off, in design pixels of held scroll. */
export const setOff = (g: TrackGeo) => g.lead * (g.enter ?? 1);

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * How far the track runs: until the last columns the board can show are on
 * it. On the desktop that is the first column home with two beside it; on a
 * phone, the last column home on its own.
 */
export const travel = (g: TrackGeo) =>
  g.x0 - g.home + Math.max(0, g.count - g.visible) * g.pitch;

/** How much of the page's scroll the section holds on to. */
export const run = (g: TrackGeo) =>
  Math.max(g.lead, setOff(g) + travel(g) * (g.pace ?? 1)) + g.tail + (g.read ?? 0);

/** How many pitches column `i` has left to travel, with the track at `t`. */
export const pitchesOut = (g: TrackGeo, i: number, t = 0) =>
  (g.x0 + i * g.pitch - t - g.home) / g.pitch;

/** A column's arrival, 0 to 1. Snapped to nothing just above nothing. */
export const arrival = (g: TrackGeo, u: number) => {
  const [from, to] = g.arrive;
  const v = clamp01((from - u) / (from - to));
  return v < 0.01 ? 0 : v;
};

/**
 * The picture's window: shut, or at least the height the frame draws, and
 * past arrival growing as the column travels on. `done` is the settle, which
 * brings every column to the full height whatever pitch it stopped at.
 */
export const shotHeight = (g: TrackGeo, u: number, fill: number, done = 0) =>
  fill <= 0 ? 0 : Math.max(g.shotRest, g.shotMax - g.shotFall * u * (1 - done));

/** The window said as a clip from the bottom, and the picture as a scale. */
export const shotShut = (g: TrackGeo, h: number) => 100 * (1 - Math.min(1, h / g.shotMax));
export const shotZoom = (g: TrackGeo, h: number) => Math.max(1, h / g.shotRest);

/**
 * The reel, as geometry: the same idea for Works. A line of slots a pitch
 * apart, the one in the middle full size and its neighbours smaller, held
 * while the scroll walks the line past the middle.
 */
export type ReelGeo = {
  pitch: number;
  small: number;
  count: number;
  /** the hold, in design pixels of scroll: the pause, a project's worth, the pause */
  lead: number;
  step: number;
  tail: number;
  /** the opening, in seconds: the middle alone, then the row coming out */
  hold: number;
  spread: number;
  stagger: number;
};

export const reelRun = (g: ReelGeo) => g.lead + (g.count - 1) * g.step + g.tail;

/** Read a geometry back off the element that declared it. */
export function readGeo<T>(el: HTMLElement, key: string): T | null {
  const raw = el.dataset[key];
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}
