import { bio, email, nav, notes, services, socials, works, zalo } from "@/lib/content";

type S = React.CSSProperties;

const px = (n: number) => `${n}px`;

/** A note card: Figma centres the rotated 491px card inside a bounding box. */
function Note({
  cx, cy, rot, h, tone, label, title, body, bodyW = 260, titleW = 260,
}: {
  cx: number; cy: number; rot: number; h: number;
  tone: "lime" | "cream";
  label: string; title: React.ReactNode; body: string;
  bodyW?: number; titleW?: number;
}) {
  return (
    <div
      className="card"
      style={{
        left: px(cx), top: px(cy), height: px(h),
        background: tone === "lime" ? "var(--lime)" : "var(--cream)",
        transform: `translate(-50%, -50%) rotate(${rot}deg)`,
      }}
    >
      <p className="cardLabel">{label}</p>
      <div className="cardBody" style={{ width: px(Math.max(bodyW, titleW)) }}>
        <div className="h40" style={{ width: px(titleW), textWrap: "pretty" }}>{title}</div>
        <p className="b16" style={{ width: px(bodyW), margin: 0, textWrap: "pretty" }}>{body}</p>
      </div>
    </div>
  );
}

export default function Desktop() {
  return (
    <>
      {/* column rules */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="grid" src="/figma/grid.svg" alt="" aria-hidden />

      {/* ============================ HERO ============================ */}
      <section className="sec clip" style={{ top: 0, height: 800 }}>
        <p className="t d60 d60i" style={{ left: 64, top: 41, color: "var(--purple)" }}>(dict)</p>
        <h1 className="t d140" style={{ left: 252, top: 41 }}>Interface</h1>
        <p className="t d160" style={{ left: 713, top: 44 }}>Designer</p>

        <p className="t up12" style={{ left: 260, top: 167 }}>Long for</p>
        <div className="t up12" style={{ left: 371, top: 167 }}>
          <span style={{ display: "block" }}>Super</span>
          <span style={{ display: "block" }}>Workaholic</span>
        </div>

        <p className="t cap12" style={{ left: 64, top: 309 }}>Go to</p>
        <nav className="navRow" style={{ left: 175, top: 305, width: 426 }}>
          {nav.map((n, i) => (
            <span key={i}>
              <a className="label navLink" href={n.href} style={n.muted ? { color: "var(--mute)" } : undefined}>
                {n.label}
              </a>
            </span>
          ))}
        </nav>

        <p className="t d60 d60i" style={{ left: 938, top: 194 }}>(that)</p>

        <h2 className="t d140" style={{ left: 64, top: 427 }}>Make</h2>
        <p className="t d140" style={{ left: 359, top: 430, width: 323 }}>Your</p>
        <p className="t d140" style={{ left: 329, top: 543 }}>Product</p>
        <p className="t d160" style={{ left: 329, top: 659 }}>on</p>
        <p className="t d160" style={{ left: 476, top: 659 }}>Brand</p>

        <p className="t cap12" style={{ left: 933, top: 461 }}>About</p>
        <p className="t b20 wrapText indent" style={{ left: 933, top: 461, width: 332 }}>
          Dict <span style={{ color: "rgba(76,60,53,0.5)" }}>(aka Ngan)</span> is an UIUX Designer with
          huge love for clean visual, micro-interaction and user-centric product for end-users.
        </p>

        <p className="t up12" style={{ left: 64, top: 624 }}>Dict</p>
        <p className="t up12" style={{ left: 154, top: 624 }}>/</p>
        <div className="t up12" style={{ left: 175, top: 624 }}>
          <span style={{ display: "block" }}>Ngan</span>
          <span style={{ display: "block" }}>Nguyen</span>
        </div>

        <a className="t d60 d60i" href={`mailto:${email}`} style={{ left: 1147, top: 713, color: "var(--ink)" }}>
          (say hola!)
        </a>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/figma/mascot.svg" alt="" aria-hidden
          style={{ position: "absolute", left: 591, top: 185, width: 279.868, height: 279.926 }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/figma/green-shapes.svg" alt="" aria-hidden
          style={{ position: "absolute", left: 610, top: 70, width: 981, height: 730 }} />
      </section>

      {/* ============================ ABOUT ============================ */}
      <section className="sec clip" style={{ top: 800, height: 817 }}>
        <div style={{ position: "absolute", left: 64, top: 42, width: 1312, display: "flex", justifyContent: "space-between" }}>
          <p className="cap12" style={{ margin: 0 }}>(DictnotD)</p>
          <p className="cap12" style={{ margin: 0, textAlign: "right" }}>(aka NganNguyen)</p>
        </div>

        <p className="t d60" style={{ left: 64, top: 186 }}>Greeting,</p>
        <p className="t d60 d60i" style={{ left: 617, top: 186 }}>(hello)</p>
        <h2 className="t d140" style={{ left: 823, top: 186 }}>This is</h2>
        <p className="t d160" style={{ left: 1165, top: 189 }}>Me</p>
        <p className="t d140" style={{ left: 602, top: 292 }}>just graduated,</p>

        {/* photo */}
        <div style={{
          position: "absolute", left: 349.2935, top: 446.3945, width: 491, height: 371,
          transform: "translate(-50%, -50%) rotate(-8.14deg)", background: "var(--paper)", overflow: "hidden",
        }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/figma/photo.png" alt="Ngan with family on graduation day"
            style={{ position: "absolute", left: "50%", top: "50%", width: 510, height: 510, transform: "translate(-50%, -50%)", objectFit: "cover" }} />
        </div>

        {/* mascot */}
        <div style={{
          position: "absolute", left: 463.701, top: 626.557, width: 279.868, height: 275.806,
          transform: "translate(-50%, -50%) rotate(-176.77deg) scaleY(-1)",
        }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/figma/mascot.svg" alt="" aria-hidden style={{ width: "100%", height: "100%" }} />
        </div>

        {/* arrow */}
        <div style={{
          position: "absolute", left: 682.968, top: 471.352, width: 34.552, height: 52.33,
          transform: "translate(-50%, -50%) rotate(-145.93deg) scaleY(-1)",
        }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/figma/arrow.svg" alt="" aria-hidden style={{ width: "100%", height: "100%" }} />
        </div>

        <p className="t cap12" style={{ left: 839, top: 483 }}>Currently,</p>
        <p className="t b20 wrapText indent" style={{ left: 839, top: 483, width: 357 }}>{bio}</p>

        <div className="t label" style={{ left: 839, top: 665 }}>
          <span style={{ display: "block" }}>graduation</span>
          <span style={{ display: "block" }}>project</span>
        </div>
        <p className="t cap12" style={{ left: 728, top: 669 }}>View detail</p>
        <p className="t cap12" style={{ left: 1171, top: 669 }}>(Grade 3.48/4)</p>
      </section>

      {/* ============================ SERVICES ============================ */}
      <section id="services" className="sec" style={{ top: 1617, height: 842 }}>
        <p className="t cap12" style={{ left: 728, top: 74.58, color: "#000" }}>Service</p>
        <h2 className="t d140" style={{ left: 64, top: 75 }}>Clients find</h2>
        <p className="t d160" style={{ left: 265, top: 203 }}>Me For</p>
        <p className="t d140" style={{ left: 185, top: 322 }}>Services</p>
        <p className="t d60 d60i" style={{ left: 443, top: 561 }}>(such as)</p>

        <div style={{ position: "absolute", left: 839.04, top: 75, width: 260, display: "flex", flexDirection: "column", gap: 32, color: "#000" }}>
          <p className="h40" style={{ margin: 0, textWrap: "pretty" }}>{services[0].title}</p>
          <p className="b16" style={{ margin: 0, textWrap: "pretty" }}>{services[0].body}</p>
        </div>
        <div style={{ position: "absolute", left: 1282.04, top: 75, width: 260, opacity: 0.2, color: "#000" }}>
          <p className="h40" style={{ margin: 0, textWrap: "pretty" }}>{services[0].title}</p>
        </div>

        <div style={{ position: "absolute", left: 839, top: 360.99, width: 279, height: 242, overflow: "hidden" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/figma/work-tall.png" alt="Mooni billboard campaign" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>

        <div style={{
          position: "absolute", left: 271, top: 612.403, width: 280, height: 264.806,
          transform: "translate(-50%, -50%) rotate(180deg) scaleY(-1)",
        }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/figma/mascot.svg" alt="" aria-hidden style={{ width: "100%", height: "100%" }} />
        </div>

        <p className="t cap12" style={{ left: 728, top: 681 }}>Currently,</p>
        <p className="t b20 wrapText indent" style={{ left: 728, top: 681, width: 427 }}>{bio}</p>
      </section>

      {/* ============================ WORKS ============================ */}
      <section id="works" className="sec clip" style={{ top: 2459, height: 989 }}>
        <p className="t d60 d60i" style={{ left: 64, top: 176 }}>(works)</p>
        <h2 className="t d140" style={{ left: 506, top: 176 }}>8+ Projects</h2>
        <p className="t d140" style={{ left: 361, top: 292 }}>Most</p>
        <p className="t d160" style={{ left: 643, top: 295 }}>Works</p>
        <p className="t d60 d60i" style={{ left: 287, top: 408 }}>(are)</p>
        <p className="t d140" style={{ left: 506, top: 408 }}>Website Design</p>
        <p className="t d160" style={{ left: 287, top: 524 }}>and</p>
        <p className="t d140" style={{ left: 521, top: 521 }}>Mobile Apps</p>

        <div style={{
          position: "absolute", left: 720.25, top: 326, transform: "translateX(-50%)",
          display: "flex", gap: 420, alignItems: "center",
        }}>
          {[
            { w: 215.232, h: 120.057 },
            { w: 266.68, h: 148.755 },
            { w: 215.232, h: 120.057 },
          ].map((d, i) => (
            <div key={i} style={{ width: d.w, height: d.h, overflow: "hidden", flex: "none" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/figma/work-wide.png" alt="" aria-hidden style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
          ))}
        </div>

        {works.map((w, i) => (
          <div key={i} style={{ position: "absolute", left: 287, top: 697 + i * 140, display: "flex", gap: 98, alignItems: "center" }}>
            <p className="cap12" style={{ margin: 0, fontSize: 20, letterSpacing: "-1px", color: "#000" }}>{w.year}</p>
            <div style={{ width: 311, display: "flex", flexDirection: "column", gap: 10 }}>
              <p style={{ margin: 0, fontSize: 20, lineHeight: 0.7, letterSpacing: "-1px", color: "#000" }}>{w.kind}</p>
              <p style={{ margin: 0, fontSize: 32, lineHeight: 0.9, letterSpacing: "-0.64px", color: "var(--ink)", textWrap: "pretty" }}>
                {w.title}
              </p>
            </div>
            <div style={{ width: 105, height: 96, overflow: "hidden", flex: "none" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={w.image} alt={w.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
            <a className="label" href={w.href}>VIEW</a>
          </div>
        ))}
      </section>

      {/* ============================ LIVELY ============================ */}
      <section className="sec" style={{ top: 3448, height: 788 }}>
        <h2 className="t d140" style={{ left: 325, top: 117 }}>Make</h2>
        <p className="t d140" style={{ left: 632, top: 117 }}>It</p>
        <p className="t d160" style={{ left: 541, top: 237, width: 323 }}>Lively</p>
        <p className="t" style={{ left: 64, top: 657, fontSize: 20, lineHeight: 0.7, letterSpacing: "-1px", color: "#000" }}>
          (creative builder)
        </p>

        <Note cx={-21.064} cy={257.792} rot={-6.74} h={291.983} tone={notes[0].tone}
          label={notes[0].label} title={<>Website, Apps<br />Responsive</>} body={notes[0].body} />
        <Note cx={353.0925} cy={362.3425} rot={-9.98} h={291.983} tone={notes[1].tone}
          label={notes[1].label} title={<>Website, Apps<br />Responsive</>} body={notes[1].body} />
        <Note cx={702.1295} cy={481.477} rot={4.56} h={286.804} tone={notes[2].tone}
          label={notes[2].label} title={notes[2].title} body={notes[2].body} titleW={278.501} />
        <Note cx={1258.7835} cy={579.5345} rot={-6.31} h={286.804} tone={notes[3].tone}
          label={notes[3].label} title={notes[3].title} body={notes[3].body} titleW={278.501} />

        <p className="t cap12" style={{ left: 912, top: 176, color: "var(--maroon)" }}>My partner</p>
        <div style={{ position: "absolute", left: 1060.04, top: 176.42, width: 278.501, display: "flex", flexDirection: "column", gap: 32, color: "var(--maroon)" }}>
          <div className="h40">
            <span style={{ display: "block", textWrap: "pretty" }}>The best is yet</span>
            <span style={{ display: "block", textWrap: "pretty" }}>to come.</span>
          </div>
          <p className="b16" style={{ margin: 0, width: 260, textWrap: "pretty" }}>{bio}</p>
        </div>
      </section>

      {/* ============================ CONTACT ============================ */}
      <section id="contact" className="sec" style={{ top: 4236, height: 723, left: -1, width: 1441 }}>
        <h2 className="t d140" style={{ left: 65, top: 134 }}>This could be a</h2>
        <p className="t d160" style={{ left: 315, top: 253 }}>GoodBye</p>
        <p className="t d140" style={{ left: 206, top: 370 }}>A Chance</p>
        <p className="t d60 d60i" style={{ left: 87, top: 427 }}>(or)</p>
        <p className="t d160" style={{ left: 315, top: 493 }}>For Us</p>
        <p className="t d140" style={{ left: 677, top: 490 }}>to say</p>
        <p className="t d60 d60i" style={{ left: 1172, top: 493 }}>(hola!)</p>

        {/* small mascot */}
        <div style={{ position: "absolute", left: 87, top: 260, width: 89, height: 82.294, transform: "rotate(180deg) scaleY(-1)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/figma/mascot.svg" alt="" aria-hidden
            style={{ position: "absolute", left: 0, top: 0, width: 89, height: 119.81 }} />
        </div>
        <div style={{ position: "absolute", left: 117, top: 267, width: 40, height: 46, transform: "rotate(180deg) scaleY(-1)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/figma/eye.svg" alt="" aria-hidden style={{ width: "100%", height: "100%" }} />
        </div>

        {/* contact card */}
        <div style={{
          position: "absolute", left: 999.5175, top: 312.9065, width: 474,
          transform: "translate(-50%, -50%) rotate(3.3deg)",
          display: "flex", flexDirection: "column", gap: 24, alignItems: "flex-end",
        }}>
          <p className="label" style={{ margin: 0, width: "100%", textAlign: "right" }}>contact</p>
          <div style={{
            width: "100%", background: "var(--cream)", color: "var(--maroon)", overflow: "hidden",
            display: "flex", gap: 81, alignItems: "flex-start", padding: "26px 23px",
          }}>
            <p className="cap12" style={{ margin: 0, color: "var(--maroon)" }}>This is my core</p>
            <div style={{ width: 260, display: "flex", flexDirection: "column", gap: 32 }}>
              <a href={`mailto:${email}`} className="h40" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <span>ngannguyen11</span>
                <span>.design@</span>
              </a>
              <p className="b16" style={{ margin: 0, textWrap: "pretty" }}>{bio}</p>
            </div>
          </div>
        </div>

        <p className="t cap12" style={{ left: 65, top: 640 }}>Go to</p>
        <div className="navRow" style={{ left: 286, top: 636, width: 537 }}>
          {socials.map((s) => (
            <span key={s.label} style={{ flex: "none", width: 171 }}>
              <a className="label" href={s.href} target="_blank" rel="noreferrer">{s.label}</a>
            </span>
          ))}
        </div>
        <p className="t cap12" style={{ left: 1062, top: 640 }}>{zalo}</p>
      </section>
    </>
  );
}
