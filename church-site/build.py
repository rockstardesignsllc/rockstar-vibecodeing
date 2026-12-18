#!/usr/bin/env python3
"""Build the Local Church Gathering website from shared config + page bodies.

Source of truth:
  site.config.json   address, service time, menu, footer links, socials (change here, rebuild, every page updates)
  styles.css         shared stylesheet for every page
  pages/<slug>.html  the <main> inner sections for one page, using {{TOKENS}} for shared values
  pages.json         per-page metadata (title, sticky CTA, which embed scripts a page needs)

Output:
  dist/<slug>.html   full standalone page (header + body + footer + sticky + scripts), ready to preview
                     or paste into a GoHighLevel Custom HTML element.

Run: python3 church-site/build.py
"""
import html
import json
import pathlib
import re
import shutil

HERE = pathlib.Path(__file__).resolve().parent
CONFIG = json.loads((HERE / "site.config.json").read_text())
PAGES = json.loads((HERE / "pages.json").read_text())
DIST = HERE / "dist"
HOSTED = HERE / "hosted"
LOADERS = HERE / "loaders"
EMAIL_ASSETS = HERE / "email" / "assets"
SITE_IMAGES = HERE / "img"
OG_IMAGES = HERE / "og"
ASSETS_BASE = "https://assets.rockstarinfo.com/church"

FB_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.23.2 2.23.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z"/></svg>'
IG_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="5.2"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none"/></svg>'
YT_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23 12s0-3.2-.41-4.74a2.5 2.5 0 0 0-1.76-1.77C19.09 5.08 12 5.08 12 5.08s-7.09 0-9.03.41A2.5 2.5 0 0 0 1.2 7.26C.8 8.8.8 12 .8 12s0 3.2.41 4.74a2.5 2.5 0 0 0 1.76 1.77c1.94.41 9.03.41 9.03.41s7.09 0 9.03-.41a2.5 2.5 0 0 0 1.76-1.77C23 15.2 23 12 23 12zM9.75 15.02V8.98L15.5 12l-5.75 3.02z"/></svg>'
TT_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 5.82a4.28 4.28 0 0 1-1.06-2.82h-3.3v12.2a2.59 2.59 0 0 1-2.59 2.5 2.59 2.59 0 0 1 0-5.18c.27 0 .53.04.77.12V9.3a5.9 5.9 0 0 0-.77-.05 5.86 5.86 0 1 0 5.86 5.86V9.01a7.55 7.55 0 0 0 4.4 1.4V7.1a4.28 4.28 0 0 1-3.31-1.28z"/></svg>'


def tokens():
    c = CONFIG
    return {
        "{{SITE_URL}}": c["siteUrl"],
        "{{BRAND}}": c["brand"],
        "{{TAGLINE}}": c["tagline"],
        "{{SERVICE_TIME}}": c["serviceTime"],
        "{{SERVICE_TIME_ONLY}}": c["serviceTimeOnly"],
        "{{ADDRESS}}": c["addressDisplay"],
        "{{ADDRESS_SHORT}}": c["addressShort"],
        "{{MAP_URL}}": c["mapUrl"],
        "{{PHONE}}": c["phone"],
        "{{PHONE_TEL}}": c["phoneTel"],
        "{{EMAIL}}": c["email"],
        "{{GIVE_URL}}": c["giveUrl"],
        "{{MERCH_URL}}": c["merchUrl"],
        "{{FACEBOOK}}": c["social"]["facebook"],
        "{{INSTAGRAM}}": c["social"]["instagram"],
        "{{YOUTUBE}}": c["social"]["youtube"],
        "{{TIKTOK}}": c["social"]["tiktok"],
        "{{ASSETS}}": ASSETS_BASE,
        "{{MESSAGE_VIDEO_ID}}": c["latestMessage"]["videoId"],
        "{{MESSAGE_TITLE}}": html.escape(c["latestMessage"]["title"]),
        "{{PRAYER_MAP_API}}": c["prayerMapApi"],
    }


def fill(text):
    for k, v in tokens().items():
        text = text.replace(k, v)
    return text


def nav_link(item, indent="      "):
    """One menu link. "pill": true is the red pill button, "pill": "green" the green one."""
    ext = ' target="_blank" rel="noopener"' if item.get("external") else ""
    pill = item.get("pill")
    cls = f' class="nav-pill nav-pill--{pill}"' if isinstance(pill, str) else ' class="nav-pill"' if pill else ""
    return f'{indent}<a href="{item["href"]}"{cls}{ext}>{item["label"]}</a>'


