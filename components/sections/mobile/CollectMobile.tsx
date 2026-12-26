"use client";

import { useRef, type RefObject } from "react";
import { numberOf, words, works } from "@/lib/content";
import { LOOPS, useStrip, type Strip } from "@/lib/useStrip";
import { tokens } from "@/lib/tokens";
import { r } from "@/lib/px";
import { CornerNext } from "../../CornerNext";
import Tab from "../../Tab";
import { ARCHIVE_NAV, BLEED_SIZES, DEPTH, ENTER_AT, Lines, PANELS, Pic, dateOf, picturesOf, useCollectEntrance, useOpening, type Panel } from "../Collect";

/**
 * The panels on the phone board, design px wide. There is no phone frame:
 * these are the desktop's panels told in the window's height, wider than the
 * window, so the strip runs through each. A bleeding picture is the window.
 */
const WIDE = { info: 680, pair: 760, story: 780 } as const;
/** Where the first panel's copy hangs from, under the headline and the Go to row. */
const TOP = 250;
/** The lowest window a panel's copy fits in, design px; a lower one draws it smaller. */
const SHORTEST = 600;
/** Drawn `n` of the 390 board's px wide; the board stops growing at 520. */
const wide = (n: number) => `min(${((n / 390) * 100).toFixed(0)}vw, ${Math.round((n * 4) / 3)}px)`;
const HEADING = { color: "var(--color-heading)" } as const;

function PhonePanel({ kind, i }: Panel) {
  const w = works[i];
  const pics = picturesOf(w);
  const D = DEPTH.phone;
  if (kind === "bleed") return <Pic i={i} src={pics.bleed} field="works.items.gallery.image" pan={D.pan} sizes={BLEED_SIZES} className="colBleedPic" />;

  if (kind === "info") {
    const date = dateOf(w);
    return (
      <>
        <p className="t mh26" data-reveal="eyebrow" style={{ left: r(20), top: r(TOP), ...HEADING }}>({numberOf(i)})</p>
        <div className="pdInfo" style={{ left: r(90), top: r(TOP), width: r(220), gap: r(28) }}>
          <div className="pdInfoText" style={{ gap: r(20) }}>
            <h2 className="pdTrim mh26 wrapText" data-reveal="body" data-field="works.items.title" data-item={i}>{w.title}</h2>
            {w.intro && <p className="pdTrim mbody14 wrapText" data-reveal="body" data-field="works.items.intro" data-item={i}>{w.intro}</p>}
          </div>
          <div className="pdmMeta" style={{ gridTemplateColumns: `${r(80)} 1fr`, rowGap: r(20) }}>
            <p className="pdTrim mcap11 pdUp" data-reveal="micro" data-field="site.captions.category">{words.site.captions.category}</p>
            <p className="pdTrim mcap11 pdUp" data-reveal="body" data-field="works.items.categories" data-item={i} style={{ lineHeight: 1 }}><Lines of={w.categories} /></p>
            <p className="pdTrim mcap11 pdUp" data-reveal="micro" data-field="site.captions.scope">{words.site.captions.scope}</p>
            <p className="pdTrim mcap11 pdUp" data-reveal="micro" data-field="works.items.scope" data-item={i}>{w.scope}</p>
          </div>
        </div>
        <Pic i={i} src={w.poster} first={i === 0} field="works.items.poster works.items.image" px={D.picture} pan={D.pan} sizes={wide(1000)} style={{ left: r(340), top: r(28), bottom: r(28), width: r(WIDE[PANELS.find((p) => p.i === i)!.kind as "info" | "story"] - 360) }} />
        <div className="colDate" data-px={D.date} data-field="works.items.month works.items.year" data-item={i} style={{ left: r(20), bottom: r(28), gap: r(8) }}>
          <p className="pdTrim m90" data-reveal="display">{date.lead}</p>
          {date.rest && <p className="pdTrim m90" data-reveal="display" style={{ color: "var(--color-faint)" }}>{date.rest}</p>}
        </div>
      </>
    );
  }

  if (kind === "pair") {
    const row = (n: number, top: number, src: string, note: string, px: number) => (
      <div className="colRow" data-px={px} style={{ top: r(top), height: r(160) }}>
        <p className="t mh26" data-reveal="eyebrow" style={{ left: r(24), top: 0, ...HEADING }}>({numberOf(n)})</p>
        <Pic i={i} src={src} field="works.items.gallery.image" pan={D.pan} sizes={wide(285)} style={{ left: r(84), top: 0, width: r(160), height: r(160) }} />
        {note && <p className="t mbody14 wrapText" data-reveal="body" data-field="works.items.note" data-item={i} style={{ left: r(258), top: 0, width: r(140), ...HEADING }}>{note}</p>}
        <p className="t mcap11 pdUp" data-reveal="body" data-field="works.items.categories" data-item={i} style={{ left: r(258), bottom: 0, lineHeight: 1 }}><Lines of={w.categories} /></p>
      </div>
    );
    return (
      <>
        {row(0, 28, pics.one, w.note, D.row)}
        {row(1, 248, pics.two, "", D.row2)}
        <Pic i={i} src={w.portrait} field="works.items.portrait works.items.gallery.image" px={D.second} pan={D.pan} sizes={wide(1000)} style={{ left: r(420), top: r(28), bottom: r(28), width: r(320) }} />
      </>
    );
  }

  return (
    <>
      <h2 className="sr-only">{w.title}</h2>
      <p className="t mh26" data-reveal="eyebrow" style={{ left: r(24), top: r(28), ...HEADING }}>({numberOf(i)})</p>
      <Pic i={i} src={w.portrait} field="works.items.portrait works.items.gallery.image" pan={D.pan} sizes={wide(347)} style={{ left: r(84), top: r(28), width: r(150), height: r(195) }} />
      <p className="t mcap11 pdUp" data-reveal="body" data-field="works.items.categories" data-item={i} style={{ left: r(84), top: r(276), lineHeight: 1 }}><Lines of={w.categories} /></p>
      <Pic i={i} src={pics.one} field="works.items.gallery.image" pan={D.pan} sizes={wide(498)} style={{ left: r(246), top: r(28), width: r(224), height: r(280) }} />
      {w.live && (
        <a className="colLive" data-block="live" href={w.live} target="_blank" rel="noreferrer" data-click={`LIVE · ${w.title}`} data-field="works.items.live" data-item={i} style={{ left: r(530), top: r(28) }}>
          <span className="pdTrim mbody16" data-reveal="micro" style={{ display: "block", ...HEADING }} data-field="collect.live.cap">{words.collect.live.cap}</span>
          <span className="pdTrim mcap11 pdUp" data-reveal="micro" style={{ display: "block", marginTop: r(8) }} data-field="collect.live.label">{words.collect.live.label}</span>
        </a>
      )}
      <Pic i={i} src={pics.two} field="works.items.gallery.image" px={D.picture} pan={D.pan} sizes={wide(292)} style={{ left: r(530), top: r(144), width: r(224), height: r(164) }} />
      {w.intro && (
        <p className="t mh26 wrapText" data-px={D.text} data-reveal="body" data-field="works.items.intro" data-item={i} style={{ left: r(246), top: r(352), width: r(500), textIndent: r(110) }}>{w.intro}</p>
      )}
    </>
  );
}

