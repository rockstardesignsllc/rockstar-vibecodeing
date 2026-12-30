# rockstarinfo.com — Rebel Pro (Direction B) Publish Guide

**Status: DRAFT — NOT LIVE.** Do not merge this PR or paste into HighLevel until Mat approves the previews.

## Architecture Summary

- **Dedicated stylesheet**: `site-assets/rockstarinfo-rebel.css` (26.8 KB raw / 5.9 KB gzip) — scoped to `rockstarinfo.com` only. `site-assets/rockstar-master.css` is untouched, so `aifordealers.com`, `aiforpowersports.com`, and `getrockstarai.com` are completely unaffected.
- **Single self-hosted font**: `site-assets/fonts/Anton-subset.woff` (12.4 KB, `font-display: swap`). Body copy uses the system sans stack. Zero Google Fonts requests.
- **Shared JS preserved**: `https://assets.rockstarinfo.com/rockstar-shared.js` is untouched and remains loaded on every page so central CTA/link/block hooks keep working.
  - `home` sets `data-rs-block="rockstarinfo/home-texting" data-rs-v="3.0"` so `rockstar-shared.js` will not overwrite it with older v2.0 markup.
  - `solutions` builds Call Coach (`data-rs-v="2.0"`) and Rockstar Texting (`data-rs-v="2.0"`) natively so `rockstar-shared.js` will not inject old v1.0 SaaS blocks.
- **Zero base64 images**: All 5 inline base64 images from the previous pages now reference `https://assets.rockstarinfo.com/img/...`.

---

## Safe Publish Order (Zero Half-Deploy)

Because pushing to `site-assets` deploys to `https://assets.rockstarinfo.com` within ~1 minute, deploy in **3 strict stages** so no live page ever renders unstyled or mismatched:

### Stage 1 — Publish additive static assets first (safe, zero effect on current live pages)

Before touching any HighLevel page, merge or push **only these additive files** to `site-assets` and confirm each returns HTTP 200:

1. `site-assets/rockstarinfo-rebel.css` -> `https://assets.rockstarinfo.com/rockstarinfo-rebel.css`
2. `site-assets/fonts/Anton-subset.woff` -> `https://assets.rockstarinfo.com/fonts/Anton-subset.woff`
3. Confirm all 5 hosted images return HTTP 200 (upload from `site-assets/img/rockstarinfo/` if any return 404):
   - `https://assets.rockstarinfo.com/img/brand/rockstar-designs-star-logo.png`
   - `https://assets.rockstarinfo.com/img/brand/rockstar-designs-footer-logo.png`
   - `https://assets.rockstarinfo.com/img/rockstarinfo/mat-koenig-founder.jpg`
   - `https://assets.rockstarinfo.com/img/rockstarinfo/review-iom-plumbing.jpg`
   - `https://assets.rockstarinfo.com/img/rockstarinfo/review-seven-davis.jpg`

> **Important:** Do **not** push `site-assets/rockstar-blog.js`, `site-assets/blocks/rockstarinfo/blog-header.html`, or `site-assets/blocks/rockstarinfo/blog-footer.html` in Stage 1, or the blog will flip to Rebel Pro before the main site does.

### Stage 2 — Paste and publish all 13 HighLevel Custom HTML pages

**HighLevel Location:** `hrsRmtnUmvqCKm3d01tx`  
**Funnel (`rockstarinfo.com`):** `fYkEgzZ7C5SKVjD7h71d`

Paste each file from `live-paste-rebel-pro/highlevel/` into its matching Custom HTML element and publish the page. Recommended order: homepage first, then primary marketing pages, then legal/security pages.