def nav_item(item, index):
    """A top level menu item: a plain link, or a dropdown when it has "children"."""
    if not item.get("children"):
        return nav_link(item)
    menu_id = f"nav-menu-{index}"
    children = "\n".join(nav_link(child, "          ") for child in item["children"])
    return f'''      <div class="nav-group">
        <button type="button" class="nav-group__btn" aria-expanded="false" aria-controls="{menu_id}">{item["label"]}<span class="nav-group__caret" aria-hidden="true"></span></button>
        <div class="nav-group__menu" id="{menu_id}">
{children}
        </div>
      </div>'''


def mobile_item(item):
    """The phone menu lists every dropdown's links under a small heading."""
    if not item.get("children"):
        return nav_link(item, "  ")
    links = "\n".join(nav_link(child, "  ") for child in item["children"])
    return f'  <p class="mobile-nav__label">{item["label"]}</p>\n{links}'


def header():
    links = "\n".join(nav_item(i, n) for n, i in enumerate(CONFIG["menu"]))
    mobile = "\n".join(mobile_item(i) for i in CONFIG["menu"])
    return f'''<!-- HEADER -->
<header class="site-header">
  <div class="site-header__inner">
    <a href="{CONFIG['siteUrl']}" class="site-brand" aria-label="Church. home">Church.</a>

    <nav class="site-nav" aria-label="Main navigation">
{links}
    </nav>

    <button class="nav-toggle" aria-label="Toggle navigation" aria-expanded="false" aria-controls="mobile-menu" type="button">
      <span></span>
      <span></span>
      <span></span>
    </button>
  </div>

  <div id="mobile-menu" class="mobile-nav" aria-hidden="true">
{mobile}
  </div>
</header>'''


def banner():
    """Optional site-wide scrolling banner above the header, driven by "banner" in site.config.json.

    Remove the "banner" entry (or set it to null) to take it down. "endsAt" (ISO 8601) also hides it
    automatically in the hosted loader once that moment passes.
    """
    b = CONFIG.get("banner")
    if not b:
        return ""
    def item(repeat):
        hidden = ' aria-hidden="true"' if repeat else ""
        tab = ' tabindex="-1"' if repeat else ""
        return (
            f'    <span class="alert-banner__item"{hidden}><a href="{b["href"]}"{tab}>{b["text"]}</a>'
            '<span class="alert-banner__sep" aria-hidden="true">•</span></span>'
        )

    copies = "\n".join(item(i > 0) for i in range(16))
    return f'''<!-- SITE BANNER (site.config.json "banner") -->
<div class="alert-banner alert-banner--scroll" id="lcg-banner" role="region" aria-label="Announcement">
  <div class="alert-banner__track">
{copies}
  </div>
</div>'''


def footer_link(item):
    ext = ' target="_blank" rel="noopener"' if item.get("external") else ""
    return f'            <a href="{item["href"]}"{ext}>{item["label"]}</a>'


def footer():
    c = CONFIG
    quick = "\n".join(footer_link(i) for i in c["footerQuickLinks"])
    legal = "\n".join(
        f'        <p><a href="{i["href"]}">{i["label"]}</a></p>' for i in c["legal"]
    )
    s = c["social"]
    return f'''  <!-- FOOTER -->
  <footer class="site-footer">
    <div class="site-footer__inner">

      <div class="site-footer__top">
        <div class="site-footer__brand">
          <h2 class="site-footer__title">Church.</h2>
          <p class="site-footer__text">{c['tagline']}</p>
        </div>

        <div class="site-footer__cta">
          <a href="{c['siteUrl']}/contact-us#visit-info" class="btn btn-primary">Get Connected</a>
        </div>
      </div>

      <div class="site-footer__grid">
        <div class="site-footer__column">
          <p class="site-footer__label">Visit Us</p>
          <p class="site-footer__value">
            <a href="{c['mapUrl']}" target="_blank" rel="noopener">{c['addressDisplay']}</a>
          </p>
          <p class="site-footer__value">{c['serviceTime']}</p>
        </div>

        <div class="site-footer__column">
          <p class="site-footer__label">Contact</p>
          <p class="site-footer__value"><a href="tel:{c['phoneTel']}">{c['phone']}</a></p>
          <p class="site-footer__value"><a href="mailto:{c['email']}">{c['email']}</a></p>
        </div>

        <div class="site-footer__column">
          <p class="site-footer__label">Quick Links</p>
          <div class="site-footer__links">
{quick}
          </div>
        </div>

        <div class="site-footer__column">
          <p class="site-footer__label">Connect</p>
          <div class="site-footer__social">
            <a href="{s['facebook']}" target="_blank" rel="noopener" aria-label="Facebook">{FB_SVG}</a>
            <a href="{s['instagram']}" target="_blank" rel="noopener" aria-label="Instagram">{IG_SVG}</a>
            <a href="{s['youtube']}" target="_blank" rel="noopener" aria-label="YouTube">{YT_SVG}</a>
            <a href="{s['tiktok']}" target="_blank" rel="noopener" aria-label="TikTok">{TT_SVG}</a>
          </div>
          <div class="site-footer__links site-footer__links--give">
            <a href="{c['giveUrl']}" target="_blank" rel="noopener">Give Online</a>
          </div>
        </div>
      </div>

      <div class="site-footer__bottom">
        <p>© 2026 Church. All rights reserved.</p>
{legal}
        <p><a href="{c['siteUrl']}">localchurchgathering.com</a></p>
      </div>

    </div>
  </footer>'''


