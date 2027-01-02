"use client";

import SoundButton from "@/components/SoundButton";
import { fromContent } from "@/lib/contentNow";
import { useCallback, useEffect, useRef, type RefObject } from "react";
import gsap from "gsap";
import { Picture } from "@/components/Picture";
import { collectItems, numberOf, partOf, words, type CollectItem } from "@/lib/content";
import { prefersReducedMotion } from "@/lib/motion";
import { useCrossed } from "@/lib/useCrossed";
import { intro } from "@/lib/reveal";
import { scrubLeave, type LeavePiece } from "@/lib/scrubLeave";
import { fontsReady } from "@/lib/fonts";
import { tokens } from "@/lib/tokens";
import { isGuided } from "@/lib/smoothScroll";
import { LOOPS, useStrip, type Strip, type StripPlace } from "@/lib/useStrip";
import { r } from "@/lib/px";
import { CornerNext, type CornerNextHandle } from "../CornerNext";
import Tab from "../Tab";
import { goTo, type GoTo } from "@/lib/sitemap";

/** The Go to row of the Collect page: ARCHIVE is the page you are on (lib/sitemap.ts). */
export let ARCHIVE_NAV: GoTo[] = fromContent(() => goTo("archive"), (x) => (ARCHIVE_NAV = x));

/** The board as drawn (Figma Port 2028 › Collect, 63:150 and the frames after it): one panel. */
const W = 1440;
const H = 800;
/** The shape of each picture's frame, wide / high, as the desktop frame draws it: the phone board keeps them (owner, 2026-12-26). */
export const SHAPES = {
  poster: "537 / 732", small: "1", portrait: "574 / 732", tall: "1298 / 800",
  three: ["205 / 267", "316 / 396", "316 / 231"], bleed: "1440 / 800",
} as const;
/** The tall picture is not quite the frame's width (116:1729). */
const TALL = 1298;
/** A panel's width, design px; null is the window's. */
const widthOf = (kind: Panel["kind"]) => (kind === "bleed" ? null : kind === "tall" ? TALL : W);

/**
 * How far each piece sits from its place as its panel crosses the window,
 * design px at the window's edge (lib/useStrip.ts): the date furthest back,
 * the copy beside the small pictures a little back, the tall pictures nearer
 * than the page, every picture panning inside its frame.
 */
export const DEPTH = {
  desk: { date: -60, row: -6, row2: -14, picture: 18, second: 12, text: -18, pan: 1.5 },
  phone: { row: 2, row2: 4, text: 4, pan: 1.5 },
} as const;

/**
 * A project is a slide (owner, 2026-12-26; Figma Update › Collect, 116:1690):
 * `info`, with the project's own number; `pair`, pictures X.1 and X.2; a
 * picture as tall as the window; `story`, the X.3 pictures and the big
 * paragraph; and a picture that bleeds to the window's edges, which always
 * ends it. X is the project's number, not its place in a list of pictures.
 */
export type Panel = { kind: "info" | "pair" | "tall" | "story" | "bleed"; i: number };
export let PANELS: Panel[] = fromContent(() => collectItems.flatMap((_, i) => (["info", "pair", "tall", "story", "bleed"] as const).map((kind) => ({ kind, i }))), (x) => (PANELS = x));

/** The panels a project starts on: where the corner button goes. */
let STARTS: number[] = fromContent(() => PANELS.flatMap((p, n) => (p.kind === "info" ? [n] : [])), (x) => (STARTS = x));

/**
 * The seven pictures of a slide, in the order they come: X.1, X.2, the tall
 * one, the three of X.3, the one that bleeds. With seven Ảnh theo khung each
 * frame has its own (owner, 2026-12-26: pictures cut to the frames); with
 * fewer, the full pictures keep the last two and X.3 shows the first ones
 * again, beside Ảnh Collect 2. The CMS says the same of each picture
 * (`framesOf`, app/keystatic/lists/lists.ts): change both together.
 */
