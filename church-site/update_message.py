#!/usr/bin/env python3
"""Point the homepage "This week's message" video at the newest message on YouTube.

Reads "latestMessage" in site.config.json. The newest full length upload (anything that isn't a
Short) on the channel (channelId) wins, using the channel's public RSS feed, but only when it was
published after "since": the publish time of the video now showing, or the time it was set by hand.
A video picked by hand (an unlisted edit, say) stays until a newer full length video goes up.

Writes the new videoId and title to site.config.json and prints "changed" when it moved, else
"unchanged". Nothing is written when YouTube can't be read.

Run: python3 church-site/update_message.py
"""
import json
import pathlib
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime

HERE = pathlib.Path(__file__).resolve().parent
CONFIG_PATH = HERE / "site.config.json"
FEED = "https://www.youtube.com/feeds/videos.xml?{}={}"
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
UA = {"User-Agent": "Mozilla/5.0 (church-site message updater)"}


def feed_entries(kind, ident):
    """[(videoId, title, published, link)] from a channel RSS feed, newest first."""
    req = urllib.request.Request(FEED.format(kind, ident), headers=UA)
    with urllib.request.urlopen(req, timeout=30) as resp:
        root = ET.fromstring(resp.read())
    out = []
    for e in root.findall("a:entry", NS):
        link = e.find("a:link", NS)
        out.append((
            e.findtext("yt:videoId", "", NS),
            e.findtext("a:title", "", NS).strip(),
            e.findtext("a:published", "", NS),
            link.get("href", "") if link is not None else "",
        ))
    return sorted(out, key=lambda x: x[2], reverse=True)


def main():
    raw = CONFIG_PATH.read_text()
    config = json.loads(raw)
    msg = config["latestMessage"]

    try:
        channel = feed_entries("channel_id", msg["channelId"])
    except Exception as err:  # network or feed format problem: keep the current video
        print(f"Couldn't read YouTube feeds: {err}", file=sys.stderr)
        print("unchanged")
        return 1

    for video_id, title, published, link in channel:
        tag = "short" if "/shorts/" in link else "full length"
        print(f"  {published[:10]}  {video_id}  [{tag}]  {title}", file=sys.stderr)

    candidates = [c for c in channel if "/shorts/" not in c[3]]
    if not candidates:
        print("No full length uploads in the channel's recent feed.", file=sys.stderr)
        print("unchanged")
        return 0

    video_id, title, published, _ = candidates[0]
    if video_id == msg["videoId"]:
        print(f"Already showing {video_id} ({msg['title']}).", file=sys.stderr)
        print("unchanged")
        return 0
    since = msg.get("since", "")
    if since and datetime.fromisoformat(published) <= datetime.fromisoformat(since):
        print(f"Keeping {msg['videoId']}: newest full length upload {video_id} isn't newer than {since}.", file=sys.stderr)
        print("unchanged")
        return 0

    old_id, old_title, old_since = msg["videoId"], msg["title"], msg.get("since")
    new_raw = raw.replace(json.dumps(old_id), json.dumps(video_id), 1).replace(
        json.dumps(old_title, ensure_ascii=False), json.dumps(title, ensure_ascii=False), 1
    )
    expected = {**msg, "videoId": video_id, "title": title}
    if old_since is not None:
        new_raw = new_raw.replace(json.dumps(old_since), json.dumps(published), 1)
        expected["since"] = published
    if json.loads(new_raw)["latestMessage"] != expected:
        raise SystemExit("Couldn't update latestMessage in site.config.json cleanly.")
    CONFIG_PATH.write_text(new_raw)
    print(f"Homepage message: {old_id} -> {video_id} ({title}, published {published}).", file=sys.stderr)
    print("changed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