BOOKS = [
    ("For This Reason", "Mat & Dara Koenig", "https://images.leadconnectorhq.com/image/f_webp/q_80/r_1200/u_https%3A//assets.cdn.filesafe.space/vOKVK27hJRmtIEDt0rX1/media/66170b4e09955f35b2bb1add.jpeg"),
    ("Filled Book 1: Hopeless to Hope Filled", "Dara Koenig", "https://images.leadconnectorhq.com/image/f_webp/q_80/r_1200/u_https%3A//assets.cdn.filesafe.space/vOKVK27hJRmtIEDt0rX1/media/66170b4eff043e789bd7bb31.jpeg"),
    ("Filled Book 2: UnLoved to Unconditionally Loved", "Dara Koenig", "https://images.leadconnectorhq.com/image/f_webp/q_80/r_1200/u_https%3A//assets.cdn.filesafe.space/vOKVK27hJRmtIEDt0rX1/media/66170b4eb97918021004436f.jpeg"),
    ("Now I See", "Mat Koenig", "https://images.leadconnectorhq.com/image/f_webp/q_80/r_1200/u_https%3A//assets.cdn.filesafe.space/vOKVK27hJRmtIEDt0rX1/media/66170b4ec39a24fe8c464d6b.jpeg"),
    ("ManUP", "Mat Koenig", "https://images.leadconnectorhq.com/image/f_webp/q_80/r_1200/u_https%3A//assets.cdn.filesafe.space/vOKVK27hJRmtIEDt0rX1/media/66170b4edb7ee5fcd1cdaf54.jpeg"),
]


def page_url(meta):
    base = CONFIG["siteUrl"]
    return base + "/" if meta["path"] == "/" else base + meta["path"]


def org_node():
    c = CONFIG
    a = c["address"]
    return {
        "@type": "Church",
        "@id": c["siteUrl"] + "/#church",
        "name": c["seoName"],
        "alternateName": c["brand"],
        "url": c["siteUrl"] + "/",
        "description": "A relaxed, family-style church serving Smithville, Tennessee. Come as you are — Sundays at 10 AM. A place to breathe, belong, and grow.",
        "telephone": "+1-" + c["phone"],
        "email": c["email"],
        "image": c["image"],
        "address": {"@type": "PostalAddress", "streetAddress": a["street"], "addressLocality": a["locality"], "addressRegion": a["region"], "postalCode": a["postal"], "addressCountry": a["country"]},
        "geo": {"@type": "GeoCoordinates", "latitude": c["geo"]["lat"], "longitude": c["geo"]["lng"]},
        "hasMap": c["mapUrl"],
        "areaServed": {"@type": "City", "name": c["areaServed"]},
        "sameAs": [c["social"]["facebook"], c["social"]["instagram"], c["social"]["youtube"], c["social"]["tiktok"]],
        "openingHoursSpecification": [{"@type": "OpeningHoursSpecification", "dayOfWeek": "https://schema.org/Sunday", "opens": "10:00", "closes": "11:00"}],
        "founder": [{"@type": "Person", "name": f["name"], "jobTitle": f["jobTitle"]} for f in c["founders"]],
    }