export function picturesOf(w: CollectItem) {
  const g = w.pictures;
  const n = g.length;
  const [one, two, tall, a, b, c, bleed] = n >= 7
    ? [g[0], g[1], g[2], g[3], g[4], g[5], g[n - 1]]
    : [g[0], g[1 % n], g[Math.max(0, n - 2)], w.portrait, g[1 % n], g[0], g[n - 1]];
  return { one, two, tall, three: [a, b, c], bleed };
}

const M = tokens.motion.collect;

/** Each panel's entrance starts as its left edge passes this share of the window on its way in. */
export let ENTER_AT: number[] = fromContent(() => PANELS.map((p) => (p.kind === "bleed" || p.kind === "tall" ? M.bleedAt : M.enterAt)), (x) => (ENTER_AT = x));

/** "12 . 2025": the month in purple, the rest faint; no month, the year alone. */
export function dateOf(w: CollectItem): { lead: string; rest: string } {
  return w.month ? { lead: w.month, rest: `. ${w.year}` } : { lead: w.year, rest: "" };
}

/**
 * One panel's entrance (owner, 2026-12-24): the content group from its number
 * down, its pictures while the copy is running, the date last, close behind
 * one another. A panel that is only a picture has no words to wait for.
 * `after`: seconds the whole of it waits, for the headline on the way in.
 */
const panelIntro = (p: HTMLElement, when: Promise<unknown>, after = 0) => {
  const E = M.enter;
  return intro(p, {
    when,
    cues: {
      eyebrow: after + E.number,
      body: after + E.copy,
      line: E.line,
      lineSpan: E.lineSpan,
      micro: after + E.label,
      figure: after + (p.querySelector("[data-reveal]") ? E.picture : 0),
      figureFade: E.fade,
      display: after + E.date,
    },
  });
};

/**
 * The house entrance for a page of panels: the headline on arrival, and each
 * panel's type armed behind its masks at once and played the first time the
 * panel comes in (`onEnter`, called by the strip).
 *
 * And the headline's way out (owner, 2026-12-22): every piece of it goes up
 * behind its own mask as the reader starts to scroll, scrubbed over the first
 * `leave` design px of the strip (lib/scrubLeave.ts), and comes back down
 * when the reader scrolls back to the start. The masks are up only while the
 * page is off its start, so at rest the headline is its own markup and its
 * links roll as anywhere.
 */
