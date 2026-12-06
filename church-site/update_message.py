#!/usr/bin/env python3
"""Point the homepage "This week's message" video at the newest message on YouTube.

Reads "latestMessage" in site.config.json. A video counts as a message when it is in the Messages
playlist (playlistId). Of those, the newest upload on the channel (channelId) wins, using the
channel's public RSS feed for upload dates. Playlist membership comes from the playlist's RSS feed
plus yt-dlp, when it is installed, so the result doesn't depend on the playlist's sort order.

Writes the new videoId and title to site.config.json and prints "changed" when it moved, else
"unchanged". Nothing is written when YouTube can't be read.

Run: python3 church-site/update_message.py
"""
import json
import pathlib
import shutil
import subprocess
import sys
import urllib.request
import xml.etree.ElementTree as ET

HERE = pathlib.Path(__file__).resolve().parent
CONFIG_PATH = HERE / "site.config.json"
FEED = "https://www.youtube.com/feeds/videos.xml?{}={}"
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
UA = {"User-Agent": "Mozilla/5.0 (church-site message updater)"}


def feed_entries(kind, ident):
    """[(videoId, title, published, link)] from a channel or playlist RSS feed, newest first."""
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


def playlist_ids_full(playlist_id):
    """Every video ID in the playlist via yt-dlp, or an empty set when yt-dlp isn't available."""
    if not shutil.which("yt-dlp"):
        return set()
    url = f"https://www.youtube.com/playlist?list={playlist_id}"
    run = subprocess.run(
        ["yt-dlp", "--flat-playlist", "--print", "id", "--no-warnings", url],
        capture_output=True, text=True, timeout=180,
    )
    if run.returncode != 0:
        print(f"yt-dlp failed: {run.stderr.strip()[:300]}", file=sys.stderr)
        return set()
    return {line.strip() for line in run.stdout.splitlines() if line.strip()}


def main():
    raw = CONFIG_PATH.read_text()
    config = json.loads(raw)
    msg = config["latestMessage"]

    try:
        channel = feed_entries("channel_id", msg["channelId"])
        playlist = feed_entries("playlist_id", msg["playlistId"])
    except Exception as err:  # network or feed format problem: keep the current video
        print(f"Couldn't read YouTube feeds: {err}", file=sys.stderr)
        print("unchanged")
        return 1

    full = playlist_ids_full(msg["playlistId"])
    in_playlist = {v for v, *_ in playlist} | full
    print(f"Messages playlist: {len(playlist)} in feed, {len(full)} from yt-dlp.", file=sys.stderr)
    for video_id, title, published, link in channel:
        tag = "short" if "/shorts/" in link else ("message" if video_id in in_playlist else "not in playlist")
        print(f"  {published[:10]}  {video_id}  [{tag}]  {title}", file=sys.stderr)

    candidates = [c for c in channel if c[0] in in_playlist and "/shorts/" not in c[3]]
    if not candidates:
        print("None of the channel's recent uploads are in the Messages playlist yet.", file=sys.stderr)
        print("unchanged")
        return 0

    video_id, title, published, _ = candidates[0]
    if video_id == msg["videoId"] and title == msg["title"]:
        print(f"Already showing {video_id} ({title}).", file=sys.stderr)
        print("unchanged")
        return 0

    old_id, old_title = msg["videoId"], msg["title"]
    new_raw = raw.replace(json.dumps(old_id), json.dumps(video_id), 1).replace(
        json.dumps(old_title, ensure_ascii=False), json.dumps(title, ensure_ascii=False), 1
    )
    if json.loads(new_raw)["latestMessage"] != {**msg, "videoId": video_id, "title": title}:
        raise SystemExit("Couldn't update latestMessage in site.config.json cleanly.")
    CONFIG_PATH.write_text(new_raw)
    print(f"Homepage message: {old_id} -> {video_id} ({title}, published {published}).", file=sys.stderr)
    print("changed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
