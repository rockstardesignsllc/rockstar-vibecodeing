# AI Audit: Rebel Pro publishing guide

Draft only. Do not publish until Mat approves the page and chooses a headline.

## Headline options

1. WHERE ARE YOU LOSING CUSTOMERS? (used in this preview)
2. YOUR LEADS ARE LEAKING. FIND THE HOLES.
3. SLOW FOLLOW-UP COSTS YOU. SEE WHERE.

## Location

- HighLevel sub-account: hrsRmtnUmvqCKm3d01tx
- Funnel: RockstarAI Self Serve Audit, TEVnIom7yijypN6Y91wS
- Home page of https://aiaudit.rockstarinfo.com: GcVSWR61PBIrK2tFeSvK (step c4c0b760-46c3-4ad2-b9dc-95ae85fb7e3f)
- Audit Complete page, unchanged: wzPTj3saAwKb0iPGa6UN
- Source: ai-audit/pages/audit.html on the main branch of rockstardesignsllc/rockstar-vibecodeing

The public audit page returned a Cloudflare challenge to automated requests, so the live Custom HTML could not be compared directly. The funnel above is the only listed funnel containing an audit page and an /audit-complete page, and its last update (2026-10-27 21:31 UTC) follows the repository's v1.3 update (21:25 UTC). Confirm the target in the HighLevel editor.

## Publish after approval

1. Finish the rockstarinfo.com Rebel Pro publication first.
2. Confirm that https://assets.rockstarinfo.com/rockstarinfo-rebel.css and https://assets.rockstarinfo.com/fonts/Anton-subset.woff return 200. Both already returned 200 when this draft was made. No new shared asset is required; the audit-specific CSS is inside the paste file.
3. In HighLevel, open the existing AI Audit page and back up the current Custom HTML/JS element and any other elements on that page. Compare the current chat with ai-audit/pages/audit.html on main.
4. Replace the existing chat element's entire contents with ai-audit/pages/audit.html. Do not add it as a second element, because that would duplicate the chat.
5. Keep the section and row full width with no padding. Keep the existing domain, noindex setting, SEO, and tracking.
6. Check the page in HighLevel preview on desktop and mobile, then publish that page.
7. Verify that Rex opens, resumes a saved conversation, and completes to https://aiaudit.rockstarinfo.com/audit-complete. Opening the page creates an audit session.

No Cloudflare Worker deployment, DNS change, or CORS change is needed. Leave Audit Complete as it is unless a matching redesign is approved separately. Rolling back means pasting the saved previous Custom HTML into the same element.

## Live HighLevel shell check (Dec 30, 2026)

The live audit page shell was fetched successfully. It does **not** contain the old master template CSS, unlike rockstarinfo.com. Two HighLevel layout settings still affected it: the section inner is limited to `max-width: 1170px`, and the section, row, and column have padding. Together these squeezed the page into a narrower column, which made the nav wrap and stacked the hero buttons.

The updated `rockstarinfo-rebel.css` on the `rockstarinfo-rebel-pro` branch fixes this. It makes the section full width, removes the wrapper padding, and sets a cream page background, only when a Rebel `.rs-page` is on the page. **Deploy that CSS to `site-assets` before pasting this page.** No HighLevel setting change is required, but setting the section to full width with no padding is still fine.

The Rebel nav and footer now use `data-rs-rebel-part` instead of `data-rs-part`, so `rockstar-shared.js` leaves them alone. Rex was tested in the harness served from the real https://aiaudit.rockstarinfo.com origin: the session started (HTTP 200) and Rex asked its first question. Loaded from a local file or localhost, Rex shows "Failed to fetch" because the audit API only allows the aiaudit.rockstarinfo.com origin.
