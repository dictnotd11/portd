"""Photographs every section of both boards for the /map canvas.

Run against a built site:  python3 scripts/map_shots.py [base_url]
(default http://localhost:3000, after `npm run build && npx next start`).

Writes
  public/map/<board>-<section>.webp   one picture per section frame
  design/map.json                     frame sizes, block outlines, CMS check

Blocks are found by their data-block attribute (design/site.yaml, read as design/sections.json, names
them). A Headline is every display-size line in the section that is not part
of another block. The CMS check reads each block's words on the page and
looks for the copy saved in content/: a block that shows something else is
hard-coded and is flagged on the map.
"""
import hashlib, io, json, subprocess, sys
from datetime import datetime, timezone
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000"
MAP = json.loads((ROOT / "design/sections.json").read_text())
C = {n: json.loads((ROOT / f"content/{n}.json").read_text()) for n in ("site", "hero", "services", "works", "lively", "flight")}

BOARDS = {
    "desktop": {"viewport": {"width": 1440, "height": 1000}, "scale": 1, "dom": lambda i: i, "root": ".deskStage"},
    "phone": {"viewport": {"width": 390, "height": 860}, "scale": 2, "dom": lambda i: i if i == "hero" else f"m-{i}", "root": ".mobStage"},
}
DISPLAY = ".d140, .d160, .d60, .d60i, .m78, .m90, .m37, .m37i"

# The copy each block must show when it reads the CMS. Words only, spaces dropped.
def expect(board, section, block):
    s, h = C["site"], C["hero"]
    first = lambda t: t.split("\n")[0]
    table = {
        ("hero", "intro"): [h["intro"]["lead"], h["intro"]["quiet"], h["intro"]["rest"][:60]],
        ("gallery", "intro"): [h["intro"]["lead"], h["intro"]["quiet"], h["intro"]["rest"][:60]],
        ("about", "bio"): [s["bio"][:80]],
        ("services", "bio"): [s["bio"][:80]],
        ("services", "cards"): [C["services"]["items"][0]["title"]],
        ("works", "projects"): [w["title"] for w in C["works"]["items"][:1]],
        ("lively", "bio"): [s["bio"][:80]],
        ("lively", "notes"): [first(n["title"]) for n in C["lively"]["items"][:1]]
        if board == "desktop" else [n["body"][:60] for n in C["lively"]["items"][:1]],
        ("contact", "card"): [s["bio"][:80]],
        ("contact", "links"): [x["label"] for x in s["socials"]],
        ("flight", "intro"): [C["flight"]["intro"][:60]],
        ("flight", "skills"): [x["title"] for x in C["flight"]["skills"][:1]],
        ("detail", "info"): [C["works"]["items"][0]["title"]],
        ("detail", "skills"): [l for l in C["works"]["items"][0].get("skills", "").split("\n")[:1] if l.strip()],
    }
    return table.get((section, block), [])

squash = lambda t: "".join(t.split()).lower()

MEASURE = """([root, dom, display]) => {
  const sec = document.querySelector(root).querySelector(`[data-section="${dom}"]`);
  const stick = sec.querySelector('[data-stick], .flightStick');
  const top = sec.getBoundingClientRect().top + scrollY;
  const height = stick ? stick.getBoundingClientRect().height : sec.getBoundingClientRect().height;
  const width = sec.closest('.deskStage, .mobStage').getBoundingClientRect().width;
  const boxOf = (el) => {
    let r = el.getBoundingClientRect();
    if (r.width * r.height === 0) {
      const kids = [...el.querySelectorAll('*')].map((k) => k.getBoundingClientRect()).filter((k) => k.width * k.height > 0);
      if (!kids.length) return null;
      const x0 = Math.min(...kids.map((k) => k.left)), y0 = Math.min(...kids.map((k) => k.top));
      const x1 = Math.max(...kids.map((k) => k.right)), y1 = Math.max(...kids.map((k) => k.bottom));
      r = { left: x0, top: y0, width: x1 - x0, height: y1 - y0 };
    }
    // ExtraPoster's frame is its held layer (photographed at the end of the hold).
    const st = (sec.querySelector('.flightStick') ?? sec).getBoundingClientRect(), stage = sec.closest('.deskStage, .mobStage').getBoundingClientRect();
    return [r.left - stage.left, r.top - st.top, r.width, r.height].map((v) => Math.round(v));
  };
  const blocks = {}, text = {};
  for (const el of sec.querySelectorAll('[data-block]')) {
    const id = el.dataset.block, b = boxOf(el);
    if (!b) continue;
    (blocks[id] ??= []).push(b);
    text[id] = (text[id] ?? '') + ' ' + (el.textContent ?? '');
  }
  for (const el of sec.querySelectorAll(display)) {
    if (el.closest('[data-block]')) continue;
    const b = boxOf(el); if (b) (blocks.headline ??= []).push(b);
  }
  const full = sec.getBoundingClientRect().height;
  return { top, height, full, width, blocks, text };
}"""


