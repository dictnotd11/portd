import { fromContent } from "@/lib/contentNow";
import { Picture } from "@/components/Picture";
import { bio, services, words } from "@/lib/content";

import { HEIGHTS } from "./meta";
import { r } from "@/lib/px";
import { capTop } from "@/lib/capline";
import { type TrackGeo, arrival, pitchesOut, run, shotHeight, shotShut, shotZoom } from "@/lib/track";

const HEIGHT = HEIGHTS.services;

/**
 * The service track.
 *
 * Every number here is measured off the frame. A service is one column: a
 * rule down its left side, a title and a paragraph at the top, a picture
 * below. The columns sit one pitch apart on a track that runs the width of
 * the board, and the frame catches that track at one moment — the first
 * column in the middle of the page and nothing yet of the ones after it.
 *
 * `home` is where a column comes to rest at the far left, and the whole
 * motion is the track sliding until the first column reaches it. That is
 * 664 design pixels, which is also exactly what carries the eyebrow from
 * where the frame draws it, at 728, to the left margin at 64 — the two
 * measurements agreeing is what says the reading of the storyboard is right.
 *
 * `u` below is how many pitches a column still has to travel. The frame's
 * own column sits at u = 1.5, so every resting value in this file is that
 * column's arrival curve read at 1.5 — which is why the section can move
 * without the design moving: at a standstill the curves give back the frame.
 */
export const SVC = {
  /** the first column's left edge, and the pitch between columns */
  x0: 839.04,
  pitch: 443,
  /** where a column comes to rest at the far left */
  home: 175,
  /** the eyebrow, which rides the track a fixed distance ahead of column one */
  eyebrowX: 728,
  eyebrowY: 74.58,
  eyebrowHome: 64,
  /** the card */
  cardTop: 75,
  cardW: 260,
  cardGap: 32,
  /** the picture, which unrolls downward from a fixed top */
  shotX: -0.04,
  shotTop: 360.99,
  shotW: 279,
  /** the window is always the full grown height; what changes is the clip */
  shotMax: 399,
  /** the height the frame draws, which is also the picture's own height */
  shotRest: 242,
  /** design pixels of height the picture gives up per pitch still to travel */
  shotFall: 104.74,
  /** the rule, which draws downward from the same top as the card */
  ruleX: -73,
  ruleTop: 75,
  ruleMin: 235,
  ruleMax: 650,
  /**
   * The scroll, in design pixels: the intro leaving, the track, the settle,
   * then the read. The last column is only half arrived when the track stops
   * (two pitches out), so the settle brings it the rest of the way up, and
   * the read holds the board still while its words and picture finish
   * (owner, 2026-12-21: the page used to move on with the fourth picture
   * still a third open, 170 px of settle and no read).
   */
  lead: 300,
  tail: 240,
  read: 700,
} as const;

/**
 * The track as the score reads it. The layout numbers above place the pieces
 * of a column; these say how the line of columns moves, and they are written
 * into the section's markup so the one piece of motion code that drives this
 * board drives the phone's as well. See lib/track.ts.
 */
export let SVC_GEO: TrackGeo = fromContent(() => ({
  x0: SVC.x0,
  pitch: SVC.pitch,
  home: SVC.home,
  count: services.length,
  // Three columns side by side: the first home, two beside it.
  visible: 3,
  // Nothing at two and a half pitches out, everything at one and a half. The
  // frame's own column sits at 1.4978, so it reads fully arrived, and the
  // second, at 2.4978, reads nothing: it waits out of sight.
  arrive: [2.5, 1.5],
  shotMax: SVC.shotMax,
  shotRest: SVC.shotRest,
  shotFall: SVC.shotFall,
  ruleMin: SVC.ruleMin,
  ruleMax: SVC.ruleMax,
  lead: SVC.lead,
  tail: SVC.tail,
  read: SVC.read,
}), (x) => (SVC_GEO = x));

/** How much of the page's scroll the section holds on to. */
export let SVC_RUN: number = fromContent(() => run(SVC_GEO), (x) => (SVC_RUN = x));

