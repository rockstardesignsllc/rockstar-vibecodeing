# aiforpowersports.com Rebel Pro: publish guide

Mat approved the aiforpowersports.com Rebel Pro redesign and picked the hero headline "SLOW STORES LOSE THE RIDE." (option 3, "RIDE." in red) on Dec 30, 2026. **Nothing in this guide has been pasted into HighLevel.** A browser agent does the pasting after Mat's OK.

- Funnel: **AI for Powersports Dealers | Free AI Audit | RockstarAI**, id `Gg0Ua0JpV6en4X4DMA60`, location `hrsRmtnUmvqCKm3d01tx`. 23 pages.
- Branch: `aiforpowersports-rebel-pro`. Files: `/workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/`.
- Stylesheet: `https://assets.rockstarinfo.com/aiforpowersports-rebel.css` is live (site-assets commit a68c5a3, a new file only, on top of e816bd8). It returns 200 as text/css and the bytes match the repo file. Each of the 5 redesigned paste files loads `rockstarinfo-rebel.css`, then `aifordealers-rebel.css`, then `aiforpowersports-rebel.css`.
- Page IDs and Custom HTML element IDs come from the live page data fetched Dec 30, 2026 (about 6 PM CT). The 5 redesigned pages match `/workspace/site-fixes/branch/live-paste-2026-12-30/PUBLISH.md`.
- Every rollback file is the live Custom HTML, byte for byte, from that fetch. The 5 redesigned rollback files also match the earlier site-fixes paste files exactly.
- The funnel's Custom CSS still holds the old master template. Leave it. The Rebel CSS overrides it.

## 1. The 5 redesigned pages (Rebel Pro)

| # | URL | HighLevel page ID | Custom-code element ID | Paste file | Rollback file |
|---|---|---|---|---|---|
| 1 | https://aiforpowersports.com/ | IIWYM6W4X3ei72180KsR | custom-code-mTqoOElkt1 | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/highlevel/aiforpowersports-home.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/rollback/aiforpowersports-home.html |
| 2 | https://aiforpowersports.com/rockstarai-sales | o2UKY0y2D3PjFPzg851u | custom-code-3yL2bB-G4h | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/highlevel/aiforpowersports-rockstarai-sales.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/rollback/aiforpowersports-rockstarai-sales.html |
| 3 | https://aiforpowersports.com/rockstarai-bdc | gvapk5wvt7JYEce4V3oJ | custom-code-MinoBbNc4a | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/highlevel/aiforpowersports-rockstarai-bdc.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/rollback/aiforpowersports-rockstarai-bdc.html |
| 4 | https://aiforpowersports.com/rockstarai-service | 4UDMDZT1NJfKQoLmlacQ | custom-code-mQNxjPF7nK | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/highlevel/aiforpowersports-rockstarai-service.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/rollback/aiforpowersports-rockstarai-service.html |
| 5 | https://aiforpowersports.com/rockstarai-reception | 4UQES458acpVqngITyKh | custom-code-PgKAULmbfh | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/highlevel/aiforpowersports-rockstarai-reception.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/rollback/aiforpowersports-rockstarai-reception.html |

Reference screenshots, rendered in the live HighLevel shell with the hosted stylesheet: `/workspace/aiforpowersports-redesign/mockups/final/aiforpowersports-<slug>-rebel-pro-desktop-1440.png` and `...-mobile-390.png`.

- Homepage hero: "SLOW STORES / LOSE THE / RIDE." with RIDE. in red. Matches the approved option 3 mockup.
- Sales matches the approved Sales mockup. One wording fix: the trade FAQ said "year, make, model and miles" (car language left over from aifordealers). It now says "year, make, model and condition", the live powersports wording.
- BDC, Service and Reception follow the Sales layout, with the live powersports copy and "lead" replaced by "inquiry". Service and Reception use the phone call poster from the live pages.
- The homepage and Sales mockup files carried JSON-LD inside the Custom HTML, and the Sales file carried the homepage schema. All inline JSON-LD was removed from the 5 paste files. Schema is set once, in the page schema setting (section 4).
- None of the 5 pages has a form, calendar or iframe in its Custom HTML.

