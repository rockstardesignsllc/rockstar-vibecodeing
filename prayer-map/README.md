# Church. Prayer Map (`prayer-map/`)

The live US prayer map on **localchurchgathering.com/prayer-map**. People claim their community (a ZIP code and 5 miles around it), a city, a county or a state to pray over for
1 day, 1 week or 1 month, and the map shows a 🙏 pin for each commitment until it ends. Dara's idea, first used for
Ladies Prayer Night.

| Piece | Where |
|---|---|
| Public page (hero, map, form) | `church-site/pages/prayer-map.html`, styles in the PRAYER MAP section of `church-site/styles.css` |
| Map and form script | `church-site/prayer-map/app.js`, published with the church site to `assets.rockstarinfo.com/church/prayer-map/` |
| State outlines | `church-site/prayer-map/map.json` (generated) |
| Server (pins, moderation, reminders, HighLevel) | `prayer-map/worker`, Cloudflare Worker `church-prayer-map` |
| Counties and cities per state | `prayer-map/worker/src/places.json` (generated) |
| ZIP codes for community pins | `prayer-map/worker/src/zips.json` (generated) |
| County outlines per state | `church-site/prayer-map/counties/XX.json` (generated) |

## How it works

- **Signup** (`POST /api/pins`): validated against the county and city lists, then saved in the `PrayerMap` Durable
  Object (SQLite). The contact is created or updated in the church HighLevel sub-account (`vOKVK27hJRmtIEDt0rX1`), tagged
  `prayer-map` (plus `ladies-prayer-night` when that focus is picked) with a note of the commitment.
- **Public map** (`GET /api/pins`): only initials ("MK"), place, focus and length. Last names, emails and phones
  never leave the Worker except to HighLevel.
- **Community pins**: `GET /api/zip/:zip` looks up a ZIP code. The pin sits at the ZIP's center and the map draws a
  5 mile circle (`COMMUNITY_RADIUS_MILES`).
- **Ladies Prayer Night**: no longer a signup choice. Pins that already have it keep it and still load.
- **Ladies Prayer Night pins** follow the night (`LADIES_NIGHT` in `types.ts`, `src/schedule.ts`): any signup with that
  focus becomes a 5 mile community pin (ZIP required) running 12:01 AM Dec 29 to 6 AM Dec 30 2026 Central, hidden from the
  public map until `showsAt` (opened early on Dec 26 2026, so they show as soon as they sign up), with no reminder or wrap up emails. Pins that already had the focus were
  moved to the same schedule on first start (idempotent update in the `PrayerMap` constructor); a duplicate signup just lands on the 29th too.
- **Expiry**: a pin is on the map until `createdAt + days` (24 hours, 7 days, 31 days), then moves to "Past prayers".
- **Real people only**: emails need a sensible format, no throwaway inbox services, no common typos ("gmial.com"), and a
  domain that takes mail (MX lookup through Cloudflare DNS). Phones must be valid North American numbers (no 555, N11,
  toll free or placeholder numbers). One email or phone can hold up to 10 running pins (`src/contact.ts`, `src/store.ts`).
- **Moderation**: names that are against the faith, profane, sexual or prank names ("Mike Hunt") (`src/moderation.ts`) are held. Held pins get the
  `prayer-map-held` tag, and each contact in `MODERATOR_CONTACT_IDS` gets an email. Mat and Dara approve, hide, show or
  delete pins at `/admin` (opened from the "Prayer Map" Custom Menu Link in the church HighLevel sidebar).
- **Daily reminders**: people who tick the box get one email a day at 8 AM Central while their commitment runs, sent
  through HighLevel Conversations so it shows in the contact's history.
- **"I prayed today"**: each reminder has a gold button linking to the map page with a signed token
  (`?prayed=<pinId>.<sig>`, HMAC keyed by `ADMIN_KEY`, `src/prayed.ts`). The page posts it to `POST /api/prayed`, so email
  link scanners never count a prayer. One count per pin per Central date, while the pin runs and for a day after. The
  public map shows each pin's `prayedDays`.
