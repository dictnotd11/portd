import SoundButton from "@/components/SoundButton";
import { fromContent } from "@/lib/contentNow";
import type { GoTo } from "@/lib/sitemap";
import { email, intro, nav, socials, words } from "@/lib/content";
import { PHONE_PATH } from "@/lib/posters";
import PinkyAppear from "../PinkyAppear";
import Posters from "../Posters";
import RedButton from "../RedButton";
import Tab from "../Tab";
import { r } from "@/lib/px";
import { capTop } from "@/lib/capline";

/** The hero as drawn for 390px. Its own composition, not a reflow of desktop. */
export const WIDTH = 390;
/**
 * The frame draws the hero 780 tall and the bio running past its bottom edge,
 * and the section clips — so the last line of the bio was simply not on the
 * page. The hero is as tall as its bio now, with the same air under it as the
 * other sections leave, and the board moves down to make room.
 */
export const HEIGHT = PHONE_PATH.board.h;

/**
 * The two rows of links. The frame gives each a slot 84.5 wide with 10 between
 * them, which is what the nav row's flex already does, so only the row's own
 * box is placed here.
 */
const ROW = { left: 92.4, width: 273.6 } as const;

let PLACES: Pick<GoTo, "label" | "href" | "field">[] = fromContent(() => [
  { label: words.site.nav.about, href: "#m-about", field: "site.nav.about" },
  ...nav.filter((n) => n.id !== "home"),
], (x) => (PLACES = x));

export default function HeroMobile() {
  return (
    <section id="m-home" data-section="hero" className="msec heroOpen" style={{ top: 0, height: r(HEIGHT) }}>
      <p className="mt mi37" data-reveal="eyebrow" data-handed="preloader" style={{ left: r(24), top: r(24) }} data-field="hero.headline.small1">{words.hero.headline.small1}</p>
      <h1 className="mt m78" data-reveal="display" style={{ left: r(24), top: r(80) }} data-field="hero.headline.big1">{words.hero.headline.big1}</h1>
      <p className="mt m90" data-reveal="display" style={{ left: r(24), top: r(142) }} data-field="hero.headline.big2">{words.hero.headline.big2}</p>

      {/* Where to go. The character stands between the two rows.
          The rows are not masked as a whole: a mask moves a row's children
          into one block, which takes them out of the row's flex layout and
          stacks them in a column for as long as the entrance lasts — the
          nav visibly collapsed and snapped back. Each tab is lifted on its
          own instead, the same way the desktop's are. */}
      <p className="mt mcap11" data-reveal="micro" data-block="nav" style={{ left: r(24), top: r(236.9) }} data-field="site.nav.goTo">{words.site.nav.goTo}</p>
      <SoundButton style={{ left: r(24), top: r(258) }} />
      <nav className="navRow mnav" data-block="nav" style={{ left: r(ROW.left), top: r(232.8), width: r(ROW.width) }}>
        {PLACES.map((n) => (
          <Tab key={n.label} label={n.label.toUpperCase()} href={n.href} field={n.field} />
        ))}
      </nav>

      <PinkyAppear left={127} top={278} width={138.2} />

      {/* The deck flies through the phone's hero too, on a path fitted to it:
          see PHONE_PATH in lib/posters.ts. */}
      <Posters path={PHONE_PATH} className="posters mposters" />

      <p className="mt mcap11" data-reveal="micro" data-block="nav" style={{ left: r(24), top: r(448) }} data-field="site.nav.others">{words.site.nav.others}</p>
      <nav className="navRow mnav" data-block="nav" style={{ left: r(ROW.left), top: r(443.9), width: r(ROW.width) }}>
        {socials.map((s, i) => (
          <span className="tab" key={s.label} data-field="site.socials.label site.socials.href" data-item={i}>
            <RedButton href={s.href} external className="tabLink">{s.label}</RedButton>
          </span>
        ))}
      </nav>

      <h2 className="mt m78" data-reveal="display" style={{ left: r(24), top: r(519.05) }} data-field="hero.headline.big3 hero.headline.big4">{`${words.hero.headline.big3} ${words.hero.headline.big4}`}</h2>
      <p className="mt m78" data-reveal="display" style={{ left: r(24), top: r(587.14) }} data-field="hero.headline.big5">{words.hero.headline.big5}</p>
      <p className="mt m90" data-reveal="display" style={{ left: r(24), top: r(646.14) }} data-field="hero.headline.big6 hero.headline.big7">{`${words.hero.headline.big6} ${words.hero.headline.big7}`}</p>

      {/* The bio runs past the bottom of the hero frame, as the design draws it. */}
      <p className="mt mcap11" data-reveal="micro" data-block="intro" style={{ left: r(24), top: capTop("phone", 734.64, "mbody18", "mcap11") }} data-field="site.captions.about">{words.site.captions.about}</p>
      <p className="mt mbody18 wrapText" data-reveal="body" data-block="intro" style={{ left: r(24), top: r(734.64), width: r(285.8), textIndent: r(120) }}>
        <span data-field="hero.intro.lead">{intro.lead}</span>
        <span data-field="hero.intro.quiet" style={{ color: "var(--color-inkSoft)" }}>{intro.quiet}</span>
        <span data-field="hero.intro.rest">{intro.rest}</span>
      </p>

      <a className="sr-only" href={`mailto:${email}`}>{email}</a>
    </section>
  );
}
