#!/usr/bin/env python3
"""Build dealer funnel pages (lead-magnet articles and About pages) into hosted loader scripts.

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
#rs-funnel .topbar .phones span{margin-right:16px}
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
#rs-funnel footer{background:#101010;color:#cfcfcf;font-size:14px;padding:44px 0 30px}
#rs-funnel .fcols{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:26px}
#rs-funnel .fcols h4{color:#fff;font-size:15px;font-weight:500;margin:0 0 12px;letter-spacing:.02em}
#rs-funnel .fcols a{display:block;color:#cfcfcf;margin:0 0 9px}
#rs-funnel .fcols a:hover{color:#fff}
#rs-funnel .fcontact{margin-top:30px;padding-top:22px;border-top:1px solid #2a2a2a;display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}
#rs-funnel .fcontact strong{color:#fff;font-weight:500}
#rs-funnel .fcontact a{color:#fff}
#rs-funnel .legalbar{background:#fff;color:var(--muted);font-size:13px;padding:22px 0 30px;text-align:center}
#rs-funnel .legalbar nav{justify-content:center;gap:6px 0;margin:0 0 14px;display:flex}
#rs-funnel .legalbar nav a{font-size:13px;color:var(--navy);padding:0 10px;border-right:1px solid var(--line)}
#rs-funnel .legalbar nav a:last-child{border-right:0}
#rs-funnel .legalbar p{max-width:900px;margin:0 auto;text-align:left;line-height:1.55}
#rs-funnel .about{padding:56px 0 8px}
#rs-funnel .about .wrap{max-width:900px}
#rs-funnel .about p{margin:0 0 16px}
#rs-funnel .hours{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:20px;padding:24px 0 8px}
#rs-funnel .hours dl{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;margin:0}
#rs-funnel .hours dt{font-weight:500;color:var(--navy)}
#rs-funnel .hours dd{margin:0;color:var(--muted);white-space:nowrap}
#rs-funnel .hours .card{padding:24px}
#rs-funnel .chatbox{background:var(--soft);border-radius:12px;padding:30px;margin:34px 0 8px;border-left:4px solid var(--blue)}
#rs-funnel .chatbox h2{margin-top:0}
#rs-funnel .legal{padding:40px 0 48px}
#rs-funnel .legal .wrap{max-width:900px}
#rs-funnel .legal section{padding:26px 0;border-top:1px solid var(--line);scroll-margin-top:20px}
#rs-funnel .legal h3{color:var(--navy);font-size:18px;font-weight:500;margin:18px 0 6px}
#rs-funnel .legal p,#rs-funnel .legal li{color:var(--muted);font-size:15.5px}
#rs-funnel .legal p{margin:0 0 12px}
#rs-funnel .legal .updated{font-size:13px}
@media (max-width:760px){#rs-funnel nav{display:none}#rs-funnel .topbar .addr{display:none}#rs-funnel .topbar .phones span:not(:first-child){display:none}#rs-funnel .legalbar nav{display:flex;flex-wrap:wrap}#rs-funnel .hero{padding:44px 0 52px}#rs-funnel .tip{grid-template-columns:44px 1fr;gap:14px}#rs-funnel .num{width:44px;height:44px;font-size:20px}#rs-funnel .ctas .btn{width:100%%}}
"""


def esc(text):
    return html.escape(text, quote=True)


def link(dealer, key):
    if key.startswith(("#", "http", "tel:")):
        return key
    return dealer["links"][key]


def button(dealer, spec):
    return '<a class="btn btn-%s" href="%s" target="_top">%s</a>' % (
        spec["style"], esc(link(dealer, spec["link"])), esc(spec["label"]))


def anchor(dealer, label, key):
    href = link(dealer, key)
    target = "" if href.startswith(("#", "tel:")) else ' target="_top"'
    return '<a href="%s"%s>%s</a>' % (esc(href), target, esc(label))


def paragraphs(items):
    return "".join("<p>%s</p>" % esc(p) for p in items)


def header(dealer, page):
    d = dealer
    phones = "".join(
        '<span>%s: <a href="tel:%s">%s</a></span>' % (esc(dept), esc(d["phone_tel"]), esc(d["phone"]))
        for dept in d.get("departments", ["Sales"]))
    nav = "".join(anchor(d, n["label"], n["link"]) for n in page["nav"])
    return (
        '<div class="topbar"><div class="wrap"><span class="phones">%s</span><span class="addr">%s</span></div></div>'
        '<header><div class="wrap"><a href="%s" target="_top"><img src="%s" alt="%s" width="156" height="52"></a>'
        '<nav>%s</nav></div></header>'
    ) % (phones, esc(d["address"]), esc(d["links"]["site"]), esc(d["logo"]), esc(d["name"]), nav)


def hero(dealer, page):
    ctas = "".join(button(dealer, b) for b in page["hero_buttons"])
    return (
        '<section class="hero"><div class="wrap"><span class="eyebrow">%s</span><h1>%s</h1><p>%s</p>'
        '<div class="ctas">%s</div></div></section>'
    ) % (esc(page["eyebrow"]), esc(page["h1"]), esc(page["sub"]), ctas)


