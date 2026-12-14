import { bio, services } from "@/lib/content";

import { HEIGHTS } from "./meta";
import { r } from "@/lib/px";

const HEIGHT = HEIGHTS.services;

/**
 * The service track.
 *
 * Every number here is measured off the frame. A service is one column: a
 * rule down its left side, a title and a paragraph at the top, a picture
 * below. The columns sit one pitch apart on a track that runs the width of
 * the board, and the frame catches that track at one moment — the first
 * column in the middle of the page, the second showing through at a fifth of
 * its weight off the right edge, the third still off the board.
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
  /** the scroll, in design pixels: the intro leaving, the track, the settle */
  lead: 300,
  tail: 170,
} as const;

/** How far the track runs: enough to bring the last three columns on board. */
export const SVC_TRAVEL =
  SVC.x0 - SVC.home + Math.max(0, services.length - 3) * SVC.pitch;

/** How much of the page's scroll the section holds on to. */
export const SVC_RUN = SVC.lead + SVC_TRAVEL + SVC.tail;

/** How many pitches column `i` has left to travel, with the track at `t`. */
export const pitchesOut = (i: number, t = 0) =>
  (SVC.x0 + i * SVC.pitch - t - SVC.home) / SVC.pitch;

/**
 * A column's arrival: nothing at two and a half pitches out, everything at
 * one and a half. The frame's own column sits at 1.4978, so it reads 1 —
 * fully arrived — and the second, at 2.4978, reads 0, which is the faded
 * title the frame draws off the right edge.
 */
export const arrival = (u: number) => {
  const v = Math.min(1, Math.max(0, 2.5 - u));
  // The frame's second column lands two thousandths above nothing. Rounding
  // that away is what lets the resting markup ask a plain yes-or-no question
  // of it — a hairline of picture is still a picture.
  return v < 0.01 ? 0 : v;
};

/**
 * The picture's window.
 *
 * It used to be opened by the arrival itself — the window grew out of nothing
 * in step with the column's travel, so a column still on its way showed a
 * band of photograph an inch high and every cluster but the first was read as
 * a sliver rather than as a picture. The window is now either shut or at the
 * height the frame gives it, and the uncovering is a mask wipe across the
 * picture inside it, which is the move the first cluster has always made.
 *
 * Past arrival it goes on growing exactly as it did: at the frame's own
 * column, one and a half pitches out, it is the 242 the design draws, and by
 * the time a column reaches the far left it has opened to its full height.
 *
 * `done` is the settle, and it pulls every column up to that full height
 * whatever pitch it stopped at — which is the storyboard's last frame, three
 * columns standing side by side with nothing to tell between them.
 */
export const shotHeight = (u: number, fill: number, done = 0) =>
  fill <= 0 ? 0 : Math.max(SVC.shotRest, SVC.shotMax - SVC.shotFall * u * (1 - done));

/**
 * The picture, said as two things a compositor can do on its own.
 *
 * Giving the window a height every frame makes the browser lay the box out
 * and resample the photograph into it, sixty times a second, three times
 * over. The window is instead left at its full height and closed from the
 * bottom with a clip, and the photograph — which is drawn at exactly the
 * height the frame gives it — is scaled from its top edge once the window
 * opens past that. At rest the clip reads 39.35% and the scale reads 1, so
 * the two together are the frame's own picture, untouched.
 */
export const shotShut = (h: number) => 100 * (1 - Math.min(1, h / SVC.shotMax));
export const shotZoom = (h: number) => Math.max(1, h / SVC.shotRest);

export default function Services({ top }: { top: number }) {
  return (
    <section
      id="services"
      data-section="services"
      className="sec"
      style={{ top: r(top), height: r(HEIGHT) }}
    >
      <div data-stick className="svcStick" style={{ height: r(HEIGHT) }}>
        {/* The headline and the note at the foot: they sink away behind their
            own edges as the track takes the stage. */}
        <div data-intro>
          <h2 className="t d140" data-exit="1" style={{ left: r(64), top: r(75) }}>Clients find</h2>
          <p className="t d160" data-exit="2" style={{ left: r(265), top: r(203) }}>Me For</p>
          <p className="t d140" data-exit="3" style={{ left: r(185), top: r(322) }}>Services</p>
          <p className="t d60 d60i" data-exit="0" style={{ left: r(443), top: r(561) }}>(such as)</p>
          <p className="t cap12" data-exit="4" style={{ left: r(728), top: r(681) }}>Currently,</p>
          <p className="t b20 wrapText indent" data-exit="4" style={{ left: r(728), top: r(681), width: r(427) }}>{bio}</p>
        </div>

        <div data-track className="svcTrack">
          <p className="t cap12" data-eyebrow style={{ left: r(SVC.eyebrowX), top: r(SVC.eyebrowY), color: "#000" }}>
            Service
          </p>

          {services.map((s, i) => {
            // The resting state, worked out the same way the motion works it
            // out, so that a page with no script in it is the frame exactly.
            const u = pitchesOut(i);
            const fill = arrival(u);
            const shotH = shotHeight(u, fill);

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
                  <p className="h40" data-title style={{ margin: 0, textWrap: "pretty", opacity: 0.2 + 0.8 * fill }}>
                    {s.title}
                  </p>
                  <div
                    className="svcBody"
                    data-body
                    style={fill ? undefined : { clipPath: "inset(0 0 100% 0)" }}
                  >
                    <p className="b16" style={{ margin: 0, textWrap: "pretty" }}>{s.body}</p>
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
                    clipPath: `inset(0 0 ${shotShut(shotH)}% 0)`,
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
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={s.image}
                      alt={s.alt}
                      data-img
                      style={shotZoom(shotH) === 1 ? undefined : { transform: `scale(${shotZoom(shotH)})` }}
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
