"""Build the weekly review page: python3 social-engine/review.py 2026-12-07 <outdir>"""
import html, importlib.util, json, os, sys
from datetime import date, datetime, timedelta, timezone
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
week, outdir = sys.argv[1], sys.argv[2]
spec = importlib.util.spec_from_file_location("w", os.path.join(HERE, "weeks", f"{week}.py")); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
man = json.load(open(os.path.join(HERE, "out", week, "manifest.json")))
os.makedirs(os.path.join(outdir, "s"), exist_ok=True)
CT = timezone(timedelta(hours=-6))
BN = {"dealers": "AI for Dealers", "powersports": "AI for Powersports", "texting": "Rockstar Texting", "hub": "Rockstar Info"}
posts = {p["id"]: p for p in man["posts"]}
def t(p):
    d = datetime.strptime(p["scheduleDate"], "%Y-%m-%dT%H:%M:%S.000Z").replace(tzinfo=timezone.utc).astimezone(CT)
    return d.strftime("%-I:%M %p")
e = html.escape
days = {}
for idea, meta in zip(m.IDEAS, man["ideas"]):
    for f in meta["files"]:
        Image.open(os.path.join(HERE, "out", week, f)).resize((540, 675), Image.LANCZOS).save(os.path.join(outdir, "s", f), quality=80, optimize=True)
    li = posts[meta["id"]]; x = posts.get(meta["id"] + "-ig") or posts.get(meta["id"] + "-tt")
    xname = x and ("Instagram carousel" if x["account"] == "instagram" else "TikTok slideshow video")
    acct = "Mat, LinkedIn profile (PDF carousel)" if idea["acct"] == "personal" else "Rockstar Designs, LinkedIn page (slide 1 image)"
    slides = "".join(f'<img src="s/{f}" alt="Slide {k+1}" loading="lazy">' for k, f in enumerate(meta["files"]))
    link = li.get("followUpComment", "").replace("Link: ", "")
    cmt = f'<p class="cmt">First comment: <a href="{e(link)}">{e(link.split('?')[0])}</a> <span class="utm">+ tracking</span></p>' if link else '<p class="cmt">No link comment.</p>'
    xblock = f'<p class="when x"><b>{t(x)}</b> {xname}</p><div class="cap">{e(idea["caption"])}</div>' if x else '<p class="when x">LinkedIn only.</p>'
    days.setdefault(meta["date"], []).append(f'''<article class="post" id="{meta['id']}">
<div class="meta"><span class="tag {idea['brand']}">{BN[idea['brand']]}</span><span class="code">{meta['id']}</span></div>
<div class="cols"><div class="strip">{slides}</div>
<div class="copy"><p class="when"><b>{t(li)}</b> {acct}</p><div class="text">{e(idea['text'])}</div>
{cmt}
{xblock}</div></div></article>''')
nav, secs = [], []
for d, items in sorted(days.items()):
    dd = date.fromisoformat(d); lab = dd.strftime("%a %b %-d")
    nav.append(f'<a href="#d{d}">{lab}</a>')
    secs.append(f'<section class="day" id="d{d}"><h2>{dd.strftime("%A, %B %-d")}</h2>{"".join(items)}</section>')
page = open(os.path.join(HERE, "review-template.html")).read()
page = page.replace("{{WEEK}}", date.fromisoformat(week).strftime("%B %-d")).replace("{{THEME}}", e(man["theme"])) \
    .replace("{{NAV}}", "".join(nav)).replace("{{DAYS}}", "".join(secs)).replace("{{COUNT}}", str(len(man["posts"])))
open(os.path.join(outdir, "index.html"), "w").write(page)
print("ok", len(man["posts"]))