def website_node():
    c = CONFIG
    return {"@type": "WebSite", "@id": c["siteUrl"] + "/#website", "url": c["siteUrl"] + "/", "name": c["seoName"], "publisher": {"@id": c["siteUrl"] + "/#church"}, "inLanguage": "en-US"}


def webpage_node(meta):
    url = page_url(meta)
    node = {"@type": meta.get("pageType", "WebPage"), "@id": url + "#webpage", "url": url, "name": meta.get("seoTitle", meta["title"]), "description": meta.get("description", ""), "isPartOf": {"@id": CONFIG["siteUrl"] + "/#website"}, "about": {"@id": CONFIG["siteUrl"] + "/#church"}, "inLanguage": "en-US", "breadcrumb": {"@id": url + "#breadcrumb"}}
    og = f"og-{meta['slug']}.png"
    if (OG_IMAGES / og).is_file():
        node["primaryImageOfPage"] = {"@type": "ImageObject", "url": f"{ASSETS_BASE}/og/{og}", "width": 1200, "height": 630}
    if meta["slug"] == "team":
        node["mainEntity"] = {"@id": url + "#team"}
    if meta["slug"] == "prayer-map":
        node["mainEntity"] = {"@id": url + "#map"}
        node["potentialAction"] = {"@id": url + "#pray"}
    return node


def breadcrumb_node(meta):
    url = page_url(meta)
    items = [{"@type": "ListItem", "position": 1, "name": "Home", "item": CONFIG["siteUrl"] + "/"}]
    if meta["path"] != "/":
        items.append({"@type": "ListItem", "position": 2, "name": meta["title"], "item": url})
    return {"@type": "BreadcrumbList", "@id": url + "#breadcrumb", "itemListElement": items}


def books_node():
    items = []
    for i, (name, author, img) in enumerate(BOOKS):
        items.append({"@type": "ListItem", "position": i + 1, "item": {"@type": "Book", "name": name, "author": {"@type": "Person", "name": author}, "image": img, "publisher": {"@id": CONFIG["siteUrl"] + "/#church"}}})
    return {"@type": "ItemList", "name": "Books by Mat & Dara Koenig", "itemListElement": items}


def event_node():
    c = CONFIG
    return {
        "@type": "Event",
        "@id": c["siteUrl"] + "/meal#event",
        "name": "Community Family Meal",
        "description": "A free community meal on the last Sunday of every month, right after the 10 AM gathering.",
        "eventSchedule": {"@type": "Schedule", "repeatFrequency": "P1M", "byDay": "https://schema.org/Sunday", "byMonthWeek": -1, "startTime": "11:15", "duration": "PT1H30M", "scheduleTimezone": "America/Chicago"},
        "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
        "eventStatus": "https://schema.org/EventScheduled",
        "location": {"@id": c["siteUrl"] + "/#church"},
        "organizer": {"@id": c["siteUrl"] + "/#church"},
        "image": c["image"],
        "isAccessibleForFree": True,
        "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD", "availability": "https://schema.org/InStock", "url": c["siteUrl"] + "/meal"},
    }


def person_node():
    c = CONFIG
    return {
        "@type": "Person",
        "@id": c["siteUrl"] + "/#mat-koenig",
        "name": "Mat Koenig",
        "jobTitle": "Pastor",
        "worksFor": {"@id": c["siteUrl"] + "/#church"},
        "image": c["image"],
        "url": c["siteUrl"] + "/pastor-mat",
    }


def team_nodes(meta):
    """Each person on the team page (`team` in site.config.json) as a Person, plus the list they belong to."""
    c = CONFIG
    url = page_url(meta)
    people = []
    for m in c["team"]:
        person = {
            "@type": "Person",
            "@id": c["siteUrl"] + "/#" + m["id"],
            "name": m["name"],
            "jobTitle": m["jobTitle"],
            "image": ASSETS_BASE + "/" + m["image"],
            "worksFor": {"@id": c["siteUrl"] + "/#church"},
            "memberOf": {"@id": c["siteUrl"] + "/#church"},
            "url": url,
        }
        if m["id"] == "mat-koenig":
            person["url"] = c["siteUrl"] + "/pastor-mat"
        people.append(person)
    team_list = {
        "@type": "ItemList",
        "@id": url + "#team",
        "name": "The Church. team",
        "numberOfItems": len(people),
        "itemListElement": [{"@type": "ListItem", "position": i + 1, "item": {"@id": p["@id"]}} for i, p in enumerate(people)],
    }
    return [*people, team_list]


