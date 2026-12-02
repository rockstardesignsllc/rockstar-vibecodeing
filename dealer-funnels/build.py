#!/usr/bin/env python3
"""Build dealer funnel pages (lead-magnet articles) into hosted loader scripts.

Each dealer folder holds dealer.json (brand, links, contact) and one JSON file per
page under pages/. Output:
  dist/<dealer>/<page>.js      served from assets.rockstarinfo.com/dealer-funnels/<dealer>/
  dist/<dealer>/<page>.html    local preview of the same page
  dist/<dealer>/loaders/<page>.html   the snippet pasted once into the HighLevel Code element
"""
import html
import json
import pathlib
import shutil

ROOT = pathlib.Path(__file__).resolve().parent
DIST = ROOT / "dist"
ASSET_BASE = "https://assets.rockstarinfo.com/dealer-funnels"

CSS = """
#rs-funnel{--navy:%(navy)s;--blue:%(blue)s;--ink:#01020a;--muted:#4d4d4d;--line:#e6e6e6;--soft:#f5f6f8;
width:100vw;position:relative;left:50%%;margin-left:-50vw;
font-family:"Ford F1","FordAntenna","Helvetica Neue",Helvetica,Arial,sans-serif;color:var(--ink);background:#fff;line-height:1.6;font-size:17px;-webkit-font-smoothing:antialiased}
html,body{overflow-x:hidden}
#rs-funnel *{box-sizing:border-box}
#rs-funnel a{text-decoration:none}
#rs-funnel .wrap{max-width:1160px;margin:0 auto;padding:0 20px}
#rs-funnel .topbar{background:var(--soft);font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:var(--navy)}
#rs-funnel .topbar .wrap{display:flex;justify-content:space-between;gap:12px;padding-top:8px;padding-bottom:8px;flex-wrap:wrap}
#rs-funnel .topbar a{color:var(--navy)}
#rs-funnel header{background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.08);position:relative;z-index:2}
#rs-funnel header .wrap{display:flex;align-items:center;justify-content:space-between;gap:16px;padding-top:10px;padding-bottom:10px}
#rs-funnel header img{height:52px;width:auto;display:block}
#rs-funnel nav{display:flex;gap:22px;align-items:center;flex-wrap:wrap}
#rs-funnel nav a{color:var(--navy);font-size:15px;font-weight:500}
#rs-funnel nav a:hover{color:var(--blue)}
#rs-funnel .btn{display:inline-block;border-radius:100px;padding:12px 30px;font-size:17px;font-weight:500;line-height:1.3;text-align:center;transition:transform .15s,background .15s}
#rs-funnel .btn:hover{transform:translateY(-1px)}
#rs-funnel .btn-navy{background:var(--navy);color:#fff;border:2px solid var(--navy)}
#rs-funnel .btn-blue{background:var(--blue);color:#fff;border:2px solid var(--blue)}
#rs-funnel .btn-white{background:#fff;color:var(--navy);border:2px solid #fff}
#rs-funnel .btn-ghost{background:transparent;color:#fff;border:2px solid rgba(255,255,255,.7)}
#rs-funnel .btn-outline{background:#fff;color:var(--navy);border:2px solid var(--navy)}
#rs-funnel .hero{background:linear-gradient(120deg,var(--navy) 0%%,#0b1f7a 55%%,var(--blue) 130%%);color:#fff;padding:64px 0 72px;text-align:center}
#rs-funnel .eyebrow{display:inline-block;font-size:13px;letter-spacing:.12em;text-transform:uppercase;opacity:.85;margin-bottom:12px}
#rs-funnel h1{font-size:clamp(30px,4.6vw,48px);line-height:1.15;font-weight:500;margin:0 auto 16px;max-width:860px;color:#fff}
#rs-funnel .hero p{font-size:19px;max-width:720px;margin:0 auto 28px;opacity:.92}
#rs-funnel .ctas{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}
#rs-funnel .article{padding:56px 0 24px}
#rs-funnel .article .wrap{max-width:820px}
#rs-funnel .intro{font-size:19px;color:var(--muted);margin:0 0 28px}
#rs-funnel .tip{display:grid;grid-template-columns:56px 1fr;gap:18px;padding:26px 0;border-top:1px solid var(--line)}
#rs-funnel .num{width:56px;height:56px;border-radius:50%%;background:var(--navy);color:#fff;font-size:24px;font-weight:600;display:flex;align-items:center;justify-content:center}
#rs-funnel h2{font-size:24px;line-height:1.3;font-weight:500;color:var(--navy);margin:8px 0 10px}
#rs-funnel .tip p{margin:0 0 12px}
#rs-funnel .wrapup{background:var(--soft);border-left:4px solid var(--blue);padding:20px 24px;margin:18px 0 0;border-radius:4px}
#rs-funnel .band{background:var(--navy);color:#fff;text-align:center;padding:56px 0;margin-top:40px}
#rs-funnel .band h2{color:#fff;font-size:clamp(26px,3.4vw,36px);margin:0 0 10px}
#rs-funnel .band p{margin:0 auto 26px;max-width:640px;opacity:.9}
#rs-funnel .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:22px;padding:56px 0}
#rs-funnel .card{border:1px solid var(--line);border-radius:10px;padding:28px;box-shadow:0 6px 20px rgba(0,9,91,.06)}
#rs-funnel .card h3{color:var(--navy);font-size:21px;font-weight:500;margin:0 0 8px}
#rs-funnel .card p{color:var(--muted);margin:0 0 20px}
#rs-funnel footer{background:#01020a;color:#cfd3e6;font-size:14px;padding:34px 0}
#rs-funnel footer .wrap{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}
#rs-funnel footer a{color:#fff}
#rs-funnel footer strong{color:#fff;font-weight:500}
@media (max-width:760px){#rs-funnel nav{display:none}#rs-funnel .topbar .addr{display:none}#rs-funnel .hero{padding:44px 0 52px}#rs-funnel .tip{grid-template-columns:44px 1fr;gap:14px}#rs-funnel .num{width:44px;height:44px;font-size:20px}#rs-funnel .ctas .btn{width:100%%}}
"""