| # | URL | Page ID | Custom HTML Element ID | File |
|---:|---|---|---|---|
| 1 | https://rockstarinfo.com/ | `YXLjo05KuoVl5qUOMSTL` | `custom-code-gEGbBsckrg` | `highlevel/rockstarinfo-home.html` |
| 2 | https://rockstarinfo.com/solutions | `jBfl17MerrgztOipAVVL` | `custom-code-LBHaX1NN-n` | `highlevel/rockstarinfo-solutions.html` |
| 3 | https://rockstarinfo.com/about | `ez2PitwAxXaNUh16HSGe` | `custom-code-ZDE55xW9o4` | `highlevel/rockstarinfo-about.html` |
| 4 | https://rockstarinfo.com/industries | `XI9m2QQMBMT8dAeqYoeE` | `custom-code-_9NDsd6sEf` | `highlevel/rockstarinfo-industries.html` |
| 5 | https://rockstarinfo.com/contact | `U7737iqc0SKTRLHX7TvC` | `custom-code-knUkB3CWi2` | `highlevel/rockstarinfo-contact.html` |
| 6 | https://rockstarinfo.com/speaking | `dgaJcVRFD4xuWx7obcGi` | `custom-code-0ha4OXnwQR` | `highlevel/rockstarinfo-speaking.html` |
| 7 | https://rockstarinfo.com/rockstar-texting | `BJ8NTevVJkWUCgsBmcew` | `custom-code-2p0vTHCLDW` | `highlevel/rockstarinfo-rockstar-texting.html` |
| 8 | https://rockstarinfo.com/disclaimer | `xNJwlIeQETNvBMcpbRG9` | `custom-code-PGjkXsWPbh` | `highlevel/rockstarinfo-disclaimer.html` |
| 9 | https://rockstarinfo.com/privacy-policy | `3ViAFnrzQJDM2o8LJ1Pm` | `custom-code-ZqLt8n30p2` | `highlevel/rockstarinfo-privacy-policy.html` |
| 10 | https://rockstarinfo.com/tos | `fKu8GNOpzQBEby6ASKVq` | `custom-code-OQMtXXSjaf` | `highlevel/rockstarinfo-tos.html` |
| 11 | https://rockstarinfo.com/eula | `mnzjkF5kFAfQ22nwqjXD` | `custom-code-LrvMPJruAu` | `highlevel/rockstarinfo-eula.html` |
| 12 | https://rockstarinfo.com/cookie-compliance-policy | `gbzdVbAPyX9aJ2ZraKY2` | `custom-code-1LfwHMk56t` | `highlevel/rockstarinfo-cookie-compliance-policy.html` |
| 13 | https://rockstarinfo.com/isp | `2V046kskrerzNJLQtYGP` | `custom-code-XsZlpOfFeV` | `highlevel/rockstarinfo-isp.html` |

### Stage 3 — Switch the blog chrome to Rebel Pro

Immediately after Stage 2 is published, merge the remaining files from this PR into `site-assets`:

1. `site-assets/blocks/rockstarinfo/blog-header.html` (v2.0)
2. `site-assets/blocks/rockstarinfo/blog-footer.html` (v2.0)
3. `site-assets/rockstar-blog.js` (v2.0.0 — switches blog stylesheet from `rockstar-master.css` to `rockstarinfo-rebel.css`)

Wait ~60 seconds for Cloudflare Pages / `assets.rockstarinfo.com` to propagate, then hard-refresh `https://rockstarinfo.com/blog` to verify the Rebel Pro header and footer.

---

## Post-Publish Verification Checklist

- [ ] `https://rockstarinfo.com/` loads `rockstarinfo-rebel.css` and `Anton-subset.woff` with 200 OK.
- [ ] All "Free Instant AI Audit" buttons open `https://aiaudit.rockstarinfo.com` in a new tab.
- [ ] `/contact` HighLevel form (`2yIvMgEpgeJwERIO9o92`) and booking calendar (`bookings/rockstarai`) load and submit cleanly.
- [ ] `/speaking` HighLevel contact form loads cleanly.
- [ ] `/privacy-policy`, `/tos`, `/eula`, and `/cookie-compliance-policy` render their Termageddon policies.
- [ ] `/disclaimer` displays Mat's approved Legal Disclaimer text word for word.
- [ ] `/blog` renders the new Rebel Pro header and footer.
- [ ] Spot-check `aifordealers.com`, `aiforpowersports.com`, and `getrockstarai.com` to confirm zero visual changes on the other 3 sites.