def prayer_map_nodes(meta):
    """The live prayer map as a Map, plus the commit-to-pray action its form performs."""
    c = CONFIG
    url = page_url(meta)
    church = {"@id": c["siteUrl"] + "/#church"}
    image = f"{ASSETS_BASE}/og/og-{meta['slug']}.png"
    prayer_map = {
        "@type": "Map",
        "@id": url + "#map",
        "name": "Church. Prayer Map",
        "description": meta.get("description", ""),
        "url": url,
        "image": image,
        "spatialCoverage": {"@type": "Country", "name": "United States"},
        "about": [{"@type": "Thing", "name": name} for name in ("Prayer", "Intercessory prayer")],
        "keywords": "prayer map, pray for America, prayer commitment, intercessory prayer, Smithville TN church",
        "publisher": church,
        "creator": church,
        "isAccessibleForFree": True,
        "inLanguage": "en-US",
    }
    pray = {
        "@type": "JoinAction",
        "@id": url + "#pray",
        "name": "Claim a place to pray",
        "description": "Pick a state, county or city and commit to pray for it for a day, a week or a month.",
        "target": {"@type": "EntryPoint", "urlTemplate": url + "#pm-join", "actionPlatform": ["https://schema.org/DesktopWebPlatform", "https://schema.org/MobileWebPlatform"]},
        "object": {"@id": url + "#map"},
    }
    return [prayer_map, pray]


def schema_json(meta):
    graph = [org_node(), website_node(), webpage_node(meta), breadcrumb_node(meta)]
    if meta.get("schema") == "books":
        graph.append(books_node())
    if meta["slug"] == "meal":
        graph.append(event_node())
    if meta["slug"] == "pastor-mat":
        graph.append(person_node())
    if meta["slug"] == "team":
        graph.extend(team_nodes(meta))
    if meta["slug"] == "prayer-map":
        graph.extend(prayer_map_nodes(meta))
    data = {"@context": "https://schema.org", "@graph": graph}
    return json.dumps(data, indent=2, ensure_ascii=False)


def schema_block(meta):
    return '<script type="application/ld+json">\n' + schema_json(meta) + "\n</script>"


def sticky(meta):
    st = meta.get("sticky")
    if not st:
        return ""
    ext = ' target="_blank" rel="noopener"' if fill(st["href"]).startswith("http") else ""
    return f'''<!-- MOBILE STICKY CTA -->
<div class="sticky-cta">
  <div class="sticky-cta__info">
    <span class="sticky-cta__label">{st['label']}</span>
    <span class="sticky-cta__sub">{st['sub']}</span>
  </div>
  <a href="{st['href']}" class="btn btn-primary sticky-cta__btn"{ext}>{st['btn']}</a>
</div>'''


# Opens and closes the menu dropdowns on tap or click (hover opens them with a mouse), and closes them on Escape or a click elsewhere.
DROPDOWN_JS = (
    "function lcgDropdowns(root){var g=root.querySelectorAll('.nav-group');"
    "function shut(x){for(var i=0;i<g.length;i++)if(g[i]!==x){g[i].classList.remove('is-open');g[i].querySelector('.nav-group__btn').setAttribute('aria-expanded','false');}}"
    "for(var i=0;i<g.length;i++)(function(n){var b=n.querySelector('.nav-group__btn');b.addEventListener('click',function(e){e.stopPropagation();var o=n.classList.toggle('is-open');b.setAttribute('aria-expanded',o?'true':'false');shut(n);});})(g[i]);"
    "document.addEventListener('click',function(e){if(!e.target.closest||!e.target.closest('.nav-group'))shut(null);});"
    "document.addEventListener('keydown',function(e){if(e.key==='Escape')shut(null);});}"
)

