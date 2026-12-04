import { bio, email, notes, services, socials, works, zalo } from "@/lib/content";
import { ACTIVE, type SectionId } from "./sections";

/**
 * The mobile counterpart of each desktop section. Same content, normal flow.
 * Which ones render is driven by ACTIVE in ./sections, so desktop and mobile
 * can never drift out of sync.
 */
const blocks: Record<SectionId, React.ReactNode> = {
  hero: (
    <>
      <p className="mEyebrow">(dict)</p>
      <h1 className="mH">
        Interface <em>Designer</em> that Make Your Product <em>on Brand</em>
      </h1>
      <p className="mP">
        Dict <span style={{ color: "rgba(76,60,53,0.5)" }}>(aka Ngan)</span> is an UIUX Designer with
        huge love for clean visual, micro-interaction and user-centric product for end-users.
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="mMascot" src="/figma/mascot.svg" alt="" aria-hidden />
    </>
  ),

  about: (
    <section className="mSection">
      <p className="mKicker">Greeting — (hello)</p>
      <h2 className="mH">This is <em>Me</em> just graduated,</h2>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="mPhoto" src="/figma/photo.png" alt="Ngan with family on graduation day" />
      <p className="mP">{bio}</p>
      <p className="mKicker" style={{ marginTop: 20 }}>Graduation project · Grade 3.48/4</p>
    </section>
  ),

  services: (
    <section className="mSection">
      <p className="mKicker">Service — (such as)</p>
      <h2 className="mH">Clients find <em>Me For</em> Services</h2>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="mPhoto" src="/figma/work-tall.png" alt="Mooni billboard campaign" />
      <div className="mCard" style={{ background: "transparent", padding: 0, color: "var(--ink)" }}>
        <h3 style={{ marginTop: 24 }}>{services[0].title}</h3>
        <p>{services[0].body}</p>
      </div>
    </section>
  ),

  works: (
    <section className="mSection">
      <p className="mKicker">(works)</p>
      <h2 className="mH">8+ Projects Most <em>Works</em> are Website Design <em>and</em> Mobile Apps</h2>
      <div style={{ marginTop: 28 }}>
        {works.map((w) => (
          <a className="mWork" key={w.title} href={w.href}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={w.image} alt={w.title} />
            <div style={{ flex: 1 }}>
              <span>{w.year} · {w.kind}</span>
              <h3>{w.title}</h3>
            </div>
            <span className="label">VIEW</span>
          </a>
        ))}
      </div>
    </section>
  ),

  lively: (
    <section className="mSection">
      <h2 className="mH">Make It <em>Lively</em></h2>
      {notes.slice(0, 3).map((n, i) => (
        <div className="mCard" key={i} style={{ background: n.tone === "lime" ? "var(--lime)" : "var(--cream)" }}>
          <p className="mKicker" style={{ color: "var(--maroon)", opacity: 0.8 }}>{n.label}</p>
          <h3>{n.title}</h3>
          <p>{n.body}</p>
        </div>
      ))}
      <p className="mKicker" style={{ marginTop: 28 }}>(creative builder)</p>
    </section>
  ),

  contact: (
    <section className="mSection">
      <h2 className="mH">This could be a <em>GoodBye</em> (or) A Chance <em>For Us</em> to say</h2>
      <div className="mCard" style={{ background: "var(--cream)" }}>
        <p className="mKicker" style={{ color: "var(--maroon)", opacity: 0.8 }}>This is my core</p>
        <h3><a href={`mailto:${email}`}>ngannguyen11<br />.design@</a></h3>
        <p>{bio}</p>
      </div>
      <div className="mSocials">
        {socials.map((s) => (
          <a className="label" key={s.label} href={s.href} target="_blank" rel="noreferrer">{s.label}</a>
        ))}
      </div>
      <p className="mKicker" style={{ marginTop: 24 }}>{zalo}</p>
    </section>
  ),
};

export default function Mobile() {
  return (
    <div className="mobile">
      <div className="m">
        <div className="mTop">
          <span>(DictnotD)</span>
          <span>(aka NganNguyen)</span>
        </div>
        {ACTIVE.map((id) => <div key={id}>{blocks[id]}</div>)}
      </div>
    </div>
  );
}
