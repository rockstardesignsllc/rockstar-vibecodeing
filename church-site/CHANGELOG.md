# Changelog — church-site

The current version and date are also stamped at the top of every built page in
`dist/` and at the top of `styles.css`.

## v2.41 — 2026-12-30
- Prayer Map: removed "Ladies Prayer Night" from the signup form. Existing pins that already have it still show on the map. The event page itself is unchanged.

## v2.40 — 2026-12-30
- Menu: removed "Ladies Prayer Night" from the Prayer dropdown. Prayer still opens Prayer Map. The event page itself is unchanged.

## v2.39 — 2026-12-30
- Removed the site wide "Ladies Prayer Night: Register Here" scrolling banner. The Prayer menu still links to the event page.

## v2.38 — 2026-12-28
- Homepage message video: hand picked `kbNiBPFn_xE` ("Why the First Christmas Wasn't Pretty | The Truth About Jesus' Birth"). It stays until a newer full length upload.

## v2.37 — 2026-12-28
- Menu: removed the red "Giving Tree" button now that Christmas is over. The /arise-christmas-2026 page itself is unchanged.
- Removed the white gap above the scrolling banner and along the page sides (GoHighLevel wrapper padding).

## v2.36 — 2026-12-28
- Homepage message video: hand picked `Ch5v8IkeVPw` ("With Glad and Sincere Hearts") in place of the Dec 27 video, which had audio trouble. It stays until a newer full length upload.

## v2.35 — 2026-12-26
- Prayer Map: Ladies Prayer Night pins show on the map now instead of waiting for Dec 29, and stay up until 6 AM Dec 30. Needs Prayer Map Worker v1.4.

## v2.34 — 2026-12-26
- Email images: two Christmas Gathering invite headers in `email/assets/` (`christmas-invite-family.png`, `christmas-invite-guest.png`).

## v2.33 — 2026-12-21
- Homepage: new gold "Christmas Gathering" strip under the hero buttons (Sunday Dec 27 at 10 AM) linking to Plan a visit.
- Homepage: Acts 2:42 now uses the NLT (verse strips, "Sharing in meals" pillar, citation).
- Homepage: hero button and Listen section now say "Latest message", "10:15 AM" spacing, removed the comma in the hero paragraph and the old commented out September banner.

## v2.32 — 2026-12-21
- Homepage hero paragraph now reads "Church is a place to slow down, and experience community the way Jesus wanted it to be."

## v2.31 — 2026-12-21
- Homepage hero button now reads "Watch this week's message" and scrolls to the Listen section. Listen intro now explains the live stream Sundays at 10:15AM.

## v2.30 — 2026-12-20
- Homepage message video is now "Devoted: Nobody Stands Alone (Week 8, Series Finale)", hand picked from the Dec 20 gathering.

## v2.29 — 2026-12-19
- Hosted the God So Loved Christmas gathering social images (4:5) and TikTok videos (9:16) at /church/email/social/god-so-loved/ for Social Planner.

## v2.28 — 2026-12-18
- Fix: on iPhone, opening the mobile menu made the header vanish and froze page scrolling. Removed the page scroll lock. The menu now just scrolls inside itself (sized to the screen) and the page behaves normally.

## v2.27 — 2026-12-17
- Mobile menu: when open, the menu itself scrolls (sized to the screen) and the page behind it is locked, including on iPhone Safari. Tapping a link closes it.
- Prayer Map: the page stays at the very top on arrival; the top reset now also repeats for the first few seconds while the map loads, unless the visitor has already started scrolling.

## v2.26 — 2026-12-17
- Prayer Map: ticking Ladies Prayer Night on the form now shows a required ZIP code box (5 mile community pin) and hides the place, length and reminder choices, with a note that the pin appears on the map the night of Dec 29. Needs Prayer Map Worker v1.3.

## v2.25 — 2026-12-17
- Prayer Map: the thank you after tapping "I prayed today" now names what they prayed for and where ("Thanks for praying for healing and schools over Sparta, TN today!"), for every place they're covering.

