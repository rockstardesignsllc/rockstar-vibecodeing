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

---

## Live-rendering fix (Dec 30, 2026): old master template leaking into Rebel Pro

**What happened:** the Rebel Pro homepage was pasted and published, and it rendered with a gray background, rounded pill buttons, the old white nav styling, and the top-bar text stacked on two lines. It was then rolled back.

**Root cause:** HighLevel has the old master template (**rockstar-master v1.2**) saved in the rockstarinfo.com funnel/site **Custom CSS**. HighLevel inlines that CSS in the `<head>` of every rockstarinfo.com funnel page. It is *not* in the tracking code: the funnel head tracking code only has Google tag and Proofly, the body tracking code loads `rockstar-blog.js` and the chat widget, and the page header/footer code has only meta tags. `rockstar-shared.js` does not load any CSS.

The master rules are scoped like `.rs-page .rs-btn`, `.rs-page .rs-nav`, and `.rs-page .rs-hero`. Most Rebel rules were plain class selectors like `.rs-btn` and `.rs-nav`, so the master rules won on specificity even though `rockstarinfo-rebel.css` loads later. Master also sets properties the Rebel rules never set, such as `border-radius: 999px` on buttons, `opacity: 0` on the dropdown, and `--rs-paper: #f5f5f7` on `.rs-page`. The top bar stacked because Rebel uses `rs-tl` for part of the top-bar text, and master styles `.rs-page .rs-tl` as a grid (it was a timeline list in the old design).

`rockstar-shared.js` did **not** swap the nav. Its `PARTS` list is empty, and the harness showed the Rebel nav markup unchanged. The nav only *looked* like the old nav because master CSS restyled it.

**Fix:**
- `site-assets/rockstarinfo-rebel.css` now ends with an override block. It repeats every Rebel rule scoped to `.rs-page.rs-page.rs-page:not(.rs-audit)`, which beats the master selectors, and adds resets for master-only properties: button and card radius, dropdown opacity, wrap max-width, hero padding, proof dots, step counters, founder grid, CTA decoration, footer alignment and logo, calculator, embeds, and the mobile menu. It also sets a full-bleed cream background with `html:has(.rs-page)`, and removes the HighLevel section, row, and column padding and the section `max-width` on Rebel pages only.
- The AI Audit page (`rs-audit`) is excluded from the override rules so its own inline overrides keep working. It gets the full-bleed and padding fixes only.
- All 13 paste files and the blog header and footer blocks now mark the Rebel nav and footer with `data-rs-rebel-part` instead of `data-rs-part`. `rockstar-shared.js` only touches `[data-rs-part]`, so it can never swap or add links to the Rebel nav and footer, even if `PARTS` is filled in later. `rockstar-shared.js` itself is unchanged. `data-rs-cta` still sets the labels and links: AI Audit goes to https://aiaudit.rockstarinfo.com in a new tab, and Book a Meeting goes to the calendar in a new tab.

**Before republishing:**
1. Push the updated `site-assets/rockstarinfo-rebel.css` to `site-assets`, or merge it there, and wait about 1 minute. Confirm https://assets.rockstarinfo.com/rockstarinfo-rebel.css returns the new file, which is about 70.7 KB and contains the `HL-MASTER OVERRIDE` comment. If the pages are pasted before the CSS deploys, they show the broken mix again until the CSS arrives.
2. No HighLevel setting has to change. Leave the master Custom CSS in place: the current live pages, which still use the old design, depend on it, and the new Rebel CSS overrides it. Removing it later is optional cleanup, and only safe after every rockstarinfo.com page and the blog are on Rebel Pro.
3. Then paste the 13 files as in Stage 2 and switch the blog as in Stage 3.

**Effect on current live pages:** none. The current rockstarinfo.com pages and the other three sites do not load `rockstarinfo-rebel.css`. The current blog loads `rockstar-master.css` through `rockstar-blog.js` v1. `rockstar-master.css` and `rockstar-shared.js` are unchanged.