export default function Services({ top }: { top: number }) {
  return (
    <section
      id="services"
      data-section="services"
      data-svc={JSON.stringify(SVC_GEO)}
      data-run={SVC_RUN}
      data-focus="75,767"
      className="sec"
      style={{ top: r(top), height: r(HEIGHT + SVC_RUN) }}
    >
      <div data-stick className="svcStick" style={{ height: r(HEIGHT) }}>
        {/* The headline and the note at the foot: they sink away behind their
            own edges as the track takes the stage. */}
        <div data-intro>
          <h2 className="t d140" data-exit="1" style={{ left: r(64), top: r(75) }} data-field="services.headline.big1">{words.services.headline.big1}</h2>
          <p className="t d160" data-exit="2" style={{ left: r(265), top: r(203) }} data-field="services.headline.big2">{words.services.headline.big2}</p>
          <p className="t d140" data-exit="3" style={{ left: r(185), top: r(322) }} data-field="services.headline.big3">{words.services.headline.big3}</p>
          <p className="t d60 d60i" data-exit="0" style={{ left: r(443), top: r(561) }} data-field="services.headline.small1">{words.services.headline.small1}</p>
          <p className="t cap12" data-exit="4" data-block="bio" style={{ left: r(728), top: capTop("desktop", 681, "b20", "cap12") }} data-field="site.captions.currently">{words.site.captions.currently}</p>
          <p className="t b20 wrapText indent" data-exit="4" data-block="bio" data-field="site.bio" style={{ left: r(728), top: r(681), width: r(427) }}>{bio}</p>
        </div>

        <div data-track data-block="cards" className="svcTrack">
          <p className="t cap12" data-eyebrow data-field="services.eyebrow" style={{ left: r(SVC.eyebrowX), top: r(SVC.eyebrowY), color: "var(--color-black)" }}>
            {words.services.eyebrow}
          </p>

          {services.map((s, i) => {
            // The resting state, worked out the same way the motion works it
            // out, so that a page with no script in it is the frame exactly.
            const u = pitchesOut(SVC_GEO, i);
            const fill = arrival(SVC_GEO, u);
            const shotH = shotHeight(SVC_GEO, u, fill);

            return (
              <div
                key={`${s.title}-${i}`}
                className="svcCol"
                data-col={i}
                {...(i > 0 ? { "data-queue": "" } : {})}
                style={{ left: r(SVC.x0 + i * SVC.pitch) }}
              >
                {i > 0 && (
                  <span
                    className="svcRule"
                    data-rule
                    aria-hidden
                    style={{
                      left: r(SVC.ruleX),
                      top: r(SVC.ruleTop),
                      width: r(1),
                      height: r(SVC.ruleMax),
                      transform: "scaleY(0)",
                    }}
                  />
                )}

                <div
                  className="svcCard"
                  style={{ left: 0, top: r(SVC.cardTop), width: r(SVC.cardW), gap: r(SVC.cardGap) }}
                >
                  <p className="h40" data-title data-field="services.items.title" data-item={i} style={{ margin: 0, ...(fill ? {} : { clipPath: "inset(0 0 100% 0)" }) }}>
                    {s.title}
                  </p>
                  <div
                    className="svcBody"
                    data-body
                    style={fill ? undefined : { clipPath: "inset(0 0 100% 0)" }}
                  >
                    <p className="b16" data-field="services.items.body" data-item={i} style={{ margin: 0 }}>{s.body}</p>
                  </div>
                </div>

                <div
                  className="svcShot"
                  data-shot
                  style={{
                    left: r(SVC.shotX),
                    top: r(SVC.shotTop),
                    width: r(SVC.shotW),
                    height: r(SVC.shotMax),
                    clipPath: `inset(0 0 ${shotShut(SVC_GEO, shotH)}% 0)`,
                  }}
                >
                  {/* The first cluster is uncovered by the section's own
                      entrance; the rest are uncovered by the same wipe as
                      they arrive, and wait behind a closed edge until then. */}
                  <span
                    className="svcShotIn"
                    data-shotin
                    {...(i === 0 ? { "data-fig": "shot" } : {})}
                    style={i === 0 ? undefined : { clipPath: "inset(0% 0% 100% 0%)" }}
                  >
                    <Picture
                      src={s.image}
                      sizes="26vw"
                      alt={s.alt}
                      data-img
                      data-field="services.items.image services.items.alt"
                      data-item={i}
                      style={shotZoom(SVC_GEO, shotH) === 1 ? undefined : { transform: `scale(${shotZoom(SVC_GEO, shotH)})` }}
                    />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
