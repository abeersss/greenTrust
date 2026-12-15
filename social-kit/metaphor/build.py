import json, sys, os
SPEC=json.load(open(sys.argv[1]))
IMG=os.path.abspath(SPEC["image"]); OUT=SPEC.get("out_dir","."); FONTS=os.environ.get("CAIRO_DIR","/tmp/fonts")
from playwright.sync_api import sync_playwright
L = {k: v for k, v in SPEC["langs"].items()}
for c in L.values():
    c.setdefault("dir", "rtl" if c is SPEC["langs"].get("ar") else "ltr")
    c.setdefault("font", "'Cairo', sans-serif" if c["dir"]=="rtl" else "'Inter', sans-serif")
    c["labels"]=[(a,b,tuple(p)) for a,b,p in c["labels"]]

def html(c):
    S=0.8;OX=226;OY=330
    ys=[540,640,740,840,940,1050,1170]
    lab=""; svg=""
    for i,(t,d,(px0,py0)) in enumerate(c["labels"]):
        px=px0*S+OX; py=py0*S+OY
        y=ys[i]; hl=(i==c["hl"])
        tcls="hl" if hl else "t"
        lab+=f'<div class="lab" style="top:{y-26}px"><div class="{tcls}">{t}</div><div class="d">{d}</div></div>'
        x0=292
        col="#d4a52c" if hl else "#0b2530"
        w=3 if hl else 1.6
        svg+=f'<line x1="{x0}" y1="{y}" x2="{px}" y2="{py}" stroke="{col}" stroke-width="{w}"/>'
        svg+=f'<circle cx="{x0}" cy="{y}" r="4" fill="{col}"/><circle cx="{px}" cy="{py}" r="7" fill="#fff" stroke="{col}" stroke-width="{w+0.5}"/>'
    return f'''<html dir="{c["dir"]}"><head><style>
@font-face{{font-family:Cairo;src:url(file://{FONTS}/Cairo-700.ttf);font-weight:700}}
@font-face{{font-family:Cairo;src:url(file://{FONTS}/Cairo-800.ttf);font-weight:800}}
@font-face{{font-family:Cairo;src:url(file://{FONTS}/Cairo-500.ttf);font-weight:500}}
body{{margin:0;width:1080px;height:1350px;position:relative;overflow:hidden;font-family:{c["font"]};background:radial-gradient(ellipse at 70% 60%,#f7f4ed 0,#ece7de 100%)}}
.bg{{position:absolute;left:226px;top:330px;width:864px;height:1080px;background:url(file://{IMG}) center/cover;-webkit-mask-image:radial-gradient(ellipse 66% 62% at 58% 56%,#000 55%,transparent 100%);mask-image:radial-gradient(ellipse 66% 62% at 58% 56%,#000 55%,transparent 100%)}}
.fade{{display:none}}
.head{{position:absolute;top:58px;left:60px;right:60px;direction:{c["dir"]};text-align:left}}
html[dir=rtl] .head{{text-align:right}}
.k{{display:inline-block;font-size:17px;letter-spacing:{'3px' if c['dir']=='ltr' else '0'};font-weight:700;color:#0f4c5c;border-bottom:3px solid #d4a52c;padding-bottom:6px}}
h1{{margin:18px 0 10px;font-size:{'66px' if c['dir']=='ltr' else '64px'};line-height:1.05;font-weight:800;color:#0b2530;letter-spacing:-1px}}
.s{{font-size:25px;line-height:1.4;color:#3c4a50}} .s b{{color:#0b2530}}
svg{{position:absolute;inset:0}}
.lab{{position:absolute;left:34px;width:252px;text-align:right}}
.t{{font-size:24px;font-weight:800;color:#0b2530;line-height:1.1}}
.hl{{display:inline-block;font-size:24px;font-weight:800;color:#0b2530;background:#d4a52c;padding:4px 10px;border-radius:8px;line-height:1.1}}
.d{{font-size:15px;color:#4d5a60;margin-top:4px;line-height:1.3}}
.foot{{position:absolute;bottom:34px;left:60px;right:60px;display:flex;justify-content:space-between;align-items:center;font-size:20px;color:#0b2530;font-weight:700;direction:ltr}}
.foot span:last-child{{color:#0f4c5c}}
</style></head><body><div class="bg"></div><div class="fade"></div>
<svg width="1080" height="1350">{svg}</svg>{lab}
<div class="head"><div class="k">{c["kicker"]}</div><h1>{c["title"]}</h1><div class="s">{c["sub"]}</div></div>
<div class="foot"><span>{c["foot"]}</span><span>{c["handle"]}</span></div></body></html>'''
with sync_playwright() as pw:
    b=pw.chromium.launch(); p=b.new_page(viewport={'width':1080,'height':1350})
    for k,c in L.items():
        open(f'{OUT}/{k}.html','w').write(html(c))
        p.goto('file://'+os.path.abspath(f'{OUT}/{k}.html')); p.wait_for_timeout(600)
        p.screenshot(path=f'{OUT}/metaphor_{k}.jpg',type='jpeg',quality=92)
    b.close()
