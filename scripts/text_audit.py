"""Checks every masked piece of type on the site (owner, 2026-12-17).

Run against a running `next start`:  python3 scripts/text_audit.py http://localhost:3000

1. mask  - each mask's open area holds the whole ink of its words at rest
           (a sliver of a letter, then a pop when the mask comes down, was
           Footer › Links and About › Button).
2. peek  - a parked piece shows no ink inside its mask before it rises.
   far   - a mask's lower edge lies right under its words, not half an em
           below them (owner, 2026-12-23).
3. drift - after long jumps up and down the page, every drifting line ends
           where a calm scroll puts it (the hero's lines stuck 16 px off).
Chromium, Firefox and WebKit; both boards. Exits 1 on any finding.
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000"
JS = (Path(__file__).parent / "text-audit.js").read_text()
FONTS = "[...document.fonts].filter(f=>!f.family.includes('Inter')).every(f=>f.status==='loaded')"
READ = """(()=>{const o={};document.querySelectorAll('[data-depth], [data-section] > .t, [data-section] > .mt').forEach((e,i)=>{if(!e.getClientRects().length)return;o[i+':'+(e.textContent||'').trim().slice(0,14)]=+new DOMMatrix(getComputedStyle(e).transform).m42.toFixed(1)});return o})()"""
found = []
with sync_playwright() as p:
    for eng in ["chromium", "firefox", "webkit"]:
        b = getattr(p, eng).launch()
        for url in ["/", "/works", "/collect", "/works/01"]:
            for vw, vh in [(1440, 900), (390, 664)]:
                pg = b.new_page(viewport={"width": vw, "height": vh})
                pg.add_init_script(JS)
                pg.goto(BASE + url, wait_until="domcontentloaded")
                pg.wait_for_function(FONTS)
                # The entrance: a split line parked under its mask shows no sliver (2026-12-22).
                for _ in range(40):
                    for it in pg.evaluate("__linePeek()"):
                        found.append((eng, url, vw, "linepeek", it["text"], it["overlap"]))
                    for it in pg.evaluate("__maskFar()"):
                        found.append((eng, url, vw, "maskfar", it["text"], it["overlap"]))
                    pg.wait_for_timeout(50)
                H = pg.evaluate("document.documentElement.scrollHeight")
                for y in [0] * 10 + list(range(0, H, vh // 3)):
                    pg.evaluate(f"scrollTo(0,{y})")
                    for it in pg.evaluate("__maskAudit()"):
                        found.append((eng, url, vw, "mask", it["key"], it["issues"]))
                    for it in pg.evaluate("__parkedPeek()"):
                        found.append((eng, url, vw, "peek", it["text"], it["overlap"]))
                    for it in pg.evaluate("__linePeek()"):
                        found.append((eng, url, vw, "linepeek", it["text"], it["overlap"]))
                    for it in pg.evaluate("__maskFar()"):
                        found.append((eng, url, vw, "maskfar", it["text"], it["overlap"]))
                    pg.wait_for_timeout(70)
                if url == "/":
                    for frac in [0, 0.5]:
                        y = int((H - vh) * frac)
                        pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(1500)
                        for yy in range(0, y + 1, max(1, y // 6) if y else 1):
                            pg.evaluate(f"scrollTo(0,{yy})"); pg.wait_for_timeout(150)
                        pg.wait_for_timeout(2500); A = pg.evaluate(READ)
                        # Come back to where the calm scroll ended, not to y:
                        # ExtraPoster leaves the page once passed and the
                        # scroll moves up by its height (2026-12-18), so the
                        # same y is another place in the page (MoreWorks
                        # read as 11 and 30 px off when it was not, BUGS C2).
                        y = pg.evaluate("scrollY")
                        for j in [H, 0, H // 2, H, y]:
                            pg.evaluate(f"scrollTo(0,{j})"); pg.wait_for_timeout(400)
                        pg.wait_for_timeout(2500); B = pg.evaluate(READ)
                        for k in A:
                            if k in B and abs(A[k] - B[k]) > 1:
                                found.append((eng, url, vw, "drift", k, (A[k], B[k])))
                pg.close()
        b.close()
seen = set()
for f in found:
    k = f[:5]
    if k in seen:
        continue
    seen.add(k)
    print(*f)
print("findings:", len(seen))
sys.exit(1 if seen else 0)