### Paste steps for each redesigned page
1. Open the page in the HighLevel editor. Confirm the Custom HTML element ID matches the table. If the code differs from the rollback file, save the editor version first.
2. Replace the whole contents of that Custom HTML element with the paste file. Use a full-width section with no padding, the same setup as aifordealers Rebel Pro.
3. Replace the page schema (section 4) and apply any SEO change (section 3).
4. Save and publish. Open the live URL and compare it with the reference screenshot at desktop and phone widths.
5. Do the homepage first. If it does not match, paste its rollback file and stop.

## 2. The 18 text-fix pages (design unchanged)

Only wording and links change. Scripts, styles, iframes and forms are byte for byte the same as the rollback file (checked by script).

| # | URL | HighLevel page ID | Custom-code element ID | Paste file | Rollback file |
|---|---|---|---|---|---|
| 1 | https://aiforpowersports.com/ai-tools | HNdDEFBdVWygfsEENi1j | custom-code-R4bvnzgCYu | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/ai-tools.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rollback/ai-tools.html |
| 2 | https://aiforpowersports.com/powersports-ai-comparison-page | CBRYhpTYq9Rr4B8QDNjf | custom-code-_hTqSAQcYq | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/powersports-ai-comparison-page.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rollback/powersports-ai-comparison-page.html |
| 3 | https://aiforpowersports.com/choose-your-ai-demo | tRaYhQcMNKIysFmF0vQz | custom-code-wHbtrqoUoo | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/choose-your-ai-demo.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rollback/choose-your-ai-demo.html |
| 4 | https://aiforpowersports.com/customer-engagement-calculator | taIa2nC8rzbv5jtoOivF | custom-code-vGJG4yio5J | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/customer-engagement-calculator.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rollback/customer-engagement-calculator.html |
| 5 | https://aiforpowersports.com/contact | zNlfepri0PDap6vjO8lN | custom-code-az4g79ospG | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/contact.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rollback/contact.html |
| 6 | https://aiforpowersports.com/rockstar-ai-text-message-demo | pCrs8LhduYBvB27VNvMj | custom-code-Vnrjyq91bC | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rockstar-ai-text-message-demo.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rollback/rockstar-ai-text-message-demo.html |
| 7 | https://aiforpowersports.com/rockstar-ai-text-message-demo-thanks | HTpNhtCh5FVI7U1BlKA9 | custom-code-waIG4WfsCG | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rockstar-ai-text-message-demo-thanks.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rollback/rockstar-ai-text-message-demo-thanks.html |
| 8 | https://aiforpowersports.com/voicedemo | je9QbH5jkZTxDgDbuWiB | custom-code-s3BvI5A_Xk | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/voicedemo.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rollback/voicedemo.html |
| 9 | https://aiforpowersports.com/about | wNIyteJWe6nXNjVbhTCx | custom-code-kf52zJBvnw | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/about.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rollback/about.html |
| 10 | https://aiforpowersports.com/motorcycle | yd2WXOraKCUwVJKgI1ER | custom-code-Zb8VHH2XLy | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/motorcycle.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rollback/motorcycle.html |
| 11 | https://aiforpowersports.com/atv-utv | sEJamJRT5pV9a2sdNZMt | custom-code-qV_xrqildm | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/atv-utv.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rollback/atv-utv.html |
| 12 | https://aiforpowersports.com/marine | G83HKowgqbD2wjuz0KfN | custom-code-bgIKYDLK_7 | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/marine.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rollback/marine.html |
| 13 | https://aiforpowersports.com/rv | qDvX9SZSomhtDiltFbfy | custom-code-fHCg-B7dpq | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rv.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rollback/rv.html |
| 14 | https://aiforpowersports.com/multi-line | Zmd9yA1eKkSdhfPhUp88 | custom-code-Xo6_2SFzmM | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/multi-line.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rollback/multi-line.html |
| 15 | https://aiforpowersports.com/dealer-workspace | tIOgf2zIhSdzQobY84M9 | custom-code-0VP6F7QTJz | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/dealer-workspace.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rollback/dealer-workspace.html |
| 16 | https://aiforpowersports.com/quote | YSBOaMZ30q8abvv8JhKJ | custom-code-teliMueC6q | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/quote.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rollback/quote.html |
| 17 | https://aiforpowersports.com/powersports-call-coaching | NpSQKnOExf1q8zRFeXpv | custom-code-jALnERbnpP | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/powersports-call-coaching.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rollback/powersports-call-coaching.html |
| 18 | https://aiforpowersports.com/call-coach-demo | gaEiEyxIiA461z3QHwqc | custom-code-efnzm-2oH0 | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/call-coach-demo.html | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rollback/call-coach-demo.html |