export function useCollectEntrance(
  section: RefObject<HTMLElement | null>,
  head: RefObject<HTMLElement | null>,
  leave: number,
  strip: RefObject<RefObject<Strip | null> | null>,
  starts = STARTS,
) {
  const next = useRef<CornerNextHandle>(null);
  // From a press until the page is nearly on its new opening: 1 holds the
  // headline away, however near the next project was.
  const hold = useRef({ v: 0 });
  const landing = useRef<{ byKey: boolean } | null>(null);
  const gates = useRef<(() => void)[]>([]);
  // Takes a panel's entrance down, wherever it has got to: its type and pictures stand as they are.
  const ends = useRef<((() => void) | undefined)[]>([]);
  const early = useRef(new Set<number>());
  const along = useRef(0);
  const scrub = useRef<ReturnType<typeof scrubLeave> | null>(null);
  const move = useRef<() => void>(() => {});
  // The headline's entrance, played again on a new opening; `cut` ends one still running.
  const replay = useRef<() => void>(() => {});
  const cut = useRef<() => void>(() => {});
  const due = useRef<gsap.core.Tween | null>(null);

  const crossed = useCrossed();
  useEffect(() => {
    const el = section.current;
    const top = head.current;
    if (!el || !top || el.offsetParent === null) return;
    const still = prefersReducedMotion();
    let cancelled = false;
    const undo: (() => void)[] = [];

    // Archived first: the first picture runs over its place soonest.
    const pieces = (): LeavePiece[] =>
      [...top.querySelectorAll<HTMLElement>("h1, p, .tab > :is(a, button)")]
        .sort((a, b) => Number(b.matches("h1")) - Number(a.matches("h1")))
        .map((e) => ({ el: e, kind: e.dataset.cut === "letters" ? "letters" : "lift" }));
    let ready = false;
    const drop = () => {
      scrub.current?.kill();
      scrub.current = null;
    };
    move.current = () => {
      if (!ready) return;
      const t = Math.max(hold.current.v, along.current < 1.5 ? 0 : along.current / leave);
      if (t <= 0) return drop();
      scrub.current ??= scrubLeave(pieces(), { stagger: tokens.motion.collect.leaveStagger, still });
      scrub.current.set(t);
    };
    let playing: (() => void) | undefined;
    const build = () => {
      if (cancelled) return;
      playing = undefined;
      ready = true;
      move.current();
    };
    const play = () => {
      drop();
      ready = false;
      playing = intro(top, { onDone: build, cues: { micro: M.open.label, tabs: M.open.tabs } });
    };
    replay.current = play;
    cut.current = () => {
      if (!playing) return;
      playing();
      build();
    };
    // A new width: the masks are built again over the new layout.
    let resized = 0;
    const onResize = () => {
      clearTimeout(resized);
      resized = window.setTimeout(() => { drop(); move.current(); }, 200);
    };
    window.addEventListener("resize", onResize);

    // Turned from the other board: the page is open already, its type stands.
    if (still || crossed) {
      el.setAttribute("data-armed", "");
      build();
    } else {
      fontsReady().then(() => {
        if (cancelled) return;
        play();
        [...el.querySelectorAll<HTMLElement>("[data-panel]")].forEach((p, i) => {
          const when = new Promise<void>((go) => {
            gates.current[i] = go;
          });
          if (early.current.has(i)) gates.current[i]();
          // Opening on this panel: the headline first, then what is under it.
          const opens = early.current.has(i) && along.current < 1.5;
          ends.current[i] = panelIntro(p, when, opens ? M.open.panel : 0);
        });
        el.setAttribute("data-armed", "");
      });
    }
    return () => {
      cancelled = true;
      clearTimeout(resized);
      window.removeEventListener("resize", onResize);
      move.current = replay.current = cut.current = () => {};
      due.current?.kill();
      drop();
      playing?.();
      undo.forEach((u) => u());
      ends.current.forEach((u) => u?.());
      ends.current = [];
      gates.current = [];
    };
  }, [section, head, leave, crossed]);

  const onEnter = useCallback((i: number) => {
    early.current.add(i);
    gates.current[i]?.();
  }, []);
  const onMove = useCallback((at: StripPlace) => {
    along.current = Math.abs(at.past);
    move.current();
    // Half a window past the opening, and the opening slide itself mostly out
    // of the window (on the phone it is wider than the window).
    const half = tokens.motion.collect.nextAfter * at.window;
    // Pressed, it has done its work and leaves while the page glides.
    next.current?.show(!(landing.current && isGuided()) && along.current > Math.max(half, leave, at.past > 0 ? at.first - half : 0));
    if (at.landed && landing.current) {
      // The button is gone: a reader on the keyboard goes on from the Go to row.
      if (landing.current.byKey) requestAnimationFrame(() => head.current?.querySelector<HTMLElement>(".tab a")?.focus({ preventScroll: true }));
      landing.current = null;
    }
  }, [head, leave]);

  const onPress = useCallback((byKey: boolean) => {
    const s = strip.current?.current;
    const el = section.current;
    if (!s || !el || (landing.current && isGuided())) return;
    const still = prefersReducedMotion();
    cut.current();
    hold.current.v = 1;
    const { passed, seconds } = s.open(starts);
    // What the glide sweeps by goes too fast for an entrance: it stands there
    // whole, or the window would pass by empty.
    for (const n of passed) {
      if (early.current.has(n)) continue;
      early.current.add(n);
      ends.current[n]?.();
      ends.current[n] = undefined;
    }
    landing.current = { byKey };
    // The headline comes in as it does when the page opens, by the clock and
    // at its own pace, once the glide is slowing down (owner, 2026-12-23: run
    // by the glide it came down in a rush). A reader who has taken the page
    // elsewhere in the meantime gets it where the scroll has it.
    move.current();
    due.current?.kill();
    due.current = gsap.delayedCall(seconds * tokens.motion.collect.nextHeadAt, () => {
      hold.current.v = 0;
      if (still || along.current > window.innerWidth / 2) move.current();
      else replay.current();
    });
  }, [section, strip, starts]);

  return { onEnter, onMove, onPress, next };
}

