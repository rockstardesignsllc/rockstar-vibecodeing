"""Render a week of Rockstar social posts and write the Social Planner manifest.

Usage: python3 social-engine/build.py 2026-12-07
Reads weeks/<date>.py, renders 4 slides per idea (1080x1350 JPEG), a TikTok slideshow
video (1080x1920 MP4) for each brand-page idea, and out/<date>/manifest.json.
"""
import html, importlib.util, json, os, subprocess, sys
from datetime import date, datetime, timedelta, timezone
from urllib.parse import urlencode

HERE = os.path.dirname(os.path.abspath(__file__))
ASSET_BASE = "https://assets.rockstarinfo.com/social"
CENTRAL = timezone(timedelta(hours=-6))  # America/Chicago, CST (no DST inside Dec-Mar 7)

ACCOUNTS = {
    "li_personal": "6357dc6d79e772342ddeafcd_hrsRmtnUmvqCKm3d01tx_i6QmXjmqH3_profile",
    "li_page": "64bfe3efd91eb03fc53f5d57_hrsRmtnUmvqCKm3d01tx_96277639_page",
    "instagram": "64bee2add91eb0287b3f4bb3_hrsRmtnUmvqCKm3d01tx_17841461243444154",
    "tiktok": "660ac88707018770918851a1_hrsRmtnUmvqCKm3d01tx_000A5WmrOHEoSzJ5cMVwy71anlxeGA2XuF_business",
}
# Central time per slot. Instagram carries the personal ideas, TikTok the brand-page ideas.
TIMES = {
    "li_personal": {1: (7, 0), 2: (12, 0), 3: (17, 0)},
    "li_page": {1: (8, 30), 2: (13, 30), 3: (18, 30)},
    "instagram": {1: (9, 0), 2: (14, 0), 3: (19, 0)},
    "tiktok": {1: (8, 0), 2: (15, 0), 3: (18, 0)},
}
BRANDS = {
    "dealers": dict(url="AIforDealers.com", home="https://aifordealers.com/"),
    "powersports": dict(url="AIforPowersports.com", home="https://aiforpowersports.com/"),
    "texting": dict(url="RockstarTexting.app", home="https://rockstartexting.app/"),
    "hub": dict(url="RockstarInfo.com", home="https://rockstarinfo.com/"),
}

def landing(idea):
    t = idea["text"].lower()
    first = t.split("\n", 1)[0]
    if "ai audit" in t:
        return "https://aiaudit.rockstarinfo.com/"
    if "call coach" in t:
        return {"dealers": "https://aifordealers.com/automotive-call-coaching",
                "powersports": "https://aiforpowersports.com/powersports-call-coaching"}[idea["brand"]]
    if "text our ai" in t:
        return "https://aifordealers.com/rockstar-ai-text-message-demo"
    if first.startswith("rockstarai reception"):
        return "https://aifordealers.com/rockstarai-reception"
    if "bdc" in first and idea["brand"] == "dealers":
        return "https://aifordealers.com/rockstarai-bdc"
    return BRANDS[idea["brand"]]["home"]

def pdf_title(idea):
    kind, *args = idea["slides"][0]
    if kind in ("S", "C", "R", "K", "A"):
        t = html.unescape(args[1]).replace("<em>", "").replace("</em>", "")
    else:
        t = idea["text"].split("\n", 1)[0]
    return t[:100]

def tracked(url, source, campaign, content):
    q = urlencode(dict(utm_source=source, utm_medium="social_organic", utm_campaign=campaign, utm_content=content))
    return f"{url}{'&' if '?' in url else '?'}{q}"

CSS = open(os.path.join(HERE, "style.css")).read()

def slide_html(kind, args, brand_url, idx, total, theme):
    eye = f'<div class="eye">{args[0]}</div>' if args[0] else ""
    if kind == "S":
        _, h, sub = args
        body = f'{eye}<div class="h">{h}</div>' + (f'<div class="sub">{sub}</div>' if sub else "")
    elif kind == "N":
        _, num, sub = args
        vis = len(html.unescape(num))
        body = f'{eye}<div class="num" style="font-size:{300 if vis <= 4 else 190}px">{num}</div><div class="sub">{sub}</div>'
    elif kind == "C":
        _, h, msgs, sub = args
        bubbles = "".join(f'<div class="bub {w}">{html.escape(m)}</div>' for w, m in msgs)
        body = f'{eye}<div class="h sm">{h}</div><div class="chat">{bubbles}</div>' + (f'<div class="sub sm">{sub}</div>' if sub else "")
    elif kind == "R":
        _, h, rows, tot, sub = args
        r = "".join(f'<div class="row"><span>{html.escape(a)}</span><span>{html.escape(b)}</span></div>' for a, b in rows)
        r += f'<div class="row tot"><span>{html.escape(tot[0])}</span><span class="x">{html.escape(tot[1])}</span></div>'
        body = f'{eye}<div class="h sm">{h}</div><div class="card">{r}</div>' + (f'<div class="sub sm">{sub}</div>' if sub else "")
    elif kind == "K":
        _, h = args
        lines = "".join(f'<div class="l" style="width:{w}%"></div>' for w in (100, 82, 100, 66, 100, 74))
        body = (f'{eye}<div class="h sm">{h}</div><div class="docwrap"><div class="doc"><div class="t">SOFTWARE AGREEMENT</div>'
                f'<div class="terms">Term: 36 months &middot; Auto-renews &middot; Early exit fee applies</div>{lines}<div class="stamp">NOPE</div></div></div>')
    elif kind == "A":
        _, h, sub, pill = args
        pill = brand_url if pill == "Link in bio" else pill
        body = f'{eye}<div class="h">{h}</div>' + (f'<div class="sub">{sub}</div>' if sub else "") + f'<div class="pillrow"><span class="pill">{pill}</span></div>'
    else:
        raise ValueError(kind)
    logo = "black" if theme == "light" else "white"
    dots = "".join(f'<i class="{"on" if k == idx else ""}"></i>' for k in range(total))
    return (f'<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body class="{theme}">'
            f'<div class="wrap"><div class="grow"></div>{body}<div class="grow"></div>'
            f'<div class="foot"><img src="{HERE}/logo-{logo}.png"><div class="dots">{dots}</div><span class="url">{brand_url}</span></div></div></body></html>')