### What changed on each text-fix page

- **https://aiforpowersports.com/ai-tools**: 12 changed line(s).
- **https://aiforpowersports.com/powersports-ai-comparison-page**: 7 changed line(s).
- **https://aiforpowersports.com/choose-your-ai-demo**: 4 changed line(s).
- **https://aiforpowersports.com/customer-engagement-calculator**: 1 changed line(s).
- **https://aiforpowersports.com/contact**: 2 changed line(s). 2 iframes (contact form and booking calendar).
- **https://aiforpowersports.com/rockstar-ai-text-message-demo**: 5 changed line(s). 1 iframe (demo form).
- **https://aiforpowersports.com/rockstar-ai-text-message-demo-thanks**: 3 changed line(s).
- **https://aiforpowersports.com/voicedemo**: 1 changed line(s).
- **https://aiforpowersports.com/about**: 9 changed line(s).
- **https://aiforpowersports.com/motorcycle**: 10 changed line(s).
- **https://aiforpowersports.com/atv-utv**: 10 changed line(s).
- **https://aiforpowersports.com/marine**: 9 changed line(s).
- **https://aiforpowersports.com/rv**: 10 changed line(s).
- **https://aiforpowersports.com/multi-line**: 13 changed line(s).
- **https://aiforpowersports.com/dealer-workspace**: 0 changed line(s). no change needed: no "lead", no Churches link, no footer. Paste file is identical to the rollback file.
- **https://aiforpowersports.com/quote**: 0 changed line(s). no change needed: no "lead", no Churches link, no footer. Paste file is identical to the rollback file.
- **https://aiforpowersports.com/powersports-call-coaching**: 2 changed line(s).
- **https://aiforpowersports.com/call-coach-demo**: 1 changed line(s). demo form and script; the hidden API URL ending in /coach-demo/leads is left unchanged because changing it would break the form.

Paste steps: confirm the page ID and element ID, compare the editor code with the rollback file, replace only that Custom HTML element with the paste file, keep the existing section width and padding, then save and publish. Check the footer Churches link and any form or iframe. Do not submit test forms.

## 3. SEO settings to type into HighLevel page settings

Only pages whose current title, description or keywords contain "lead" are listed. No title contains "lead". Where the social (og:description, twitter:description) repeats the old description, set it to the same new text. Leave every other field as it is.