def footer(dealer, page):
    d = dealer
    cols = "".join(
        '<div><h4>%s</h4>%s</div>' % (esc(c["title"]), "".join(anchor(d, label, key) for label, key in c["links"]))
        for c in d.get("footer_columns", []))
    legal_links = page.get("legal_links") or [["Contact Us", "contact"], ["Privacy Policy", "site_privacy"], ["Terms Of Use", "site_terms"]]
    legal_nav = "".join(anchor(d, label, key) for label, key in legal_links)
    owner = d["name"] if not d.get("legal_name") else "%s is operated by %s." % (d["name"], d["legal_name"])
    return (
        '<footer><div class="wrap">%s<div class="fcontact"><div><strong>%s</strong><br>%s<br>'
        '%s: <a href="tel:%s">%s</a></div><div><a href="%s" target="_top">%s</a></div></div></div></footer>'
        '<div class="legalbar"><div class="wrap"><nav>%s</nav><p>%s %s</p></div></div>'
    ) % ('<div class="fcols">%s</div>' % cols if cols else "", esc(d["name"]), esc(d["address"]),
         " / ".join(esc(x) for x in d.get("departments", ["Sales"])), esc(d["phone_tel"]), esc(d["phone"]),
         esc(d["links"]["site"]), esc(d["site_label"]), legal_nav, esc(owner), esc(d.get("footer_disclaimer", "")))


def band(dealer, page):
    b = page["band"]
    return '<section class="band"><div class="wrap"><h2>%s</h2><p>%s</p><div class="ctas">%s</div></div></section>' % (
        esc(b["title"]), esc(b["body"]), "".join(button(dealer, x) for x in b["buttons"]))


def cards(dealer, page):
    items = "".join(
        '<div class="card"><h3>%s</h3><p>%s</p>%s</div>' % (esc(c["title"]), esc(c["body"]), button(dealer, c["button"]))
        for c in page.get("cards", []))
    return '<section><div class="wrap cards">%s</div></section>' % items if items else ""


def article_body(dealer, page):
    tips = "".join(
        '<div class="tip"><div class="num">%d</div><div><h2>%s</h2>%s</div></div>'
        % (i + 1, esc(t["title"]), paragraphs(t["body"]))
        for i, t in enumerate(page["tips"]))
    return (
        '<section class="article"><div class="wrap"><p class="intro">%s</p>%s<p class="wrapup">%s</p></div></section>'
    ) % (esc(page["intro"]), tips, esc(page["wrapup"])) + band(dealer, page) + cards(dealer, page)


def about_body(dealer, page):
    hours = "".join(
        '<div class="card"><h3>%s</h3><dl>%s</dl></div>' % (
            esc(h["title"]), "".join("<dt>%s</dt><dd>%s</dd>" % (esc(day), esc(time)) for day, time in h["rows"]))
        for h in page["hours"])
    chat = page["chat"]
    legal = "".join(
        '<section id="%s"><h2>%s</h2><p class="updated">%s</p>%s</section>' % (
            esc(sec["id"]), esc(sec["title"]), esc(page["legal_updated"]),
            "".join(("<h3>%s</h3>" % esc(part["heading"]) if part.get("heading") else "") + paragraphs(part["body"])
                    for part in sec["parts"]))
        for sec in page["legal"])
    return (
        '<section class="about" id="about"><div class="wrap"><h2>%s</h2>%s'
        '<div class="hours">%s</div>'
        '<div class="chatbox" id="chat"><h2>%s</h2>%s<div class="ctas" style="justify-content:flex-start">%s</div></div>'
        '</div></section>'
        '<section class="legal"><div class="wrap">%s</div></section>'
    ) % (esc(page["about_title"]), paragraphs(page["about"]), hours, esc(chat["title"]), paragraphs(chat["body"]),
         "".join(button(dealer, b) for b in chat.get("buttons", [])), legal) + band(dealer, page)


LAYOUTS = {"article": article_body, "about": about_body}


def render(dealer, page):
    body = header(dealer, page) + hero(dealer, page) + LAYOUTS[page.get("layout", "article")](dealer, page) + footer(dealer, page)
    css = CSS % {"navy": dealer["colors"]["navy"], "blue": dealer["colors"]["blue"]}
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


def chat_widget(dealer, page):
    widget_id = page.get("chat_widget_id")
    if not widget_id:
        return ""
    return (
        "<div data-chat-widget data-widget-id=\"%s\" data-location-id=\"%s\"></div>"
        "<script src=\"https://widgets.leadconnectorhq.com/loader.js\" "
        "data-resources-url=\"https://widgets.leadconnectorhq.com/chat-widget/loader.js\" data-widget-id=\"%s\"></script>\n"
    ) % (esc(widget_id), esc(dealer["ghl_location_id"]), esc(widget_id))


def loader_snippet(dealer, dealer_slug, page_slug, page):
    return (
        "<!-- Rockstar dealer funnel loader: %s/%s | page v%s | Updated %s -->\n"
        "<div id=\"rs-funnel\"></div>\n"
        "<script src=\"%s/%s/%s.js\"></script>\n%s"
    ) % (dealer_slug, page_slug, page["version"], page["updated"], ASSET_BASE, dealer_slug, page_slug,
         chat_widget(dealer, page))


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
                loader_snippet(dealer, dealer_dir.name, slug, page))
            (out / ("%s.html" % slug)).write_text(
                "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\">"
                "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>%s</title>"
                "<style>body{margin:0}</style></head><body><div id=\"rs-funnel\">%s</div>%s</body></html>\n"
                % (esc(page["title"]), markup, chat_widget(dealer, page)))
            print("built %s/%s v%s" % (dealer_dir.name, slug, page["version"]))


if __name__ == "__main__":
    build()
