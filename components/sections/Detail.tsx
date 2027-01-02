"use client";

import { fromContent } from "@/lib/contentNow";
import { useEffect, useLayoutEffect, useRef } from "react";
import { Picture } from "@/components/Picture";
import { numberOf, words, works } from "@/lib/content";
import { goTo, type GoTo } from "@/lib/sitemap";
import { prefersReducedMotion } from "@/lib/motion";
import { useCrossed } from "@/lib/useCrossed";
import { intro } from "@/lib/reveal";
import { headAway } from "@/lib/headAway";
import { pagerHover } from "@/lib/pagerHover";
import { fontsReady } from "@/lib/fonts";
import { tokens } from "@/lib/tokens";
import { r } from "@/lib/px";
import RedButton from "../RedButton";
import Tab from "../Tab";

/** The board as drawn (Figma Port 2028 › Project Detail, 39:69). */
const W = 1440;
const H = 800;
/** Where the pictures' column sits before the page is scrolled. */
export const STRIP = { left: 287, top: 279, width: 646, gap: 80, bottom: 48 } as const;
/** PREV. and NEXT stand this far above the window's bottom, whatever its height (the frame's 763 of 800). */
const PAGER_BOTTOM = 37;
/** CATEGORY's lines are 9.6 px apart (12 px at 80%, as every upper caption); SCOPE keeps the frame's distance under its last line (63 px under the first of three). */
const LINE = 9.6;

/**
 * The Go to row of a project's page. A project's page is a detail page under
 * WORKS (lib/sitemap.ts), so WORKS is the grey one and still opens the list;
 * HOME and ARCHIVE are pink (owner, 2026-12-22; Figma 39:69 had HOME grey).
 */
export let DETAIL_NAV: GoTo[] = fromContent(() => goTo("detail"), (x) => (DETAIL_NAV = x));

/** The project before and after `i`, the list read round in a ring. */
export const neighbours = (i: number) => {
  const n = works.length;
  return { prev: (i - 1 + n) % n, next: (i + 1) % n };
};

/**
 * A project's page on the desktop board (09 · Detail).
 *
 * One section. Everything on the board stands still in a layer held to the
 * window; only the 16:9 pictures move, with the page's own scroll, in a
 * column over that layer: scrolled, they pass over it and leave by the
 * window's top edge. As the scroll starts, Works Details leaves and the row
 * under it moves up into its place (Figma 72:1293, lib/headAway.ts).
 *
 * A window too short for the 800 px board scales the board and the column
 * down together (`--k`), the way the Works page fits a short window.
 */