/**
 * A picture in a frame. It is not a link and the cursor keeps its shape over
 * it (owner, 2026-12-23): the Archive is for looking.
 * `sizes`: how wide the picture is drawn, for the browser to pick its copy by
 * (a frame shows it by cover, so that is more than the frame). Off the window
 * they load as the strip nears them (lib/useStrip.ts). `first`: the picture the
 * page opens on, asked for with the page and before the rest.
 */
export function Pic({ i, src, field, pan, px, sizes, first = false, className = "", style }: {
  i: number; src: string; field: string; pan: number; px?: number; sizes: string; first?: boolean; className?: string; style?: React.CSSProperties;
}) {
  return (
    <div
      className={`colPic ${className}`}
      data-fig
      data-px={px}
      data-pan={pan}
      style={style}
    >
      <Picture src={src} sizes={sizes} alt="" loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : undefined} data-field={field} data-item={i} />
    </div>
  );
}

/** One entry per line. */
export const Lines = ({ of }: { of: string[] }) => (
  <>{of.map((c, k) => <span key={k}>{k > 0 && <br />}{c}</span>)}</>
);

/** A picture that bleeds: the window's width and the pan, more in a tall window. */
export const BLEED_SIZES = "max(116vw, 100vh)";
/** Drawn `n` of the 1440 board's px wide. */
const wide = (n: number) => `${((n / W) * 100).toFixed(1)}vw`;

const HEADING = { color: "var(--color-heading)" } as const;