def esc(text):
    return html.escape(text, quote=True)


def link(dealer, key):
    return dealer["links"][key]


def button(dealer, spec):
    return '<a class="btn btn-%s" href="%s" target="_top">%s</a>' % (
        spec["style"], esc(link(dealer, spec["link"])), esc(spec["label"]))


def render(dealer, page):
    d = dealer
    nav = "".join('<a href="%s" target="_top">%s</a>' % (esc(link(d, n["link"])), esc(n["label"])) for n in page["nav"])
    hero_ctas = "".join(button(d, b) for b in page["hero_buttons"])
    tips = "".join(
        '<div class="tip"><div class="num">%d</div><div><h2>%s</h2>%s</div></div>'
        % (i + 1, esc(t["title"]), "".join("<p>%s</p>" % esc(p) for p in t["body"]))
        for i, t in enumerate(page["tips"]))
    band_ctas = "".join(button(d, b) for b in page["band"]["buttons"])
    cards = "".join(
        '<div class="card"><h3>%s</h3><p>%s</p>%s</div>' % (esc(c["title"]), esc(c["body"]), button(d, c["button"]))
        for c in page["cards"])
    body = (
        '<div class="topbar"><div class="wrap"><span>Sales: <a href="tel:%(tel)s">%(phone)s</a></span>'
        '<span class="addr">%(address)s</span></div></div>'
        '<header><div class="wrap"><a href="%(site)s" target="_top"><img src="%(logo)s" alt="%(name)s" width="156" height="52"></a>'
        '<nav>%(nav)s</nav></div></header>'
        '<section class="hero"><div class="wrap"><span class="eyebrow">%(eyebrow)s</span><h1>%(h1)s</h1><p>%(sub)s</p>'
        '<div class="ctas">%(hero_ctas)s</div></div></section>'
        '<section class="article"><div class="wrap"><p class="intro">%(intro)s</p>%(tips)s'
        '<p class="wrapup">%(wrapup)s</p></div></section>'
        '<section class="band"><div class="wrap"><h2>%(band_h)s</h2><p>%(band_p)s</p><div class="ctas">%(band_ctas)s</div></div></section>'
        '%(cards_block)s'
        '<footer><div class="wrap"><div><strong>%(name)s</strong><br>%(address)s<br>Sales: <a href="tel:%(tel)s">%(phone)s</a></div>'
        '<div><a href="%(site)s" target="_top">%(site_label)s</a></div></div></footer>'
    ) % {
        "tel": esc(d["phone_tel"]), "phone": esc(d["phone"]), "address": esc(d["address"]),
        "site": esc(d["links"]["site"]), "site_label": esc(d["site_label"]), "logo": esc(d["logo"]),
        "name": esc(d["name"]), "nav": nav, "eyebrow": esc(page["eyebrow"]), "h1": esc(page["h1"]),
        "sub": esc(page["sub"]), "hero_ctas": hero_ctas, "intro": esc(page["intro"]), "tips": tips,
        "wrapup": esc(page["wrapup"]), "band_h": esc(page["band"]["title"]), "band_p": esc(page["band"]["body"]),
        "band_ctas": band_ctas,
        "cards_block": '<section><div class="wrap cards">%s</div></section>' % cards if cards else "",
    }
    css = CSS % {"navy": d["colors"]["navy"], "blue": d["colors"]["blue"]}
    return "<style>%s</style>%s" % (" ".join(css.split()), body)