## v2.24 — 2026-12-16
- Prayer Map prayer tracking (with Prayer Map Worker v1.2):
  - The "I prayed today" button in the reminder email lands on the map with a gold thank you ("That's day 3 of 7 over Sparta, TN").
  - Pin popups and Past prayers show days prayed ("prayed 3 days so far", "prayed 6 of 7 days").
  - "Last month" blurb in the hero, updated by itself on the 1st ("In December, 42 people prayed 186 times over 31 places in 12 states."). Hidden until a finished month has prayer on it.
  - "Want to pray again?" links from the wrap up email open the form filled in with the same place, focus and length.

## v2.23 — 2026-12-14
- New menu (Mat approved): About ▾ (Meet the Team, What We Believe, Meet with Pastor Mat, Generosity, Resources), Gather ▾ (Plan Your Visit, Community Meal), Prayer ▾ (Prayer Map, Ladies Prayer Night), Watch ▾ (Messages, Worship Lyrics, Blog, Social Media), Connect, then two pills: red "Giving Tree" (was ARISE, same link) and green "GIVE" (Tithe.ly form, new tab). Home is the Church. logo. Church Merch stays in the footer.
- Menu items with `children` in `site.config.json` render as dropdowns (hover or tap to open, Escape or a tap elsewhere closes). On phones each dropdown's links are listed under a small heading. `"pill": "green"` makes a green pill.
- Footer quick links add Prayer Map and Community Meal.

## v2.22 — 2026-12-14
- Prayer Map on phones: once the map is zoomed in (by + or by tapping a state), one finger drags the map around instead of scrolling the page. Zoomed all the way out, the page scrolls as usual.

## v2.21 — 2026-12-14
- Prayer Map page always opens at the top instead of the browser putting a reloaded page back down at the form.

## v2.20 — 2026-12-14
- Prayer Map round 2 (with Prayer Map Worker v1.1):
  - Smaller 🙏 pins, one per person. People praying over the same place spread out around it, so ten people over Sparta show as ten pins across Sparta. Pins only merge into a numbered pin when they'd overlap on screen.
  - Zoom buttons (+, −, USA) on the map, drag to move around, pinch to zoom on phones, ctrl or cmd + scroll on a computer. Zooms in close enough to see a single town. County lines show inside the state you zoom into (`prayer-map/counties/XX.json`).
  - New "My community" choice: type a ZIP code and the pin covers a 5 mile circle around it, drawn on the map.
  - The map shows initials only ("MK").
  - "Ladies Prayer Night" disappears from the form at 7 AM Central on Dec 30 2026. Pins that already have it keep it.

## v2.19 — 2026-12-14
- Prayer Map share image `og/og-prayer-map.png`: collage look with torn strip headline, the US map taped on a navy board with 🙏 pins, and PRAY ransom letters. Source HTML in project files `prayer-map/og/`.
- Prayer Map schema: the page's `mainEntity` is a `Map` (United States, published by the church) and its `potentialAction` is a `JoinAction` pointing at the signup form (`#pm-join`). `primaryImageOfPage` picks up the new share image.