MOBILE_MENU_JS = (
    "function lcgMobileMenu(root){var t=root.querySelector('.nav-toggle'),m=root.querySelector('.mobile-nav');if(!t||!m)return;"
    "var h=document.documentElement;"
    "function fit(){var hd=m.closest('header');if(hd&&hd.getBoundingClientRect().top<-1)hd.scrollIntoView();m.style.maxHeight=Math.max(120,window.innerHeight-Math.max(0,m.getBoundingClientRect().top)-12)+'px';}"
    "function hold(e){if(!m.contains(e.target))e.preventDefault();}"
    "function set(o){m.classList.toggle('is-open',o);t.setAttribute('aria-expanded',o?'true':'false');m.setAttribute('aria-hidden',o?'false':'true');"
    "h.classList.toggle('lcg-menu-open',o);"
    "if(o){fit();document.addEventListener('touchmove',hold,{passive:false});window.addEventListener('resize',fit);}"
    "else{document.removeEventListener('touchmove',hold);window.removeEventListener('resize',fit);}}"
    "t.addEventListener('click',function(){set(!m.classList.contains('is-open'));});"
    "m.addEventListener('click',function(e){if(e.target.closest('a'))set(false);});}"
)

NAV_SCRIPT = '''<script>
  ''' + DROPDOWN_JS + MOBILE_MENU_JS + '''
  document.addEventListener('DOMContentLoaded', function () {
    lcgMobileMenu(document)
    lcgDropdowns(document)
  })
</script>'''

FORM_EMBED = '<script src="https://link.localchurchgathering.com/js/form_embed.js"></script>'


def scripts(meta):
    out = []
    if meta.get("formEmbed"):
        out.append(FORM_EMBED)
    if meta.get("app"):
        out.append(f'<script src="{ASSETS_BASE}/{meta["app"]}?v={CONFIG["version"]}"></script>')
    out.append(NAV_SCRIPT)
    return "\n\n".join(out)


PREPEND_OPEN = "<!--PREPEND-->"
PREPEND_CLOSE = "<!--/PREPEND-->"


def read_body(meta):
    if not meta.get("file"):
        return "", ""
    body = (HERE / "pages" / meta["file"]).read_text().strip()
    prepend = ""
    if body.startswith(PREPEND_OPEN):
        _, rest = body.split(PREPEND_OPEN, 1)
        prepend, body = rest.split(PREPEND_CLOSE, 1)
        prepend, body = prepend.strip(), body.strip()
    return prepend, body


def stamp_comment(meta):
    return f'<!-- {CONFIG["seoName"]} ({CONFIG["brand"]}) — {meta["slug"]} — v{CONFIG["version"]} · updated {CONFIG["updated"]} -->'


def layout_parts(meta):
    """Markup pieces for a page's layout.

    "full" (default): the whole page. "top": banner, header and the page body, for the part of a
    GoHighLevel page above a native element such as the blog widget. "bottom": footer and sticky bar,
    for the part below it.
    """
    prepend, body = read_body(meta)
    layout = meta.get("layout", "full")
    if layout == "top":
        return [banner(), prepend, header(), "", '<main class="lcg-top">', "", body, "", "</main>"]
    if layout == "bottom":
        return ['<div class="lcg-bottom">', footer(), "</div>", "", sticky(meta)]
    return [banner(), prepend, header(), "", "<main>", "", body, "", footer(), "</main>", "", sticky(meta)]


def has_schema(meta):
    return bool(meta.get("file"))


def build_page(meta):
    """Full standalone page (dist/) — paste-the-whole-thing fallback / backup."""
    parts = [stamp_comment(meta), *layout_parts(meta), "", schema_block(meta) if has_schema(meta) else "", "", scripts(meta)]
    return fill("\n".join(p for p in parts if p != "") + "\n")


def visible_html(meta):
    """Markup only (no <script> tags) — what the hosted loader injects."""
    html = fill("\n".join(p for p in layout_parts(meta) if p != ""))
    return re.sub(r"<script\b[^>]*>.*?</script>", "", html, flags=re.S)


def banner_expiry():
    b = CONFIG.get("banner")
    if not b or not b.get("endsAt"):
        return ""
    return f"  if(Date.now()>=Date.parse({json.dumps(b['endsAt'])})){{var bn=document.getElementById('lcg-banner');if(bn){{bn.remove();}}}}\n"