def main():
    out_img = ROOT / "public/map"
    out_img.mkdir(parents=True, exist_ok=True)
    result = {}
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for board, cfg in BOARDS.items():
            page = browser.new_page(viewport=cfg["viewport"], device_scale_factor=cfg["scale"])
            page.goto(BASE + "/", wait_until="networkidle", timeout=120000)
            page.mouse.move(-10, -10)
            frames = []
            here = "/"
            for s in MAP["sections"]:
                # A section on a page of its own (the Works page) is photographed there.
                want_page = s.get("page", "/")
                if want_page != here:
                    page.goto(BASE + want_page, wait_until="networkidle", timeout=120000)
                    page.mouse.move(-10, -10)
                    here = want_page
                if s["id"] == "hero":
                    # The first open of a visit plays the preloader: photograph the Hero once it is over.
                    page.wait_for_function("!document.documentElement.classList.contains('preloading')", timeout=30000)
                dom = cfg["dom"](s["id"])
                pre = page.evaluate(MEASURE, [cfg["root"], dom, DISPLAY])
                # ExtraPoster is photographed at the end of its hold, its copy up
                # and the held layer resting at the top of the window.
                to = pre["top"] + (pre["full"] - pre["height"] if s["id"] == "flight" else 0)
                page.evaluate(f"window.scrollTo(0, {to})")
                page.wait_for_timeout(3200 if s["id"] == "hero" else 2400)
                m = page.evaluate(MEASURE, [cfg["root"], dom, DISPLAY])
                h = min(m["height"], cfg["viewport"]["height"])
                shot = page.screenshot(clip={"x": 0, "y": 0, "width": cfg["viewport"]["width"], "height": h}, animations="allow")
                name = f"{board}-{s['id']}.webp"
                Image.open(io.BytesIO(shot)).convert("RGB").save(out_img / name, "WEBP", quality=78, method=4)
                # Outlines are measured after the scroll, in the frame's own pixels.
                live = page.evaluate(MEASURE, [cfg["root"], dom, DISPLAY])
                W = cfg["viewport"]["width"]
                def clamp(b):
                    # Outlines stay inside the frame: the poster canvas, for one, reaches below the hero.
                    x0, y0 = max(b[0], 0), max(b[1], 0)
                    x1, y1 = min(b[0] + b[2], W), min(b[1] + b[3], h)
                    return [round(x0), round(y0), round(x1 - x0), round(y1 - y0)] if x1 > x0 and y1 > y0 else None
                blocks = {k: [c for c in map(clamp, v) if c] for k, v in live["blocks"].items()}
                blocks = {k: v for k, v in blocks.items() if v}
                check = {}
                for b in s["blocks"]:
                    want = expect(board, s["id"], b["id"])
                    if want:
                        seen = squash(live["text"].get(b["id"], ""))
                        check[b["id"]] = "ok" if all(squash(w) in seen for w in want if w) else "hard-coded"
                frames.append({"id": s["id"], "width": cfg["viewport"]["width"], "height": h, "image": f"/map/{name}", "blocks": blocks, "check": check})
                print(board, s["id"], h, sorted(blocks), check)
            result[board] = frames
            page.close()
        browser.close()
    commit = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=ROOT, capture_output=True, text=True).stdout.strip()
    meta = {
        "$description": "Written by scripts/map_shots.py for the /map canvas. Do not edit by hand.",
        "taken": datetime.now(timezone.utc).isoformat(timespec="minutes"),
        "commit": commit,
        # Ids and their order only, as app/map/page.tsx computes it: renames do not stale the pictures.
        "sectionsHash": hashlib.sha1("|".join(f"{s['id']}:{','.join(b['id'] for b in s['blocks'])}" for s in MAP["sections"]).encode()).hexdigest()[:10],
        "boards": result,
    }
    (ROOT / "design/map.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1) + "\n")


if __name__ == "__main__":
    main()