function DeskPanel({ kind, i }: Panel) {
  const w = collectItems[i];
  const pics = picturesOf(w);
  const D = DEPTH.desk;
  if (kind === "bleed" || kind === "tall") return <Pic i={i} src={pics[kind]} field="collectList.items.pictures.image" pan={D.pan} sizes={BLEED_SIZES} className="colBleedPic" />;

  if (kind === "info") {
    const date = dateOf(w);
    // SCOPE stands 63 under CATEGORY whatever is written there, and gives way only to a fourth category
    const scopeTop = 63 + Math.max(0, w.categories.length - 3) * 12;
    return (
      <>
        <p className="t h40" data-reveal="eyebrow" style={{ left: r(64), top: r(279), ...HEADING }}>({numberOf(i)})</p>
        <div className="pdInfo" style={{ left: r(287), top: r(279), width: r(316), gap: r(39) }}>
          <div className="pdInfoText" style={{ gap: r(32) }}>
            <h2 className="pdTrim h40 wrapText" data-reveal="body" data-field="collectList.items.title" data-item={i}>{w.title}</h2>
            {w.intro && <p className="pdTrim b16 wrapText" data-reveal="body" data-field="collectList.items.intro" data-item={i}>{w.intro}</p>}
          </div>
          <div className="pdMeta" style={{ height: r(scopeTop + 8 + Math.max(0, w.scope.length - 1) * 12) }}>
            <p className="t up12" data-reveal="micro" style={{ left: 0, top: 0 }} data-field="site.captions.category">{words.site.captions.category}</p>
            <p className="t up12" data-reveal="body" data-field="collectList.items.categories" data-item={i} style={{ left: r(111), top: 0 }}><Lines of={w.categories} /></p>
            <p className="t up12" data-reveal="micro" style={{ left: 0, top: r(scopeTop) }} data-field="site.captions.scope">{words.site.captions.scope}</p>
            <p className="t up12" data-reveal="micro" data-field="collectList.items.scope" data-item={i} style={{ left: r(111), top: r(scopeTop) }}><Lines of={w.scope} /></p>
          </div>
        </div>
        <Pic i={i} src={w.poster} first={i === 0} field="collectList.items.poster" px={D.picture} pan={D.pan} sizes={wide(1170)} style={{ left: r(839), top: r(34), width: r(537), height: r(732) }} />
        <div className="colDate" data-px={D.date} data-field="collectList.items.month collectList.items.year" data-item={i} style={{ left: r(64), bottom: r(34), gap: r(13) }}>
          <p className="pdTrim d160" data-reveal="display">{date.lead}</p>
          {date.rest && <p className="pdTrim d160" data-reveal="display" style={{ color: "var(--color-faint)" }}>{date.rest}</p>}
        </div>
      </>
    );
  }

  if (kind === "pair") {
    const row = (n: number, top: number, src: string, note: string, px: number) => (
      <div className="colRow" data-px={px} style={{ top: r(top), height: r(205) }}>
        <p className="t h40" data-reveal="eyebrow" style={{ left: r(175), top: 0, ...HEADING }}>({partOf(i, n)})</p>
        <Pic i={i} src={src} field="collectList.items.pictures.image" pan={D.pan} sizes={wide(365)} style={{ left: r(285), top: 0, width: r(205), height: r(205) }} />
        {note && <p className="t b16 wrapText" data-reveal="body" data-field="collectList.items.note" data-item={i} style={{ left: r(507), top: r(1), width: r(205), ...HEADING }}>{note}</p>}
        <p className="t up12" data-reveal="body" data-field="collectList.items.categories" data-item={i} style={{ left: r(507), bottom: 0 }}><Lines of={w.categories} /></p>
      </div>
    );
    return (
      <>
        {row(1, 33, pics.one, w.note, D.row)}
        {row(2, 325, pics.two, "", D.row2)}
        <Pic i={i} src={w.portrait} field="collectList.items.portrait" px={D.second} pan={D.pan} sizes={wide(1300)} style={{ left: r(839), top: r(34), width: r(574), height: r(732) }} />
      </>
    );
  }

  return (
    <>
      <p className="t h40" data-reveal="eyebrow" style={{ left: r(64), top: r(44), ...HEADING }}>({partOf(i, 3)})</p>
      <Pic i={i} src={pics.three[0]} field="collectList.items.pictures.image collectList.items.portrait" pan={D.pan} sizes={wide(475)} style={{ left: r(175), top: r(44), width: r(205), height: r(267) }} />
      <p className="t up12" data-reveal="body" data-field="collectList.items.categories" data-item={i} style={{ left: r(175), bottom: r(800 - 440) }}><Lines of={w.categories} /></p>
      <Pic i={i} src={pics.three[1]} field="collectList.items.pictures.image" pan={D.pan} sizes={wide(704)} style={{ left: r(396), top: r(44), width: r(316), height: r(396) }} />
      {w.live && (
        <a className="colLive" data-block="live" href={w.live} target="_blank" rel="noreferrer" data-click={`LIVE · ${w.title}`} data-field="collectList.items.live" data-item={i} style={{ left: r(839), bottom: r(800 - 440) }}>
          <span className="pdTrim b16" data-reveal="micro" style={{ display: "block", ...HEADING }} data-field="collect.live.cap">{words.collect.live.cap}</span>
          <span className="pdTrim up12" data-reveal="micro" style={{ display: "block", marginTop: r(8) }} data-field="collect.live.label">{words.collect.live.label}</span>
        </a>
      )}
      <Pic i={i} src={pics.three[2]} field="collectList.items.pictures.image" px={D.picture} pan={D.pan} sizes={wide(411)} style={{ left: r(1060), top: r(209), width: r(316), height: r(231) }} />
      {w.story && (
        <p className="t h40 wrapText" data-px={D.text} data-reveal="body" data-field="collectList.items.story" data-item={i} style={{ left: r(617), bottom: r(800 - 741), width: r(759), textIndent: r(218), color: "var(--color-black)" }}>{w.story}</p>
      )}
    </>
  );
}