def build_loader(meta):
    """The JS served at assets.rockstarinfo.com/church/<slug>.js — injects CSS + HTML + schema + embeds."""
    forms = "add('https://link.localchurchgathering.com/js/form_embed.js');" if meta.get("formEmbed") else ""
    app = f"add(A+'/{meta['app']}?v={CONFIG['version']}');" if meta.get("app") else ""
    return (
        f"/* {CONFIG['seoName']} — {meta['slug']} — v{CONFIG['version']} · {CONFIG['updated']} */\n"
        "(function(){\n"
        f"  var A='{ASSETS_BASE}';\n"
        f"  var mount=document.getElementById('{mount_id(meta)}');\n"
        + auto_mount(meta) +
        "  mount.innerHTML=" + json.dumps(visible_html(meta)) + ";\n"
        + banner_expiry() +
        "  // Stylesheet goes INSIDE the mount (body), not <head>: GoHighLevel manages\n"
        "  // and rewrites <head>, which drops a link injected there; body content persists.\n"
        f"  if(!document.getElementById('lcg-css')){{var l=document.createElement('link');l.id='lcg-css';l.rel='stylesheet';l.href=A+'/styles.css?v={CONFIG['version']}';mount.insertBefore(l,mount.firstChild);}}\n"
        "  var ld=" + json.dumps(schema_json(meta) if has_schema(meta) else "") + ";\n"
        "  if(ld){var s=document.createElement('script');s.type='application/ld+json';s.text=ld;document.head.appendChild(s);}\n"
        "  " + MOBILE_MENU_JS + "\n"
        "  lcgMobileMenu(mount);\n"
        "  " + DROPDOWN_JS + "\n"
        "  lcgDropdowns(mount);\n"
        "  function add(src){var e=document.createElement('script');e.src=src;e.async=true;document.body.appendChild(e);}\n"
        f"  {forms}{app}\n"
        "})();\n"
    )


def auto_mount(meta):
    """JS that handles a missing mount element.

    A "full" page stops. A "top" or "bottom" part creates its own mount at the start or end of
    <body>, so a GoHighLevel template with no room for a placeholder (the blog post template) only
    needs the script tag. It also marks <body> with lcg-auto so styles.css can hide the template's
    own header.
    """
    layout = meta.get("layout", "full")
    if layout == "full":
        return "  if(!mount){return;}\n"
    place = "document.body.insertBefore(mount,document.body.firstChild)" if layout == "top" else "document.body.appendChild(mount)"
    return (
        "  if(!mount){mount=document.createElement('div');mount.id=" + json.dumps(mount_id(meta)) + ";"
        + place + ";document.body.classList.add('lcg-auto');}\n"
    )


def mount_id(meta):
    """Element the loader fills. A "bottom" part gets its own id so it can share a page with a "top" part."""
    return "lcg-app-bottom" if meta.get("layout") == "bottom" else "lcg-app"


def loader_snippet(meta):
    return (
        f"<!-- {CONFIG['seoName']} — {meta['slug']} — paste once into this page's Custom HTML. Future updates are automatic. -->\n"
        f'<div id="{mount_id(meta)}"></div>\n'
        f'<script src="{ASSETS_BASE}/{meta["slug"]}.js"></script>\n'
    )


def main():
    for d in (DIST, HOSTED, LOADERS):
        d.mkdir(exist_ok=True)
    # Shared stylesheet served from the asset host.
    shutil.copyfile(HERE / "styles.css", HOSTED / "styles.css")
    # Images for campaign emails, served from the asset host at /church/email/.
    if EMAIL_ASSETS.is_dir():
        shutil.copytree(EMAIL_ASSETS, HOSTED / "email", dirs_exist_ok=True)
    # Site images (homepage photos), served from the asset host at /church/img/.
    if SITE_IMAGES.is_dir():
        shutil.copytree(SITE_IMAGES, HOSTED / "img", dirs_exist_ok=True)
    # Social share (OG) images, served from the asset host at /church/og/.
    if OG_IMAGES.is_dir():
        shutil.copytree(OG_IMAGES, HOSTED / "og", dirs_exist_ok=True)
    # Interactive page apps (the Prayer Map script and its state outlines), served at /church/<app>/.
    for app_dir in sorted({pathlib.PurePosixPath(meta["app"]).parent.as_posix() for meta in PAGES if meta.get("app")}):
        shutil.copytree(HERE / app_dir, HOSTED / app_dir, dirs_exist_ok=True)
    for meta in PAGES:
        (DIST / f"{meta['slug']}.html").write_text(build_page(meta))
        (HOSTED / f"{meta['slug']}.js").write_text(build_loader(meta))
        (LOADERS / f"{meta['slug']}.html").write_text(loader_snippet(meta))
        print(f"built {meta['slug']}: dist + hosted/{meta['slug']}.js + loader")
    print(f"done — {len(PAGES)} pages")


if __name__ == "__main__":
    main()