/** The Collect page on the phone board (10 · Collect). */
export default function CollectMobile() {
  const section = useRef<HTMLElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const run = useRef<RefObject<Strip | null> | null>(null);
  const opening = useOpening();
  const { onEnter, onMove, onPress, next } = useCollectEntrance(section, head, tokens.motion.collect.phoneLeave, run, opening);

  const widths = PANELS.map((p) => (p.kind === "bleed" ? null : WIDE[p.kind]));
  run.current = useStrip({ section, board, strip }, { widths, height: null, enterAt: ENTER_AT, fit: (u) => Math.min(1, window.innerHeight / (SHORTEST * u)), onEnter, onMove, version: opening.told.join() });

  const vars = { "--loops": LOOPS, "--wide": r(widths.reduce<number>((a, b) => a + (b ?? 0), 0)), "--bleeds": works.length } as React.CSSProperties;
  return (
    <section ref={section} id="m-collect" data-section="m-collect" className="col colm" style={vars}>
      <div className="colStick">
        <div ref={board} className="colBoard">
          <div ref={head} className="colHead">
            <p className="mt mi37" data-reveal="display" data-block="headline" style={{ left: r(20), top: r(24), color: "var(--color-purple)" }} data-field="collect.headline.small1">{words.collect.headline.small1}</p>
            <h1 className="mt m78" data-reveal="display" data-cut="letters" data-block="headline" style={{ left: r(20), top: r(76) }} data-field="collect.headline.big1">{words.collect.headline.big1}</h1>
            <p className="t mcap11 pdUp" data-reveal="micro" data-block="headline" style={{ left: r(20), top: r(158) }} data-field="site.name.nick">{words.site.name.nick}</p>
            <p className="t mcap11" data-reveal="micro" data-block="headline" style={{ left: r(72), top: r(158) }}>/</p>
            <p className="t mcap11 pdUp" data-reveal="micro" data-block="headline" style={{ left: r(90), top: r(158) }} data-field="site.name.first site.name.last">{words.site.name.first}<br />{words.site.name.last}</p>
            <p className="t mcap11" data-reveal="micro" data-block="nav" style={{ left: r(20), top: r(203) }} data-field="site.nav.goTo">{words.site.nav.goTo}</p>
            <nav className="navRow pdmNav mnav" data-block="nav" style={{ position: "absolute", left: r(90), top: r(196), gap: r(24) }}>
              {ARCHIVE_NAV.map((n) => <Tab key={n.label} label={n.label.toUpperCase()} href={n.href} state={n.state} field={n.field} />)}
            </nav>
          </div>

          <div ref={strip} className="colStrip" data-block="panels">
            {PANELS.map((p, n) => (
              <article key={n} className={`colPanel${p.kind === "bleed" ? " colBleed" : ""}`} data-panel={n} style={{ left: `calc(${n} * 47.5rem)`, width: p.kind === "bleed" ? undefined : r(WIDE[p.kind]) }}>
                <div key={opening.kindOf(n)} className="colLayout"><PhonePanel kind={opening.kindOf(n)} i={p.i} /></div>
              </article>
            ))}
          </div>
        </div>
        <CornerNext handle={next} size={tokens.motion.collect.phoneNextSize} spread={tokens.motion.collect.phoneNextSpread} cross={21} x={48} y={48} onPress={onPress} />
      </div>
    </section>
  );
}
