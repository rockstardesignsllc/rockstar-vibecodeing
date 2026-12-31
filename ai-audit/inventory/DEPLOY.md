# Deploy rockstar-inventory

Do not deploy from this pull request until Mat has reviewed it. Do not merge first.

Customer URLs stay on `https://callcoach.rockstarai.app`. After the split, that host still answers `/inventory/*` and forwards those requests to the `rockstar-inventory` Worker.

## What this creates

- New Worker: `rockstar-inventory`
- Existing Durable Object `InventoryDesk` moves from `rockstar-ai-audit` to `rockstar-inventory`, with its stored vehicles and crawl history
- Call Coach Worker `rockstar-ai-audit` keeps Call Coach, audit, ADF, leads and enrollment. It only proxies `/inventory`

No new D1, KV or R2 resources. No customer URL changes.

## Secrets on the new Worker

Copy these from `rockstar-ai-audit`. Do not put values in git.

```bash
cd ai-audit/inventory
npx wrangler secret put ADMIN_KEY
npx wrangler secret put HIGHLEVEL_TOKEN
npx wrangler secret put AUTODEV_API_KEY   # optional; omit to leave the Auto.dev check off
```

`HIGHLEVEL_LOCATION_ID` and `COACH_BASE_URL` are already in `wrangler.jsonc`.

## Deploy order

1. Deploy the inventory Worker first. Its first deploy transfers `InventoryDesk` off `rockstar-ai-audit`:

   ```bash
   cd ai-audit/inventory
   npm install
   npx wrangler deploy
   ```

   Confirm the deploy output shows the transfer. Then check `https://rockstar-inventory.<subdomain>.workers.dev/inventory/setup` loads. The Call Coach host still serves the old inventory code until step 2.

2. Deploy Call Coach immediately after, so `/inventory` on `callcoach.rockstarai.app` starts proxying and Call Coach stops running inventory crons:

   ```bash
   cd ai-audit/worker
   npx wrangler deploy
   ```

3. Confirm the live URLs still work:
   - `https://callcoach.rockstarai.app/inventory/setup`
   - a dealer MCP URL, search URL, and feed upload URL from that page
   - Crawl now returns at once and the page shows pages done / total

4. Turn off the old nightly browser automation that opened `/inventory/setup` and posted `browser-run`. The inventory Worker now starts every crawled dealer at 1 AM Central and finishes the run on its own.

5. After a day of good crawls, `AUTODEV_API_KEY` can be removed from `rockstar-ai-audit`. Leave `ADMIN_KEY` and `HIGHLEVEL_TOKEN` there; Call Coach still uses them.

## If the transfer fails

Do not deploy Call Coach. Leave `rockstar-ai-audit` as it is, fix the inventory Worker deploy, and retry. A failed first inventory deploy does not move the Durable Object.

Local `wrangler dev` cannot apply the production transfer migration as SQLite. For a local run, use a throwaway config whose first migration is `new_sqlite_classes: ["InventoryDesk"]`. Do not commit that config, and do not deploy it.

## Local checks

```bash
cd ai-audit/inventory && npm run typecheck && npm test
cd ai-audit/worker && npm run typecheck && npm test
```