def loader_js(dealer_slug, page_slug, version, stamp, markup, title):
    return (
        "/* %s funnel: %s v%s | Updated %s. Built by dealer-funnels/build.py; do not edit. */\n"
        "(function(){var m=document.getElementById('rs-funnel');if(!m){return;}\n"
        "for(var p=m.parentElement,i=0;p&&p!==document.body&&i<10;p=p.parentElement,i++){p.style.paddingTop='0';p.style.paddingBottom='0';p.style.marginTop='0';p.style.marginBottom='0';}\n"
        "m.innerHTML=%s;\n"
        "if(%s&&!document.title){document.title=%s;}\n"
        "})();\n"
    ) % (dealer_slug, page_slug, version, stamp, json.dumps(markup), json.dumps(bool(title)), json.dumps(title))


def loader_snippet(dealer_slug, page_slug, version, stamp):
    return (
        "<!-- Rockstar dealer funnel loader: %s/%s | page v%s | Updated %s -->\n"
        "<div id=\"rs-funnel\"></div>\n"
        "<script src=\"%s/%s/%s.js\"></script>\n"
    ) % (dealer_slug, page_slug, version, stamp, ASSET_BASE, dealer_slug, page_slug)


def build():
    if DIST.exists():
        shutil.rmtree(DIST)
    for dealer_dir in sorted(p for p in ROOT.iterdir() if (p / "dealer.json").exists()):
        dealer = json.loads((dealer_dir / "dealer.json").read_text())
        out = DIST / dealer_dir.name
        (out / "loaders").mkdir(parents=True)
        for asset in dealer.get("assets", []):
            shutil.copy(dealer_dir / asset, out / asset)
        for page_file in sorted((dealer_dir / "pages").glob("*.json")):
            page = json.loads(page_file.read_text())
            slug = page_file.stem
            markup = render(dealer, page)
            (out / ("%s.js" % slug)).write_text(
                loader_js(dealer_dir.name, slug, page["version"], page["updated"], markup, page["title"]))
            (out / "loaders" / ("%s.html" % slug)).write_text(
                loader_snippet(dealer_dir.name, slug, page["version"], page["updated"]))
            (out / ("%s.html" % slug)).write_text(
                "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\">"
                "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>%s</title>"
                "<style>body{margin:0}</style></head><body><div id=\"rs-funnel\">%s</div></body></html>\n"
                % (esc(page["title"]), markup))
            print("built %s/%s v%s" % (dealer_dir.name, slug, page["version"]))


if __name__ == "__main__":
    build()