/**
 * The Collect page on the desktop board (10 · Collect).
 *
 * Every item of the CMS's Danh sách Collect is a slide of five panels, closed by a
 * picture that bleeds; the ordinary scroll runs them sideways and
 * the last is followed by the first, without end (lib/useStrip.ts). The
 * headline and the Go to row are the page's opening only: they stand over
 * the first panel, leave as the scroll starts and are not there on the next
 * time round (Figma 72:1240).
 *
 * A window too short for 800 scales the board down (`--k`), and the strip
 * then fills the wider design width it leaves; a bleeding picture always
 * fills the window.
 */
export default function Collect() {
  const section = useRef<HTMLElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const run = useRef<RefObject<Strip | null> | null>(null);
  const { onEnter, onMove, onPress, next } = useCollectEntrance(section, head, tokens.motion.collect.leave, run);

  run.current = useStrip(
    { section, board, strip },
    {
      slides: PANELS.map((p) => p.i),
      widths: PANELS.map((p) => widthOf(p.kind)),
      height: H,
      enterAt: ENTER_AT,
      fit: (u) => Math.max(tokens.motion.hold.smallest, Math.min(1, window.innerHeight / (H * u))),
      onEnter,
      onMove,
    },
  );

  const vars = { "--loops": LOOPS, "--n": PANELS.reduce((a, p) => a + (widthOf(p.kind) ?? 0), 0) / W, "--bleeds": collectItems.length, "--small": tokens.motion.hold.smallest } as React.CSSProperties;
  return (
    <section ref={section} id="collect" data-section="collect" className="col" style={vars}>
      <div className="colStick">
        <div ref={board} className="colBoard" style={{ height: r(H) }}>
          <div ref={head} className="colHead">
            <p className="t d60 d60i" data-reveal="display" data-block="headline" style={{ left: r(64), top: r(41), color: "var(--color-purple)" }} data-field="collect.headline.small1">{words.collect.headline.small1}</p>
            <h1 className="t d140" data-reveal="display" data-cut="letters" data-block="headline" style={{ left: r(287), top: r(41) }} data-field="collect.headline.big1">{words.collect.headline.big1}</h1>
            <p className="t up12" data-reveal="micro" data-block="headline" style={{ left: r(64), top: r(167) }} data-field="site.name.nick">{words.site.name.nick}</p>
            <p className="t up12" data-reveal="micro" data-block="headline" style={{ left: r(154), top: r(167) }}>/</p>
            <p className="t up12" data-reveal="micro" data-block="headline" style={{ left: r(175), top: r(167) }} data-field="site.name.first site.name.last">{words.site.name.first}<br />{words.site.name.last}</p>
            <p className="t cap12" data-reveal="micro" data-block="nav" style={{ left: r(285), top: r(170.5) }} data-field="site.nav.goTo">{words.site.nav.goTo}</p>
            <SoundButton style={{ left: r(285), top: r(193) }} />
            <nav className="navRow pdNav" data-block="nav" style={{ left: r(396), top: r(163), gap: r(64) }}>
              {ARCHIVE_NAV.map((n) => <Tab key={n.label} label={n.label} href={n.href} state={n.state} field={n.field} />)}
            </nav>
          </div>

          <div ref={strip} className="colStrip" data-block="panels">
            {PANELS.map((p, n) => (
              <article key={n} className={`colPanel${p.kind === "bleed" || p.kind === "tall" ? " colBleed" : ""}`} data-panel={n} style={{ left: `calc(${n} * 90rem)`, width: p.kind === "bleed" ? undefined : r(widthOf(p.kind)!) }}>
                <div className="colLayout"><DeskPanel {...p} /></div>
              </article>
            ))}
          </div>
        </div>
        <CornerNext handle={next} size={tokens.motion.collect.nextSize} spread={tokens.motion.collect.nextSpread} cross={28} x={70} y={63} onPress={onPress} />
      </div>
    </section>
  );
}