export default function Detail({ index }: { index: number }) {
  const section = useRef<HTMLElement>(null);
  const w = works[index];
  const { prev, next } = neighbours(index);
  const scopeTop = 63 + (Math.max(1, w.categories.length) - 3) * LINE;

  // The board's scale: the whole of its 800 px in the window, never bigger than drawn.
  useLayoutEffect(() => {
    const el = section.current;
    if (!el) return;
    const fit = () => {
      const unit = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;
      const k = Math.max(tokens.motion.hold.smallest, Math.min(1, window.innerHeight / (H * unit)));
      el.style.setProperty("--k", k.toFixed(4));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(document.documentElement);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  // The house entrance: display words rise in their masks, copy line by line.
  // Once it is over (its own masks are down) the headline may make room for
  // the row under it as the page is scrolled (lib/headAway.ts).
  const crossed = useCrossed();
  useEffect(() => {
    const el = section.current;
    if (!el || el.offsetParent === null) return;
    const still = prefersReducedMotion();
    // Come from another project: the count is standing over the pink already
    // (lib/coverCount.ts) and stays put, so it has no entrance of its own.
    if (document.documentElement.classList.contains("arrivingCount")) {
      el.querySelectorAll("[data-count] [data-reveal]").forEach((n) => n.removeAttribute("data-reveal"));
      el.querySelectorAll("[data-count] [data-fig]").forEach((n) => n.setAttribute("data-still", ""));
    }
    let cleanup: (() => void) | undefined;
    let away: (() => void) | undefined;
    let cancelled = false;
    const follow = () => {
      const all = (sel: string) => [...el.querySelectorAll<HTMLElement>(sel)];
      if (!cancelled) away = headAway(all("[data-head]"), all(".pdRise, .pdNav .tab"), still);
    };
    // Turned from the other board: the page is open already, its type stands.
    if (still || crossed) follow();
    else fontsReady().then(() => {
      if (!cancelled) cleanup = intro(el, { onDone: follow });
    });
    return () => {
      cancelled = true;
      away?.();
      cleanup?.();
    };
  }, [crossed]);

  // Over PREV. / NEXT's thumbnail: a still pink circle and the project's name
  // beside it (lib/pagerHover.ts).
  useEffect(() => {
    const el = section.current;
    if (!el || el.offsetParent === null) return;
    return pagerHover(el);
  }, []);

  const pager = (which: "prev" | "next") => {
    const j = which === "prev" ? prev : next;
    const o = works[j];
    const right = which === "next";
    return (
      <div
        className="pdPager"
        data-block="pager"
        data-side={which}
        style={{ left: r(right ? 1281 : 64), bottom: r(PAGER_BOTTOM), width: r(95), alignItems: right ? "flex-end" : "flex-start" }}
      >
        <p className="pdTrim" data-reveal="micro" style={{ textAlign: right ? "right" : "left" }}>
          <RedButton href={o.href} track={`${right ? "NEXT" : "PREV."} · ${o.title}`} pageName={o.head} pageTail={o.tail} pageCount={numberOf(j)} block="buttons" field={right ? "detail.next" : "detail.prev"}>
            {right ? words.detail.next : words.detail.prev}
          </RedButton>
        </p>
        <a
          className="pdThumb"
          href={o.href}
          data-fig="up"
          data-pager-name={o.title}
          data-page-name={o.head}
          data-page-tail={o.tail}
          data-page-count={numberOf(j)}
          data-click={`${right ? "NEXT" : "PREV."} · ${o.title}`}
          aria-label={`${right ? "Next" : "Previous"} project: ${o.title}`}
          style={{ width: r(95), height: r(53) }}
        >
          <Picture src={o.image} sizes="6.6vw" alt="" data-field="works.items.image" data-item={j} />
        </a>
      </div>
    );
  };

  return (
    <section ref={section} id="detail" data-section="detail" className="pd">
      <div className="pdStick" data-stick>
        <div className="pdBoard" style={{ width: r(W) }}>
          <p className="t d140" data-reveal="display" data-head style={{ left: r(57), top: r(41) }} data-field="detail.headline.big1">{words.detail.headline.big1}</p>
          <h1 className="t d160" data-reveal="display" data-field="detail.headline.big2" data-head style={{ left: r(408), top: r(44) }}>
            {words.detail.headline.big2}<span className="sr-only">: {w.title}</span>
          </h1>

          <div className="pdCount" data-count aria-label={`Project ${index + 1} of ${works.length}`} style={{ right: r(63.5), top: r(44), gap: r(13) }}>
            <p className="pdTrim d160" data-reveal="display" aria-hidden>{numberOf(index)}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/figma/detail-slash.svg" alt="" aria-hidden data-fig style={{ width: r(31.5), height: r(96) }} />
            <p className="pdTrim d160" data-reveal="display" aria-hidden style={{ color: "var(--color-faint)" }}>{numberOf(works.length - 1)}</p>
          </div>

          {/* One row on one baseline (Figma 39:69): the buttons' line box puts their capitals 3.5 px lower than the frame's trimmed one. */}
          <p className="t up12 pdRise" data-reveal="micro" data-block="headline" style={{ left: r(64), top: r(167) }} data-field="site.name.nick">{words.site.name.nick}</p>
          <p className="t up12 pdRise" data-reveal="micro" data-block="headline" style={{ left: r(154), top: r(167) }}>/</p>
          <p className="t up12 pdRise" data-reveal="micro" data-block="headline" style={{ left: r(175), top: r(167) }} data-field="site.name.first site.name.last">{words.site.name.first}<br />{words.site.name.last}</p>

          <p className="t cap12 pdRise" data-reveal="micro" data-block="nav" style={{ left: r(285), top: r(167) }} data-field="site.nav.goTo">{words.site.nav.goTo}</p>
          <nav className="navRow pdNav" data-block="nav" style={{ left: r(396), top: r(159.5), gap: r(64) }}>
            {DETAIL_NAV.map((n) => (
              <Tab key={n.label} label={n.label} href={n.href} state={n.state} field={n.field} />
            ))}
          </nav>

          {w.skills.length > 0 && (
            <p className="t up12" data-reveal="body" data-block="skills" data-field="works.items.skills" data-item={index} style={{ left: r(64), top: r(279) }}>
              {w.skills.map((s, k) => (
                <span key={k}>{k > 0 && <br />}{s}</span>
              ))}
            </p>
          )}

          <p className="t h40" data-reveal="eyebrow" data-block="info" style={{ left: r(64), top: r(516), color: "var(--color-heading)" }}>
            ({numberOf(index)})
          </p>

          <div className="pdInfo" data-block="info" style={{ left: r(1060), top: r(279), width: r(316), gap: r(39) }}>
            <div className="pdInfoText" style={{ gap: r(32) }}>
              <h2 className="pdTrim h40 wrapText" data-reveal="body" data-field="works.items.title works.items.tail" data-item={index}>
                {w.head}
                {w.tail && <>{" "}<br />{w.tail}</>}
              </h2>
              {w.intro && (
                <p className="pdTrim b16 wrapText" data-reveal="body" data-field="works.items.intro" data-item={index}>{w.intro}</p>
              )}
            </div>
            <div className="pdMeta" style={{ height: r(scopeTop + 8 + Math.max(0, w.scope.length - 1) * LINE) }}>
              <p className="t up12" data-reveal="micro" style={{ left: 0, top: 0 }} data-field="site.captions.category">{words.site.captions.category}</p>
              <p className="t up12" data-reveal="body" data-field="works.items.categories" data-item={index} style={{ left: r(111), top: 0 }}>
                {w.categories.map((c, k) => (
                  <span key={k}>{k > 0 && <br />}{c}</span>
                ))}
              </p>
              <p className="t up12" data-reveal="micro" style={{ left: 0, top: r(scopeTop) }} data-field="site.captions.scope">{words.site.captions.scope}</p>
              <p className="t up12" data-reveal="micro" data-field="works.items.scope" data-item={index} style={{ left: r(111), top: r(scopeTop) }}>
                {w.scope.map((c, k) => (
                  <span key={k}>{k > 0 && <br />}{c}</span>
                ))}
              </p>
            </div>
          </div>

          {pager("prev")}
          {pager("next")}
        </div>
      </div>

      <div className="pdStrip" data-block="pictures">
        {w.gallery.map((src, k) => (
          <Picture
            key={`${src}-${k}`}
            src={src}
            sizes="44.9vw"
            alt={k === 0 ? w.title : ""}
            {...(k < 2 ? { "data-fig": "" } : { loading: "lazy" as const })}
            data-field="works.items.gallery.image"
            data-item={index}
          />
        ))}
      </div>
    </section>
  );
}