- **Wrap up email**: at the 8 AM run, every live pin that finished since the last run gets one email (grouped per
  contact): "Great job! You prayed 6 of 7 days", or a plain thank you when nobody tapped. Its "Want to pray again? Click
  here" button opens the form filled in with the same place, focus and length (`?again=1&kind=&state=&place=&focus=&days=`).
  Goes to everyone with a HighLevel contact, reminders or not. Pins that ended before v1.2 are skipped.
- **Last month**: `GET /api/pins` also returns `lastMonth` for the previous Central calendar month: people with a live
  commitment running that month, prayer taps, places and states. Null (and the page blurb hidden) when the month had
  none, so it first shows on Jan 1 2027 for December.

## Setup

1. HighLevel church sub-account: Settings, Private Integrations, create "Prayer Map" with scopes `contacts.readonly`,
   `contacts.write`, `conversations.readonly`, `conversations.write`, `conversations/message.readonly`,
   `conversations/message.write`. Copy the token.
2. Deploy:
   ```bash
   cd prayer-map/worker
   npm install
   npx wrangler deploy
   npx wrangler secret put HIGHLEVEL_TOKEN
   openssl rand -hex 16 | tee /dev/stderr | npx wrangler secret put ADMIN_KEY
   ```
   The Worker answers at `https://church-prayer-map.rockstar-designs-llc.workers.dev` (`prayerMapApi` in
   `church-site/site.config.json`).
3. Optional: `npx wrangler secret put MODERATOR_CONTACT_IDS` with Mat's and Dara's church contact ids, comma separated.
4. HighLevel church sub-account: Settings, Custom Menu Links, "Prayer Map" pointing to
   `https://church-prayer-map.rockstar-designs-llc.workers.dev/admin?key=<ADMIN_KEY>`, opened inside the app.
5. Website: a page at `/prayer-map` with the loader from `church-site/loaders/prayer-map.html`.

## Changing things

- Focus options and lengths: `FOCUS_OPTIONS` and `DURATIONS` in `worker/src/types.ts`, and the chips in
  `church-site/pages/prayer-map.html`. Keep the two in step. `RETIRED_FOCUS_OPTIONS` stays valid on stored pins.
- Held words: `worker/src/moderation.ts`. Email copy: `worker/src/emails.ts`.
- Geography: `npm run geo` in `prayer-map/worker` rebuilds `map.json`, the county outlines, `places.json` and `zips.json` from
  `us-atlas` (Census boundaries), the public domain US cities list (kelvins/US-Cities-Database) and the `zipcodes` npm package.
- Run `npm run typecheck` before deploying.

## Changelog

### v1.5 — 2026-12-30
- Ladies Prayer Night is no longer accepted on new signups. Existing pins that already have it still load and display.

### v1.4 — 2026-12-26
- Ladies Prayer Night pins show on the map now instead of at 5 AM Dec 29. They still come down at 6 AM Dec 30.

### v1.3 — 2026-12-17
- Ladies Prayer Night pins: forced to a ZIP + 5 mile community, Dec 29 12:01 AM to Dec 30 6 AM Central, hidden until 5 AM Dec 29, no emails. Existing Ladies Prayer Night pins moved to the same schedule.

### v1.2 — 2026-12-16
- "I prayed today" button in the reminder email, counted once a day per pin (`POST /api/prayed`, new `prayed` table).
- Wrap up email the morning after a commitment ends, with days prayed and a "Want to pray again?" button.
- `lastMonth` totals and `prayedDays` on every public pin.

### v1.1 — 2026-12-14
- Public names are initials only ("MK"), for old pins too.
- New `community` kind: a ZIP code plus a 5 mile radius. `GET /api/zip/:zip`.
- Holds profanity, sexual words, innuendo and prank names, including ones split across first and last name.
- Checks email (format, typos, throwaway domains, MX lookup) and phone (North American numbering rules) are real.
  Up to 10 running pins per email or phone.
- Ladies Prayer Night is refused as a focus after Dec 30 2026, 7 AM Central. Later removed from new signups entirely in v1.5.
- "Past prayers" keeps up to 1,000 finished prayers instead of 60, so Ladies Prayer Night ones stay visible.

### v1.0 — 2026-12-14
- First version: live US map with state, county and city pins, signup form, HighLevel contact sync and tags, held words
  moderation, 1 day / 1 week / 1 month commitments that move to Past prayers when they end, and opt in daily reminders.
