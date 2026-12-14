# Church. Prayer Map (`prayer-map/`)

The live US prayer map on **localchurchgathering.com/prayer-map**. People claim a state, county or city to pray over for
1 day, 1 week or 1 month, and the map shows a 🙏 pin for each commitment until it ends. Dara's idea, first used for
Ladies Prayer Night.

| Piece | Where |
|---|---|
| Public page (hero, map, form) | `church-site/pages/prayer-map.html`, styles in the PRAYER MAP section of `church-site/styles.css` |
| Map and form script | `church-site/prayer-map/app.js`, published with the church site to `assets.rockstarinfo.com/church/prayer-map/` |
| State outlines | `church-site/prayer-map/map.json` (generated) |
| Server (pins, moderation, reminders, HighLevel) | `prayer-map/worker`, Cloudflare Worker `church-prayer-map` |
| Counties and cities per state | `prayer-map/worker/src/places.json` (generated) |

## How it works

- **Signup** (`POST /api/pins`): validated against the county and city lists, then saved in the `PrayerMap` Durable
  Object (SQLite). The contact is created or updated in the church HighLevel sub-account (`vOKVK27hJRmtIEDt0rX1`), tagged
  `prayer-map` (plus `ladies-prayer-night` when that focus is picked) with a note of the commitment.
- **Public map** (`GET /api/pins`): only first name, last initial, place, focus and length. Last names, emails and phones
  never leave the Worker except to HighLevel.
- **Expiry**: a pin is on the map until `createdAt + days` (24 hours, 7 days, 31 days), then moves to "Past prayers".
- **Moderation**: names that are clearly against the faith or crude (`src/moderation.ts`) are held. Held pins get the
  `prayer-map-held` tag, and each contact in `MODERATOR_CONTACT_IDS` gets an email. Mat and Dara approve, hide, show or
  delete pins at `/admin` (opened from the "Prayer Map" Custom Menu Link in the church HighLevel sidebar).
- **Daily reminders**: people who tick the box get one email a day at 8 AM Central while their commitment runs, sent
  through HighLevel Conversations so it shows in the contact's history.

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
  `church-site/pages/prayer-map.html`. Keep the two in step.
- Held words: `worker/src/moderation.ts`. Email copy: `worker/src/emails.ts`.
- Geography: `npm run geo` in `prayer-map/worker` rebuilds `map.json` and `places.json` from `us-atlas` (Census
  boundaries) and the public domain US cities list (kelvins/US-Cities-Database).
- Run `npm run typecheck` before deploying.

## Changelog

### v1.0 — 2026-12-14
- First version: live US map with state, county and city pins, signup form, HighLevel contact sync and tags, held words
  moderation, 1 day / 1 week / 1 month commitments that move to Past prayers when they end, and opt in daily reminders.