def theme_for(kind, idx, total):
    if idx == total - 1:
        return "red"
    if kind in ("C", "R") and idx == 1:
        return "light"
    return "dark"

def main(week):
    spec = importlib.util.spec_from_file_location("week", os.path.join(HERE, "weeks", f"{week}.py"))
    mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
    monday = date.fromisoformat(week)
    out = os.path.join(HERE, "out", week); build = os.path.join(out, "_html")
    os.makedirs(build, exist_ok=True)
    jobs, posts, ideas = [], [], []
    for n, idea in enumerate(mod.IDEAS):
        day = monday + timedelta(days=idea["day"])
        iid = f"d{idea['day'] + 1:02d}-s{idea['slot']}-{'li' if idea['acct'] == 'personal' else 'pg'}-{idea['brand']}"
        brand_url = BRANDS[idea["brand"]]["url"]
        files = []
        for k, sl in enumerate(idea["slides"]):
            p = os.path.join(build, f"{iid}-s{k + 1}.html")
            open(p, "w").write(slide_html(sl[0], sl[1:], brand_url, k, len(idea["slides"]), theme_for(sl[0], k, len(idea["slides"]))))
            jobs.append(dict(html=p, out=f"_png/{iid}-s{k + 1}.png", w=1080, h=1350))
            files.append(f"{iid}-s{k + 1}.jpg")
        land = landing(idea)
        li_acct = "li_personal" if idea["acct"] == "personal" else "li_page"
        cross = "instagram" if idea["acct"] == "personal" else "tiktok"
        camp = f"rs90_{idea['brand']}"
        media = [dict(url=f"{ASSET_BASE}/{week}/{f}", type="image/jpeg") for f in files]
        def when(acct):
            h, m = idea.get("at") if acct.startswith("li") and idea.get("at") else TIMES[acct][idea["slot"]]
            return datetime(day.year, day.month, day.day, h, m, tzinfo=CENTRAL).astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")
        li_post = dict(id=f"{iid}", account=li_acct, accountIds=[ACCOUNTS[li_acct]], scheduleDate=when(li_acct),
                       summary=idea["text"], type="post")
        if idea.get("link", True):
            li_post["followUpComment"] = f"Link: {tracked(land, 'linkedin', camp, iid)}"
        if idea["acct"] == "personal":
            li_post["media"] = media
            li_post["linkedinPostDetails"] = dict(postAsPdf=True, pdfTitle=pdf_title(idea))
        else:
            li_post["media"] = media[:1]
        posts.append(li_post)
        if not idea.get("cross", True):
            cross = None
        xid = f"{iid}-{'ig' if cross == 'instagram' else 'tt'}"
        bio = tracked(BRANDS[idea['brand']]['home'], cross, camp, xid)
        if cross == "instagram":
            posts.append(dict(id=xid, account="instagram", accountIds=[ACCOUNTS["instagram"]], scheduleDate=when("instagram"),
                              summary=idea["caption"], type="post", media=media, instagramPostDetails=dict(type="post"), bioLink=bio))
        elif cross == "tiktok":
            posts.append(dict(id=xid, account="tiktok", accountIds=[ACCOUNTS["tiktok"]], scheduleDate=when("tiktok"),
                              summary=idea["caption"], type="post",
                              media=[dict(url=f"{ASSET_BASE}/{week}/{iid}.mp4", type="video/mp4")],
                              tiktokPostDetails=dict(privacyLevel="PUBLIC_TO_EVERYONE", enableComment=True, enableDuet=False, enableStitch=True),
                              bioLink=bio))
        ideas.append(dict(id=iid, brand=idea["brand"], acct=idea["acct"], date=day.isoformat(), slot=idea["slot"], files=files,
                          video=f"{iid}.mp4" if cross == "tiktok" else None, landing=land))
    json.dump(jobs, open(os.path.join(build, "jobs.json"), "w"))
    subprocess.run(["node", os.path.join(HERE, "shoot.cjs"), os.path.join(build, "jobs.json"), out], check=True)
    from PIL import Image
    for j in jobs:
        png = os.path.join(out, j["out"])
        Image.open(png).convert("RGB").save(os.path.join(out, os.path.basename(png)[:-4] + ".jpg"), quality=84, optimize=True)
    for i in ideas:
        if not i["video"]:
            continue
        lst = os.path.join(build, f"{i['id']}.txt")
        with open(lst, "w") as f:
            for fn in i["files"]:
                f.write(f"file '{os.path.join(out, fn)}'\nduration 3\n")
            f.write(f"file '{os.path.join(out, i['files'][-1])}'\n")
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst,
                        "-vf", "scale=1080:1350,pad=1080:1920:0:285:color=0x0b0b0d,format=yuv420p,fps=30",
                        "-c:v", "libx264", "-crf", "26", "-movflags", "+faststart", os.path.join(out, i["video"])], check=True)
    json.dump(dict(week=week, theme=mod.THEME, ideas=ideas, posts=posts), open(os.path.join(out, "manifest.json"), "w"), indent=1)
    print(f"{len(ideas)} ideas, {len(posts)} posts -> {out}")

if __name__ == "__main__":
    main(sys.argv[1])
