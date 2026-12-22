"""Does any text move when its entrance masks come down? (owner, 2026-12-20)

Against a running `next start`:  python3 scripts/layout_probe.py http://localhost:3000
Reads every line of type with all transforms switched off (pure layout),
every few frames from load to the foot of the page, in Chromium, Firefox and
WebKit, on both boards and both pages. A line whose place changes while the
masks go on or come down is a jump. Exits 1 on any. Fix: lib/keepPlace.ts.
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000"
JS = (Path(__file__).parent / "layout-probe.js").read_text()
FONTS = "[...document.fonts].filter(f=>!f.family.includes('Inter')).every(f=>f.status==='loaded')"
found = set()
with sync_playwright() as p:
    for eng in ["chromium", "firefox", "webkit"]:
        b = getattr(p, eng).launch()
        for url in ["/", "/works", "/collect", "/works/01"]:
            for vw, vh in [(1440, 900), (390, 664)]:
                ctx = b.new_context(viewport={"width": vw, "height": vh})
                ctx.add_init_script(JS)
                pg = ctx.new_page()
                pg.goto(BASE + url, wait_until="domcontentloaded")
                pg.wait_for_function(FONTS)
                pg.mouse.move(5, 5)
                for _ in range(80):
                    pg.evaluate("__lp.snap('load')"); pg.wait_for_timeout(60)
                for _ in range(200):
                    pg.mouse.wheel(0, 120)
                    pg.evaluate("__lp.snap('scroll')"); pg.wait_for_timeout(60); pg.evaluate("__lp.snap('scroll')")
                    if pg.evaluate("scrollY+innerHeight>=document.documentElement.scrollHeight-2"):
                        break
                for _ in range(30):
                    pg.evaluate("__lp.snap('end')"); pg.wait_for_timeout(60)
                for c in pg.evaluate("__lp.changes"):
                    # Only the masks coming down: when they go on, the words
                    # are put straight under their edge, out of sight.
                    if c["wasMasked"] and not c["nowMasked"]:
                        k = (eng, url, vw, c["sec"], c["text"])
                        if k not in found:
                            found.add(k)
                            print(*k, c["from"], "->", c["to"])
                ctx.close()
        b.close()
print("jumps at unmask:", len(found))
sys.exit(1 if found else 0)
