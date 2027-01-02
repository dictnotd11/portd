"use client";

import SoundButton from "@/components/SoundButton";
import { fromContent } from "@/lib/contentNow";
import { useRef, type RefObject } from "react";
import { collectItems, numberOf, partOf, words } from "@/lib/content";
import { useColumn } from "@/lib/useColumn";
import type { Strip } from "@/lib/useStrip";
import { tokens } from "@/lib/tokens";
import { r } from "@/lib/px";
import { CornerNext } from "../../CornerNext";
import Tab from "../../Tab";
import { ARCHIVE_NAV, DEPTH, Lines, Pic, SHAPES, dateOf, picturesOf, useCollectEntrance } from "../Collect";

/**
 * The panels on the phone board, a phone or a tablet standing up, read from
 * top to bottom (owner, 2026-12-26; Figma Update › Collect › Mobile): the
 * desktop's five panels of a project, their pieces one under the other on the
 * board's own margins (20 at the sides, copy from 90), Ảnh Collect and both full
 * pictures from edge to edge. Every picture keeps the shape its frame has on the
 * desktop, and the date closes the copy (owner, 2026-12-26). Each piece is a panel of its own, so it comes in as
 * it is scrolled to.
 */
type Piece = "copy" | "poster" | "one" | "two" | "portrait" | "tall" | "three" | "wide" | "story" | "bleed";
const ALL: Piece[] = ["copy", "poster", "one", "two", "portrait", "tall", "three", "wide", "story", "bleed"];
let PIECES: { kind: Piece; i: number }[] = fromContent(() => collectItems.flatMap((w, i) => ALL.filter((k) => k !== "story" || w.story).map((kind) => ({ kind, i }))), (x) => (PIECES = x));
let SLIDES: number[] = fromContent(() => PIECES.map((p) => p.i), (x) => (SLIDES = x));
let STARTS: number[] = fromContent(() => PIECES.flatMap((p, n) => (p.kind === "copy" ? [n] : [])), (x) => (STARTS = x));
const FULL = (kind: Piece) => kind === "tall" || kind === "bleed";
const { enterAt, bleedAt } = tokens.motion.collect;
let ENTER_AT: number[] = fromContent(() => PIECES.map((p) => (FULL(p.kind) ? bleedAt : enterAt)), (x) => (ENTER_AT = x));

const HEADING = { color: "var(--color-heading)" } as const;
const D = DEPTH.phone;

/** A picture cut to a shape, `ratio` wide by tall; `sizes` is the picture's own width under the crop. */
const Cut = ({ ratio, ...o }: { ratio: string } & Omit<React.ComponentProps<typeof Pic>, "pan">) => <Pic pan={D.pan} {...o} style={{ aspectRatio: ratio, ...o.style }} />;

function PiecePanel({ kind, i }: { kind: Piece; i: number }) {
  const w = collectItems[i];
  const pics = picturesOf(w);
  const number = (n: string) => <p className="pdTrim mh26" data-reveal="eyebrow" style={HEADING}>({n})</p>;
  const categories = <p className="pdTrim mcap11 pdUp" data-reveal="body" data-field="collectList.items.categories" data-item={i}><Lines of={w.categories} /></p>;

  switch (kind) {
    case "tall":
    case "bleed":
      return <Cut ratio={SHAPES[kind]} i={i} src={pics[kind]} field="collectList.items.pictures.image" sizes="116vw" />;
    case "copy": {
      const date = dateOf(w);
      return (
        <>
        <div className="colcRow colcTop">
          {number(numberOf(i))}
          <div className="colcCopy">
            <h2 className="pdTrim mh26 wrapText" data-reveal="body" data-field="collectList.items.title" data-item={i} style={HEADING}>{w.title}</h2>
            {w.intro && <p className="pdTrim mbody14 wrapText" data-reveal="body" data-field="collectList.items.intro" data-item={i} style={HEADING}>{w.intro}</p>}
            <div className="pdmMeta" style={{ gridTemplateColumns: `${r(80)} 1fr`, rowGap: r(20), marginTop: r(8) }}>
              <p className="pdTrim mcap11 pdUp" data-reveal="micro" data-field="site.captions.category">{words.site.captions.category}</p>
              {categories}
              <p className="pdTrim mcap11 pdUp" data-reveal="micro" data-field="site.captions.scope">{words.site.captions.scope}</p>
              <p className="pdTrim mcap11 pdUp wrapText" data-reveal="micro" data-field="collectList.items.scope" data-item={i}><Lines of={w.scope} /></p>
            </div>
          </div>
        </div>
        <div className="colcDate" data-field="collectList.items.month collectList.items.year" data-item={i}>
          <p className="pdTrim m90" data-reveal="display">{date.lead}</p>
          {date.rest && <p className="pdTrim m90" data-reveal="display" style={{ color: "var(--color-faint)" }}>{date.rest}</p>}
        </div>
        </>
      );
    }
    case "poster":
      return <Cut ratio={SHAPES.poster} i={i} src={w.poster} first={i === 0} field="collectList.items.poster" sizes="230vw" />;
    case "one":
    case "two": {
      const first = kind === "one";
      return (
        <div className="colcRow" data-px={first ? D.row : D.row2}>
          {number(partOf(i, first ? 1 : 2))}
          <div className="colcSmall">
            <Cut ratio={SHAPES.small} i={i} src={first ? pics.one : pics.two} field="collectList.items.pictures.image" sizes="85vw" />
            <div className="colcNote">
              {first && w.note ? <p className="pdTrim mbody14 wrapText" data-reveal="body" data-field="collectList.items.note" data-item={i} style={HEADING}>{w.note}</p> : <span />}
              {categories}
            </div>
          </div>
        </div>
      );
    }
    case "portrait":
      return <Cut ratio={SHAPES.portrait} i={i} src={w.portrait} field="collectList.items.portrait" sizes="210vw" />;
    case "three":
      return (
        <div className="colcRow">
          {number(partOf(i, 3))}
          <div className="colcPair">
            <div className="colcCopy">
              <Cut ratio={SHAPES.three[0]} i={i} src={pics.three[0]} field="collectList.items.pictures.image collectList.items.portrait" sizes="65vw" />
              {categories}
            </div>
            <Cut ratio={SHAPES.three[1]} i={i} src={pics.three[1]} field="collectList.items.pictures.image" sizes="100vw" />
          </div>
        </div>
      );
    case "story":
      return <p className="mh26 wrapText colcStory" data-px={D.text} data-reveal="body" data-field="collectList.items.story" data-item={i}>{w.story}</p>;
    case "wide":
      return (
        <div className="colcIn colcCopy">
          {w.live && (
            <a className="colcLive" data-block="live" href={w.live} target="_blank" rel="noreferrer" data-click={`LIVE · ${w.title}`} data-field="collectList.items.live" data-item={i}>
              <span className="pdTrim mbody16" data-reveal="micro" style={{ display: "block", ...HEADING }} data-field="collect.live.cap">{words.collect.live.cap}</span>
              <span className="pdTrim mcap11 pdUp" data-reveal="micro" style={{ display: "block", marginTop: r(8) }} data-field="collect.live.label">{words.collect.live.label}</span>
            </a>
          )}
          <Cut ratio={SHAPES.three[2]} i={i} src={pics.three[2]} field="collectList.items.pictures.image" sizes="100vw" />
        </div>
      );
  }
}