| Page | Field | Current | New |
|---|---|---|---|
| https://aiforpowersports.com/ | Meta description | RockstarAI answers every powersports lead, call and text in 12 seconds and books the appointment. Built for motorcycle, ATV, UTV, marine and RV stores. | RockstarAI answers every powersports inquiry, call and text in seconds and books the appointment. Built for motorcycle, ATV, UTV, marine and RV stores. |
| https://aiforpowersports.com/rockstarai-bdc | Meta description | RockstarAI BDC answers every OEM, Cycle Trader, Boat Trader, RV Trader and Marketplace lead in 12 seconds and follows up until they book. | RockstarAI BDC answers every OEM, Cycle Trader, Boat Trader, RV Trader and Marketplace inquiry in 12 seconds and follows up until they book. |
| https://aiforpowersports.com/rockstarai-bdc | Keywords | powersports bdc, ai bdc for powersports, powersports lead response, cycle trader leads, boat trader leads, rv trader leads, rockstarai bdc | powersports bdc, ai bdc for powersports, powersports inquiry response, cycle trader inquiries, boat trader inquiries, rv trader inquiries, rockstarai bdc |
| https://aiforpowersports.com/motorcycle | Meta description | RockstarAI answers every motorcycle lead, call and text in 12 seconds, handles trades and payments and books test rides. Built for motorcycle dealers. | RockstarAI answers every motorcycle inquiry, call and text in 12 seconds, handles trades and payments and books test rides. Built for motorcycle dealers. |
| https://aiforpowersports.com/motorcycle | Keywords | ai for motorcycle dealers, motorcycle dealer software, motorcycle dealership bdc, motorcycle lead response, cycle trader leads, rockstarai | ai for motorcycle dealers, motorcycle dealer software, motorcycle dealership bdc, motorcycle inquiry response, cycle trader inquiries, rockstarai |
| https://aiforpowersports.com/atv-utv | Meta description | RockstarAI answers every ATV and side by side lead in 12 seconds, handles trade and payment questions and books the visit. Built for ATV and UTV dealers. | RockstarAI answers every ATV and side by side inquiry in 12 seconds, handles trade and payment questions and books the visit. Built for ATV and UTV dealers. |
| https://aiforpowersports.com/atv-utv | Keywords | ai for atv dealers, utv dealer software, side by side dealer ai, atv trader leads, powersports lead response, rockstarai | ai for atv dealers, utv dealer software, side by side dealer ai, atv trader inquiries, powersports inquiry response, rockstarai |
| https://aiforpowersports.com/marine | Meta description | RockstarAI answers every boat, pontoon and PWC lead in 12 seconds, handles trade and financing questions and books showings. Built for marine dealers. | RockstarAI answers every boat, pontoon and PWC inquiry in 12 seconds, handles trade and financing questions and books showings. Built for marine dealers. |
| https://aiforpowersports.com/marine | Keywords | ai for boat dealers, marine dealer software, boat dealership bdc, boat trader leads, pontoon dealer ai, pwc dealer ai, rockstarai | ai for boat dealers, marine dealer software, boat dealership bdc, boat trader inquiries, pontoon dealer ai, pwc dealer ai, rockstarai |
| https://aiforpowersports.com/rv | Meta description | RockstarAI answers every towable and motorhome lead in 12 seconds, handles trade and payment questions and books walkthroughs. Built for RV dealers. | RockstarAI answers every towable and motorhome inquiry in 12 seconds, handles trade and payment questions and books walkthroughs. Built for RV dealers. |
| https://aiforpowersports.com/rv | Keywords | ai for rv dealers, rv dealer software, rv dealership bdc, rv trader leads, rv lead response, rockstarai | ai for rv dealers, rv dealer software, rv dealership bdc, rv trader inquiries, rv inquiry response, rockstarai |
| https://aiforpowersports.com/multi-line | Meta description | RockstarAI answers every lead across every brand you carry in 12 seconds and routes each one to the right expert. Built for multi line powersports stores. | RockstarAI answers every inquiry across every brand you carry in 12 seconds and routes each one to the right expert. Built for multi line powersports stores. |
| https://aiforpowersports.com/multi-line | Keywords | multi line powersports dealer, powersports dealer software, powersports bdc, multi brand dealership ai, powersports lead response, rockstarai | multi line powersports dealer, powersports dealer software, powersports bdc, multi brand dealership ai, powersports inquiry response, rockstarai |

The other 16 pages have no "lead" in their title, description or keywords.

## 4. Page schema to paste

On aiforpowersports.com the schema lives in the HighLevel page schema setting (schemaMarkup), not in the Custom HTML. Today 22 of the 23 pages carry only HighLevel's empty placeholder (a bare WebPage, sometimes with a section reference). Only /powersports-call-coaching has real schema, and it has no "lead", so it stays as it is.

For each page below, replace the page schema with the file contents (the JSON only, no script tag). Each file has the Organization and WebSite blocks used on /powersports-call-coaching, a WebPage block with the page title and description, a breadcrumb, a Service block where the page sells a tool, and a FAQPage block built from the FAQ shown on the page. The Sales page gets its own schema for the first time. Rollback copies of the current schema are in `/workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/`.