## v2.18 — 2026-12-14
- New Prayer Map page (`/prayer-map`), not in the menu yet. Torn strip hero with live counts, a navy board holding the live US map (tap a state to zoom, tap a 🙏 to see who's praying, nearby pins merge into one numbered pin, Past prayers in the bottom right corner) and the signup form. The map and form run from `prayer-map/app.js` and talk to the Prayer Map Worker (`prayerMapApi` in `site.config.json`, see `prayer-map/README.md`).
- `pages.json` takes an optional `app`: a script the page's loader adds, published from its folder (here `prayer-map/`) to the asset host.
- New `{{PRAYER_MAP_API}}` token.

## v2.17 — 2026-12-14
- Email image: `email/assets/gas-giveaway.gif`, the animated 12/20 gas giveaway announcement (600px wide) for the Dec 14 teaser email, served at `/church/email/gas-giveaway.gif`.

## v2.16 — 2026-12-14
- Team page: Brian and Gerianne Cygan share one row like the other couples. David "Bubba" Holley moves to the bottom, after the Core Team couples. Share image and schema follow the new order.

## v2.15 — 2026-12-14
- Team page: Chris and Heather Young now share one row, with a photo of the two of them and two candids tucked in. Heather added to the team schema and the share image collage.

## v2.14 — 2026-12-14
- Team page share image (`og/og-team.png`) now shows every team photo in the collage, so everyone is on it.

## v2.13 — 2026-12-14
- Team page schema: the page is an `AboutPage` whose main entity is an `ItemList` of every team member, each a `Person` with name, role (`jobTitle`), photo and a link to the church (`worksFor`, `memberOf`). The roster lives once in `team` in `site.config.json`. Mat keeps the same `#mat-koenig` id as on the Pastor Mat page.
- Every page with a share image now names it in its schema as `primaryImageOfPage`.
- `pages.json` takes an optional `pageType` for the page's schema type.

## v2.12 — 2026-12-14
- New Meet the Team page (`/team`) so people can spot who "talk to someone from the team" means on Sundays. Torn strip hero with TEAM in ransom letters and "Got questions? Look for these familiar faces." Then a big featured row for each person or couple (Pastor Mat and Dara first), alternating sides: a large taped color photo with black and white candids tucked over the corners, their name on a torn strip and their roles in typewriter.
- "Team" added to the top menu and the footer quick links.
- Dara Koenig is listed as Prayer Team Leader (Mat is the Pastor): team page, homepage photo alt text and the site schema (`founders` in `site.config.json`).
- New share image `og/og-team.png`.
- Team photos live in `img/team/` (candids in `img/team/candid/`). New `team-feature` styles in `styles.css`.

## v2.11 — 2026-12-13
- Homepage message video now shows the Dec 13 live stream, "With Glad and Sincere Hearts" (`Ch5v8IkeVPw`), hand picked while the gathering is live.

## v2.10 — 2026-12-11
- Every give button now opens the Tithe.ly giving form (`https://give.tithe.ly/?formId=ca8c0148-e82a-456b-8e2a-881fe784d872`) in a new tab: the footer "Give Online" link on every page, both "Give Online" buttons and the Give button on the Generosity page, and the Generosity mobile sticky bar. `giveUrl` in `site.config.json` now holds the Tithe.ly form, so `{{GIVE_URL}}` points there.
- The Generosity page's Give button is a plain link instead of the Tithe.ly `give.js` popup, which stopped opening once the page was injected by the hosted loader. The loader no longer pulls in `give.js`.
- Sticky bar buttons with an external link open in a new tab.

## v2.9 — 2026-12-07
- Homepage: hand drawn arrows lead the eye from the hero down to the Devoted section. A red looping arrow under the hero buttons with a typewriter note "here's what drives us" (links to `#devoted`, draws itself in on load, static with reduced motion) and a small gold squiggle under the visit card. Desktop only. Hero and Devoted sections now clip only sideways so the arrows can cross between them, and the Devoted section sits a little higher.

## v2.8 — 2026-12-07
- Homepage: new Acts 2:42 "Devoted" section right after the hero, the verse that drives Church. A torn paper board with DEVOTED and Acts 2:42 in ransom letters and the four pillars (the apostles' teaching, fellowship, breaking of bread, prayer) as cream, red, gold and blue torn strips, beside a short intro and four taped pillar cards. Stacks to one column on phones.
- `styles.css`: new `--blue` (#3c5a8c, from the Devoted apparel art) with `cut-strip--blue`, and a typewriter `cut-strip--white`.

## v2.7 — 2026-12-06
- Growing Faith blog home (`/blog-site`) in the collage look: new `blog-site` loader (same hero as `/blog`, its own page schema) above the signup box, `blog-footer` below the post grid. The signup box is a navy torn edge panel with a gold title and button, and the post grid gets taped paper cards, black and white photos and a torn strip heading.
- New share image `og/og-blog-site.png`.

## v2.6 — 2026-12-06
- Blog in the collage look. `/blog` now uses hosted loaders like every other page: `blog` (header plus a torn paper strip hero) above the GoHighLevel blog widget and `blog-footer` below it. Blog posts get the same header and footer from `blog-header` and `blog-footer` in the GoHighLevel blog post template.
- New page layouts in `pages.json`: `"layout": "top"` (banner, header and page body) and `"layout": "bottom"` (footer and sticky bar), for GoHighLevel pages with a native element in the middle. When their placeholder is missing, these loaders add it to the start or end of `<body>` and mark the page `lcg-auto`, which hides the template's own menu.
- `styles.css`: blog widget cards on white paper with tape, black and white photos, newsprint titles and typewriter dates. Posts sit on a taped paper card with a black strip title.
- New share image `og/og-blog.png`.

## v2.5 — 2026-12-06
- Homepage message video set by hand to the edited upload of "House to House" (`_DM8UjIu8qY`).
- New `latestMessage.since`: the weekly updater only switches to a full length upload published after it, so a hand picked video stays until next week's message goes up.

## v2.4 — 2026-12-06
- Every page now has the cut paper collage look. Shared pieces restyled once in `styles.css`: paper background, square corners everywhere, newsprint (Old Standard TT) headings, typewriter (Special Elite) card titles and tags, square Oswald buttons with an offset red shadow (`btn-primary`, `btn-secondary`, new `btn-gold`), masking tape on paper cards, slight card tilts, navy torn edge CTA bands with gold labels, and a tilted ARISE pill. Old `cut-btn` classes folded into `.btn`.
- Page hero titles on Beliefs, Contact, Social, Messages, Pastor Mat, Resources, Generosity and Meal are built from torn paper strips (`h1.cut-title`).
- New collage share images for every page in `og/` (1200x630).

## v2.3 — 2026-12-06
- Home page: new photo of Mat and Dara in the pastors section (`img/mat-dara.jpg`), shown square.

## v2.2 — 2026-12-06
- Homepage message video now follows the newest full length upload on the channel (Shorts skipped), not the Messages playlist. Set to today's "House to House".

## v2.1 — 2026-12-06
- New homepage share image (`og/og-home.png`, 1200x630) in the cut paper collage look. Share images in `og/` now also publish to `assets.rockstarinfo.com/church/og/`.

## v2.0 — 2026-12-06
- Home page redesign: the cut paper collage look from the worship slides and invitation slide. Torn paper headline strips, taped black and white photos of the gathering, ransom letter accents on one word per section, a framed "Plan your first visit" card with the service time up top, a dark navy message band with gold, and taped "What to expect" cards. Clean, readable body text and buttons stay.
- New shared collage pieces in `styles.css` (`cut-strip`, `cut-ransom`, `cut-photo`, `cut-card`, `cut-btn`, `cut-tape`) for other pages to reuse. Fonts: Old Standard TT, Special Elite and Oswald from Google Fonts. Removed the old home only styles.
- The homepage message video now updates itself: `latestMessage` in `site.config.json`, kept current by `update_message.py` and the "Church homepage message video" workflow (newest upload in the Messages playlist).
- Site photos live in `img/` and publish to `assets.rockstarinfo.com/church/img/`.

## v1.11 — 2026-12-03
- Menu: added a red "ARISE" pill button at the end of the top menu (desktop and mobile, every page) linking to the Arise Christmas 2026 giving tree page. Menu items can now set `"pill": true` in `site.config.json` to render as a pill.

## v1.10 — 2026-12-01
- Home page: updated the weekly message video.

## v1.9 — 2026-12-01
- Campaign email assets: added `email/assets/arise-giving-tree.jpg`, the Arise Christmas Giving Tree banner (1200x600) for the top of the "A Praying Community" follow up email. It links to the Arise Christmas 2026 page.

## v1.8 — 2026-12-01
- Campaign email assets: added `email/assets/prayer-night.jpg` (Ladies Prayer Night graphic, 1200x675) for the "A Praying Community" follow up email and blog post.

## v1.7 — 2026-11-29
- Campaign email assets: `email/assets/` is now published to `assets.rockstarinfo.com/church/email/` on every build, so emails can load images from a public URL.
- Added `email/prayer-night-footer.html`, a 600px email footer banner for Ladies Prayer Night (table layout, inline styles, stacks on phones) for the GoHighLevel email builder. Uses `email/assets/church-logo-white.png`.

## v1.6 — 2026-11-29
- Site wide scrolling banner above the header on every page, driven by `banner` in `site.config.json` (text, link, `endsAt`). Delete that entry and rebuild to take it down. The hosted loader also hides it on its own once `endsAt` passes.
- Banner live now: "Ladies Prayer Night: Register Here", linking to the event registration page, ending 2026-12-30 7 AM Central.

## v1.5 — 2026-11-25
- Home page: updated the weekly message video.

## v1.4 — 2026-11-16
- Home page: updated the weekly message video.

## v1.3 — 2026-11-10
- Home page: updated the weekly message video.

## v1.2 — 2026-11-06
- Fix: the loader now injects the stylesheet **inside the page body** instead of `<head>`. GoHighLevel rewrites `<head>` and was dropping the injected stylesheet link, so pages loaded their content but unstyled. CSS now persists.

## v1.1 — 2026-11-03
- Step 2 live-update pipeline: build now emits `hosted/` (shared CSS + one JS loader per page) and `loaders/` (the one-time GoHighLevel snippet).
- Added `.github/workflows/church-publish.yml` — publishes `hosted/` to `church/` on the `site-assets` branch (Cloudflare → assets.rockstarinfo.com/church/) on every change to `main`.
- After the one-time loader paste per page, all future content/CSS/schema/SEO changes go live with no re-paste.

## v1.0 — 2026-11-03
- Added `Event` schema to the Meal page (free monthly community meal) and `Person` schema (Pastor Mat) to the booking page.
- Every built page and the stylesheet now carry a version + "updated" date stamp at the top (driven by `version`/`updated` in `site.config.json`).
- Resources page: added a note by the books directing people to the Contact page for info on getting a copy.

## v0.5 — 2026-11-03
- Added Schema.org JSON-LD to every page (Church, WebSite, WebPage, BreadcrumbList; Resources adds a Book ItemList), generated from config.
- Church schema uses the real postal address + geo for maps accuracy, with areaServed = Smithville, TN for marketing.
- `pages.json` now also holds each page's SEO title/description/path (single source for SEO + schema).

## v0.4 — 2026-11-03
- Added per-page social sharing (OG) images for all 11 pages in `og/` (1200x630).
- Added `SEO.md`: SEO title + meta description + share image for every page, with location messaging focused on Smithville, TN.

## v0.3 — 2026-11-02
- Migrated the remaining pages: resources, generosity, meal, privacy-policy, terms-of-service. All eleven pages build from the shared config.
- Folded each page's own CSS into the shared `styles.css` (page-specific layout only; shared chrome reused).
- Meal page cleaned for the location move ("Right after the 10 AM gathering"); "Plan Your Visit" → "Get Connected".
- Added `serviceTimeOnly` ("10 AM") for inline time phrasing.

## v0.2 — 2026-11-02
- Migrated home, contact-us, social, past-sermons, and the Pastor Mat booking page.
- Location move to 273 Dry Creek Rd: removed park / cookout / summertime references; the gathering is indoors.
- Home "What to Expect": removed the splash-pad and Greenbrook parking cards; rewrote "Come as you are". All service times 10 AM.
- Added a seasonal home banner, kept commented/hidden by default.

## v0.1 — 2026-11-02
- Initial version-controlled setup for the localchurchgathering.com site.
- Config-driven build (`site.config.json` + `build.py`): shared header, footer, menu, address, and service time in one place, assembled into full pages in `dist/`.
- Shared `styles.css` covering all page layouts.
- Standardized top menu; Family Meal kept as a seasonal page (out of menu/footer).
- Footer includes Privacy Policy and Terms of Service links.
- Church address: 273 Dry Creek Rd, Dowelltown, TN 37059 with Google Maps link.