/** The Collect page on the phone board (10 · Collect), read down (lib/useColumn.ts). */
export default function CollectMobile() {
  const section = useRef<HTMLElement>(null);
  const column = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const run = useRef<RefObject<Strip | null> | null>(null);
  const { onEnter, onMove, onPress, next } = useCollectEntrance(section, head, tokens.motion.collect.phoneLeave, run, STARTS);
  run.current = useColumn({ section, column, head }, { slides: SLIDES, enterAt: ENTER_AT, onEnter, onMove });

  return (
    <section ref={section} id="m-collect" data-section="m-collect" className="colc">
      <div className="colcStick">
        <CornerNext handle={next} size={tokens.motion.collect.phoneNextSize} spread={tokens.motion.collect.phoneNextSpread} cross={21} x={48} y={48} onPress={onPress} />
      </div>
      <div ref={head} className="colHead">
        <p className="mt mi37" data-reveal="display" data-block="headline" style={{ left: r(20), top: r(24), color: "var(--color-purple)" }} data-field="collect.headline.small1">{words.collect.headline.small1}</p>
        <h1 className="mt m78" data-reveal="display" data-cut="letters" data-block="headline" style={{ left: r(20), top: r(76) }} data-field="collect.headline.big1">{words.collect.headline.big1}</h1>
        <p className="t mcap11 pdUp" data-reveal="micro" data-block="headline" style={{ left: r(20), top: r(158) }} data-field="site.name.nick">{words.site.name.nick}</p>
        <p className="t mcap11" data-reveal="micro" data-block="headline" style={{ left: r(72), top: r(158) }}>/</p>
        <p className="t mcap11 pdUp" data-reveal="micro" data-block="headline" style={{ left: r(90), top: r(158) }} data-field="site.name.first site.name.last">{words.site.name.first}<br />{words.site.name.last}</p>
        <p className="t mcap11" data-reveal="micro" data-block="nav" style={{ left: r(20), top: r(203) }} data-field="site.nav.goTo">{words.site.nav.goTo}</p>
        <SoundButton style={{ left: r(20), top: r(221) }} />
        <nav className="navRow pdmNav mnav" data-block="nav" style={{ position: "absolute", left: r(90), top: r(196), gap: r(24) }}>
          {ARCHIVE_NAV.map((n) => <Tab key={n.label} label={n.label.toUpperCase()} href={n.href} state={n.state} field={n.field} />)}
        </nav>
      </div>
      <div ref={column} className="colcColumn" data-block="panels">
        {PIECES.map((p, n) => (
          <article key={n} className={`colcPanel colcPanel--${p.kind}${FULL(p.kind) ? " colcPanel--full" : ""}`} data-panel={n}><PiecePanel {...p} /></article>
        ))}
      </div>
    </section>
  );
}