| Page | Schema file | Rollback file |
|---|---|---|
| https://aiforpowersports.com/ | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/home.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/home.schemaMarkup.json |
| https://aiforpowersports.com/rockstarai-sales | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rockstarai-sales.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/rockstarai-sales.schemaMarkup.json |
| https://aiforpowersports.com/rockstarai-bdc | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rockstarai-bdc.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/rockstarai-bdc.schemaMarkup.json |
| https://aiforpowersports.com/rockstarai-service | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rockstarai-service.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/rockstarai-service.schemaMarkup.json |
| https://aiforpowersports.com/rockstarai-reception | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rockstarai-reception.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/rockstarai-reception.schemaMarkup.json |
| https://aiforpowersports.com/ai-tools | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/ai-tools.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/ai-tools.schemaMarkup.json |
| https://aiforpowersports.com/powersports-ai-comparison-page | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/powersports-ai-comparison-page.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/powersports-ai-comparison-page.schemaMarkup.json |
| https://aiforpowersports.com/choose-your-ai-demo | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/choose-your-ai-demo.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/choose-your-ai-demo.schemaMarkup.json |
| https://aiforpowersports.com/customer-engagement-calculator | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/customer-engagement-calculator.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/customer-engagement-calculator.schemaMarkup.json |
| https://aiforpowersports.com/contact | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/contact.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/contact.schemaMarkup.json |
| https://aiforpowersports.com/rockstar-ai-text-message-demo | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rockstar-ai-text-message-demo.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/rockstar-ai-text-message-demo.schemaMarkup.json |
| https://aiforpowersports.com/rockstar-ai-text-message-demo-thanks | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rockstar-ai-text-message-demo-thanks.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/rockstar-ai-text-message-demo-thanks.schemaMarkup.json |
| https://aiforpowersports.com/voicedemo | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/voicedemo.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/voicedemo.schemaMarkup.json |
| https://aiforpowersports.com/about | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/about.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/about.schemaMarkup.json |
| https://aiforpowersports.com/motorcycle | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/motorcycle.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/motorcycle.schemaMarkup.json |
| https://aiforpowersports.com/atv-utv | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/atv-utv.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/atv-utv.schemaMarkup.json |
| https://aiforpowersports.com/marine | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/marine.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/marine.schemaMarkup.json |
| https://aiforpowersports.com/rv | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rv.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/rv.schemaMarkup.json |
| https://aiforpowersports.com/multi-line | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/multi-line.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/multi-line.schemaMarkup.json |
| https://aiforpowersports.com/dealer-workspace | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/dealer-workspace.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/dealer-workspace.schemaMarkup.json |
| https://aiforpowersports.com/quote | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/quote.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/quote.schemaMarkup.json |
| https://aiforpowersports.com/powersports-call-coaching | No change. Current schema is complete and has no "lead". | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/powersports-call-coaching.schemaMarkup.json |
| https://aiforpowersports.com/call-coach-demo | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/call-coach-demo.schema.json | /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/schema/rollback/call-coach-demo.schemaMarkup.json |

## 5. Checks

Word-boundary grep for lead/leads (the CSS class `rs-lead` does not count) and a managemychurch check, run on every paste file:

| Paste file | "lead"/"leads" words | managemychurch |
|---|---|---|
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/highlevel/aiforpowersports-home.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/highlevel/aiforpowersports-rockstarai-sales.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/highlevel/aiforpowersports-rockstarai-bdc.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/highlevel/aiforpowersports-rockstarai-service.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/highlevel/aiforpowersports-rockstarai-reception.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/ai-tools.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/powersports-ai-comparison-page.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/choose-your-ai-demo.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/customer-engagement-calculator.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/contact.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rockstar-ai-text-message-demo.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rockstar-ai-text-message-demo-thanks.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/voicedemo.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/about.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/motorcycle.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/atv-utv.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/marine.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/rv.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/multi-line.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/dealer-workspace.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/quote.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/powersports-call-coaching.html | 0 | 0 |
| /workspace/aiforpowersports-redesign/repo/live-paste-aiforpowersports-rebel-pro/extra-pages/call-coach-demo.html | 1 (.rockstar-designs-llc.workers.dev/coach-demo/leads) | 0 |

The only remaining "leads" is the hidden API URL in the /call-coach-demo script, left alone on purpose.

Render checks in the live HighLevel shell, 1440 and 390: all 5 redesigned pages have no horizontal scroll, no rounded corners, cream Rebel Pro background, Anton headlines, no visible "lead", and the Churches link goes to https://localchurchgathering.app. On phones the menu button's box measures 5px past the right edge (349 to 395), but the page does not scroll sideways and the button is fully visible in the screenshot. The aifordealers homepage measures 333 to 379.

Iframe pages, before vs after: /contact (2 iframes) and /rockstar-ai-text-message-demo (1 iframe) load the same iframes. The only pixel differences are the wording changes. /call-coach-demo renders identically except the footer link. /dealer-workspace and /quote are unchanged files.

After publishing, view source on each live page: no "lead" or "leads" as a word, including schema and SEO tags; every AI Audit button goes to https://aiaudit.rockstarinfo.com and opens in a new tab; the footer Churches link goes to https://localchurchgathering.app; no @mg.rockstarinfo.com.
