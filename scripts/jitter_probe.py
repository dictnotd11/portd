"""Finds text that jumps while the page scrolls evenly (bug report group C / G).

Run against `next start` on :3100:  python3 scripts/jitter_probe.py webkit
(or chromium / firefox). Scrolls the phone board 10 px a frame from the top to
the bottom and prints, per piece of text, the frames where it moved more than
6 px off its own straight path (second difference of its position). A sticky
hold starting or ending shows as one ~10 px jump: that is the pin, not a bug.
"""
from playwright.sync_api import sync_playwright
import json, sys
JS = """async (step) => {
  const els=[...document.querySelectorAll('.mt')].filter(e=>e.getClientRects().length);
  const name=e=>(e.textContent||'').trim().slice(0,24)+' ['+(e.closest('[data-section]')?.getAttribute('data-section')||'')+']';
  const prev=new Map(), prev2=new Map(); const jumps={};
  const H=document.documentElement.scrollHeight;
  for(let f=0; f<4000 && scrollY < document.documentElement.scrollHeight-innerHeight-2; f++){
    window.scrollBy(0,step);
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    for(const e of els){
      const r=e.getBoundingClientRect();
      if(r.bottom<0||r.top>innerHeight) {prev.delete(e);prev2.delete(e);continue;}
      const y=r.top, x=r.left;
      if(prev.has(e)&&prev2.has(e)){
        const [y1,x1]=prev.get(e),[y2,x2]=prev2.get(e);
        const ay=y-2*y1+y2, ax=x-2*x1+x2;
        const a=Math.max(Math.abs(ay),Math.abs(ax));
        if(a>6){const k=name(e); (jumps[k]=jumps[k]||[]).push([Math.round(scrollY),+ay.toFixed(1),+ax.toFixed(1)]);}
      }
      if(prev.has(e)) prev2.set(e,prev.get(e)); prev.set(e,[y,x]);
    }
  }
  return jumps;
}"""
eng=sys.argv[1]
with sync_playwright() as p:
    b=getattr(p,eng).launch()
    ctx=b.new_context(viewport={"width":390,"height":664},device_scale_factor=3,**({"is_mobile":True,"has_touch":True} if eng!="firefox" else {}))
    pg=ctx.new_page()
    pg.add_init_script("sessionStorage.setItem('portd:preloaded','1')")
    pg.goto("http://localhost:3100/"); pg.wait_for_timeout(3500)
    j=pg.evaluate(JS, 10)
    for k,v in sorted(j.items(), key=lambda kv:-len(kv[1])):
        print(eng, len(v), k, v[:4])
    ctx.close(); b.close()
