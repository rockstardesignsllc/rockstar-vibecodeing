# getrockstarai.com Rebel Pro: publish guide

Mat approved the getrockstarai.com Rebel Pro redesign on Dec 30, 2026. His picks: the hero headline "EVERY MISSED CALL IS A LOST JOB." (option 1, "JOB." in red), and the product "RockstarAI Lead Response" renamed "RockstarAI Instant Response" everywhere on this site (nav, footer, cards, page titles, schema). The URL /rockstarai-lead-response stays the same so no links break. **Nothing in this guide has been pasted into HighLevel.** A browser agent does the pasting.

- Funnel: **AI for Small Business | RockstarAI Answers Every Call and Lead**, id `f3eerj0p4yVmo7yOsxRA`, location `hrsRmtnUmvqCKm3d01tx`. 14 pages. The funnel name itself still says "Lead". It is not shown on the site. Renaming it is optional and not part of this paste.
- Branch: `getrockstarai-rebel-pro`. Files: `/workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/`.
- Stylesheet: `https://assets.rockstarinfo.com/getrockstarai-rebel.css` is live (site-assets commit f27d9cf, a new file only, on top of a68c5a3). It returns 200 as text/css and the bytes match the repo file. Each of the 5 redesigned paste files loads `rockstarinfo-rebel.css`, then `aifordealers-rebel.css`, then `aiforpowersports-rebel.css`, then `getrockstarai-rebel.css`.
- Page IDs and Custom HTML element IDs come from the live page data fetched Dec 30, 2026 (about 7:35 PM CT) and match `LIVE-NOTES.md`.
- Every rollback file is the live Custom HTML, byte for byte, from that fetch. The live pages were unchanged since the 7:21 PM CT capture.
- The funnel's Custom CSS still holds the old master template. Leave it. The Rebel CSS overrides it.

## 1. The 5 redesigned pages (Rebel Pro)

| # | URL | HighLevel page ID | Custom-code element ID | Paste file | Rollback file |
|---|---|---|---|---|---|
| 1 | https://getrockstarai.com/ | PLgJA4jxJmauRnilMzl3 | custom-code-5jy61Lgw5P | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/highlevel/getrockstarai-home.html | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/rollback/getrockstarai-home.html |
| 2 | https://getrockstarai.com/rockstarai-reception | auUJDAYNFIvbXgn5wV0s | custom-code-hWvkTkI7n3 | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/highlevel/getrockstarai-rockstarai-reception.html | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/rollback/getrockstarai-rockstarai-reception.html |
| 3 | https://getrockstarai.com/rockstarai-lead-response | Lop1i4F3ZJuizhAC1Wnh | custom-code-uSEqYqcWx- | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/highlevel/getrockstarai-rockstarai-lead-response.html | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/rollback/getrockstarai-rockstarai-lead-response.html |
| 4 | https://getrockstarai.com/rockstarai-booking | mIcBaKgWQNtBaVQjM14X | custom-code-rcJLheiiwN | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/highlevel/getrockstarai-rockstarai-booking.html | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/rollback/getrockstarai-rockstarai-booking.html |
| 5 | https://getrockstarai.com/rockstarai-follow-up | 4uHja7dFCHpQtr3VH7mc | custom-code-jrkMehKFSD | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/highlevel/getrockstarai-rockstarai-follow-up.html | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/rollback/getrockstarai-rockstarai-follow-up.html |

Reference screenshots, rendered in the live HighLevel shell with the hosted stylesheet: `/workspace/getrockstarai-redesign/mockups/final/getrockstarai-<slug>-rebel-pro-desktop-1440.png` and `...-mobile-390.png`.

- Homepage hero: "EVERY MISSED CALL / IS A LOST / JOB." with JOB. in red. Matches the approved option 1 mockup. The product card, nav and footer say "RockstarAI Instant Response".
- Reception matches the approved Reception mockup, with the rename applied.
- Instant Response (/rockstarai-lead-response), Booking and Follow Up follow the Reception layout, with the live copy of each page and "lead" replaced by "inquiry". Each keeps its own live text conversation in the poster: Sunday 8:31 PM AC inquiry, Wednesday 10:02 AM reschedule, Thursday 11:20 AM quote check in.
- Follow Up: "wakes up old leads" becomes "wakes up old inquiries" in the hero and the chip. The Follow Up card on other pages says "wakes up past customers", the wording from the approved copy.
- No inline JSON-LD in the paste files. Schema is set once, in the page schema setting (section 4).
- None of the 5 pages has a form, calendar or iframe in its Custom HTML.

### Paste steps for each redesigned page
1. Open the page in the HighLevel editor. Confirm the Custom HTML element ID matches the table. If the code differs from the rollback file, save the editor version first.
2. Replace the whole contents of that Custom HTML element with the paste file. Use a full-width section with no padding, the same setup as aifordealers and aiforpowersports Rebel Pro.
3. Replace the page schema (section 4) and apply any SEO change (section 3).
4. Save and publish. Open the live URL and compare it with the reference screenshot at desktop and phone widths.
5. Do the homepage first. If it does not match, paste its rollback file and stop.

## 2. The 9 text-fix pages (design unchanged)

Only wording and links change, including the rename to "RockstarAI Instant Response" and the footer Churches link. Scripts, styles, iframes and forms are byte for byte the same as the rollback file (checked by script).

| # | URL | HighLevel page ID | Custom-code element ID | Paste file | Rollback file |
|---|---|---|---|---|---|
| 1 | https://getrockstarai.com/rockstar-tech-page | QFIiHILmtpvZoIfnXa0T | custom-code-hINYs8a5qg | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/rockstar-tech-page.html | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/rollback/rockstar-tech-page.html |
| 2 | https://getrockstarai.com/home-services | hY1eYc8V9Qh1LuurmEGi | custom-code-KaElVjwDaN | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/home-services.html | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/rollback/home-services.html |
| 3 | https://getrockstarai.com/tattoo-piercing | WvLd92Nwk3vni2JnB5tz | custom-code-pXk-0DRPs7 | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/tattoo-piercing.html | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/rollback/tattoo-piercing.html |
| 4 | https://getrockstarai.com/restaurants | HLPuc8kIT2UdjE7Rc4ja | custom-code-6qMR_LYUzc | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/restaurants.html | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/rollback/restaurants.html |
| 5 | https://getrockstarai.com/missed-call-calculator | 6nL8owUxg5aYoaQnIfmx | custom-code-OZrrhyJzYr | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/missed-call-calculator.html | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/rollback/missed-call-calculator.html |
| 6 | https://getrockstarai.com/choose-your-ai-demo | aUlPf2ngzYUWNe2XMYXr | custom-code-zaIPvKUu02 | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/choose-your-ai-demo.html | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/rollback/choose-your-ai-demo.html |
| 7 | https://getrockstarai.com/voicedemo | 6SRDZ2Wt7ShguaxDEKHa | custom-code-tHApg28Zlh | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/voicedemo.html | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/rollback/voicedemo.html |
| 8 | https://getrockstarai.com/about | ooLI9UYMJ2udDXUo66JE | custom-code-ACQs90Wgvu | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/about.html | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/rollback/about.html |
| 9 | https://getrockstarai.com/contact | Vla3okAqUqprL2YoPSzr | custom-code-c1KGN6y0Fx | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/contact.html | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/rollback/contact.html |

### What changed on each text-fix page

- **https://getrockstarai.com/rockstar-tech-page**: 14 replacement(s), 15 changed line(s). The section anchor id "lead-response" became "instant-response". Nothing on the site links to #lead-response.
  - 1x: `Reception, Lead Response, Booking and Follow Up.` becomes `Reception, Instant Response, Booking and Follow Up.`
  - 1x: `<div class="rs-chat__time">New website lead</div>` becomes `<div class="rs-chat__time">New website inquiry</div>`
  - 1x: `id="lead-response"` becomes `id="instant-response"`
  - 1x: `<span class="rs-eyebrow">RockstarAI Lead Response</span>` becomes `<span class="rs-eyebrow">RockstarAI Instant Response</span>`
  - 1x: `<h2 class="rs-h2">Every lead answered in 12 seconds.</h2>` becomes `<h2 class="rs-h2">Every inquiry answered in 12 seconds.</h2>`
  - 1x: `Website forms, Google, Facebook and Instagram leads get a real answer in seconds` becomes `Website forms, Google, Facebook and Instagram inquiries get a real answer in seconds`
  - 1x: `<li>Every lead source in one place</li>` becomes `<li>Every inquiry source in one place</li>`
  - 1x: `>See RockstarAI Lead Response</a>` becomes `>See RockstarAI Instant Response</a>`
  - 1x: `Chases every quote, wakes up old leads, brings back past customers` becomes `Chases every quote, wakes up old inquiries, brings back past customers`
  - 1x: `<li>Old leads turned into new jobs</li>` becomes `<li>Old inquiries turned into new jobs</li>`
  - 1x: `Most businesses start with Reception or Lead Response and add more` becomes `Most businesses start with Reception or Instant Response and add more`
  - 2x: `RockstarAI Lead Response` becomes `RockstarAI Instant Response`
  - 1x: `<a href="https://managemychurch.org">Churches</a>` becomes `<a href="https://localchurchgathering.app">Churches</a>`
- **https://getrockstarai.com/home-services**: 7 replacement(s), 7 changed line(s).
  - 3x: `RockstarAI Lead Response` becomes `RockstarAI Instant Response`
  - 1x: `<span class="rs-num">LEADS</span>` becomes `<span class="rs-num">INQUIRIES</span>`
  - 1x: `Replies to every web form, Google and Facebook lead in 12 seconds.` becomes `Replies to every web form, Google and Facebook inquiry in 12 seconds.`
  - 1x: `Chases quotes, wakes up old leads and asks happy customers for reviews.` becomes `Chases quotes, wakes up past customers and asks happy customers for reviews.`
  - 1x: `<a href="https://managemychurch.org">Churches</a>` becomes `<a href="https://localchurchgathering.app">Churches</a>`
- **https://getrockstarai.com/tattoo-piercing**: 7 replacement(s), 7 changed line(s).
  - 3x: `RockstarAI Lead Response` becomes `RockstarAI Instant Response`
  - 1x: `<span class="rs-num">LEADS</span>` becomes `<span class="rs-num">INQUIRIES</span>`
  - 1x: `Replies to every web form, Google and Facebook lead in 12 seconds.` becomes `Replies to every web form, Google and Facebook inquiry in 12 seconds.`
  - 1x: `Chases quotes, wakes up old leads and asks happy customers for reviews.` becomes `Chases quotes, wakes up past customers and asks happy customers for reviews.`
  - 1x: `<a href="https://managemychurch.org">Churches</a>` becomes `<a href="https://localchurchgathering.app">Churches</a>`
- **https://getrockstarai.com/restaurants**: 7 replacement(s), 7 changed line(s).
  - 3x: `RockstarAI Lead Response` becomes `RockstarAI Instant Response`
  - 1x: `<span class="rs-num">LEADS</span>` becomes `<span class="rs-num">INQUIRIES</span>`
  - 1x: `Replies to every web form, Google and Facebook lead in 12 seconds.` becomes `Replies to every web form, Google and Facebook inquiry in 12 seconds.`
  - 1x: `Chases quotes, wakes up old leads and asks happy customers for reviews.` becomes `Chases quotes, wakes up past customers and asks happy customers for reviews.`
  - 1x: `<a href="https://managemychurch.org">Churches</a>` becomes `<a href="https://localchurchgathering.app">Churches</a>`
- **https://getrockstarai.com/missed-call-calculator**: 10 replacement(s), 10 changed line(s). Calculator script unchanged. The slider label and its aria-label now say "Calls and inquiries per week".
  - 2x: `Calls and leads per week` becomes `Calls and inquiries per week`
  - 1x: `looks at your actual calls, texts and leads and shows you` becomes `looks at your actual calls, texts and inquiries and shows you`
  - 3x: `RockstarAI Lead Response` becomes `RockstarAI Instant Response`
  - 1x: `<span class="rs-num">LEADS</span>` becomes `<span class="rs-num">INQUIRIES</span>`
  - 1x: `Replies to every web form, Google and Facebook lead in 12 seconds.` becomes `Replies to every web form, Google and Facebook inquiry in 12 seconds.`
  - 1x: `Chases quotes, wakes up old leads and asks happy customers for reviews.` becomes `Chases quotes, wakes up past customers and asks happy customers for reviews.`
  - 1x: `<a href="https://managemychurch.org">Churches</a>` becomes `<a href="https://localchurchgathering.app">Churches</a>`
- **https://getrockstarai.com/choose-your-ai-demo**: 7 replacement(s), 7 changed line(s).
  - 1x: `qualifies leads and keeps momentum going` becomes `qualifies customers and keeps momentum going`
  - 1x: `No customer ever waits. Every lead gets an answer in seconds.` becomes `No customer ever waits. Every inquiry gets an answer in seconds.`
  - 1x: `so no lead gets lost in translation` becomes `so no customer gets lost in translation`
  - 2x: `RockstarAI Lead Response` becomes `RockstarAI Instant Response`
  - 1x: `Chases quotes, wakes up old leads and asks happy customers for reviews.` becomes `Chases quotes, wakes up past customers and asks happy customers for reviews.`
  - 1x: `<a href="https://managemychurch.org">Churches</a>` becomes `<a href="https://localchurchgathering.app">Churches</a>`
- **https://getrockstarai.com/voicedemo**: 4 replacement(s), 4 changed line(s).
  - 1x: `>See Lead Response</a>` becomes `>See Instant Response</a>`
  - 2x: `RockstarAI Lead Response` becomes `RockstarAI Instant Response`
  - 1x: `<a href="https://managemychurch.org">Churches</a>` becomes `<a href="https://localchurchgathering.app">Churches</a>`
- **https://getrockstarai.com/about**: 12 replacement(s), 12 changed line(s).
  - 1x: `follow up on every lead and book more jobs` becomes `follow up on every inquiry and book more jobs`
  - 1x: `never chased a lead, run a schedule` becomes `never chased a customer, run a schedule`
  - 1x: `when online leads were brand new` becomes `when online shopping was brand new`
  - 1x: `An AI workforce for Reception, Lead Response, Booking and Follow Up` becomes `An AI workforce for Reception, Instant Response, Booking and Follow Up`
  - 1x: `<h3 class="rs-h3">Catch every lead</h3>` becomes `<h3 class="rs-h3">Catch every inquiry</h3>`
  - 1x: `<span>Average lead response</span>` becomes `<span>Average response</span>`
  - 1x: `<!-- LEAD SOURCES -->` becomes `<!-- INQUIRY SOURCES -->`
  - 1x: `Works with your lead sources` becomes `Works with your inquiry sources`
  - 1x: `Every lead, from everywhere, answered.` becomes `Every inquiry, from everywhere, answered.`
  - 2x: `RockstarAI Lead Response` becomes `RockstarAI Instant Response`
  - 1x: `<a href="https://managemychurch.org">Churches</a>` becomes `<a href="https://localchurchgathering.app">Churches</a>`
- **https://getrockstarai.com/contact**: 4 replacement(s), 4 changed line(s). 2 iframes (contact form and booking calendar).
  - 1x: `You'll know exactly where your business is leaking leads.` becomes `You'll know exactly where your business is leaking jobs.`
  - 2x: `RockstarAI Lead Response` becomes `RockstarAI Instant Response`
  - 1x: `<a href="https://managemychurch.org">Churches</a>` becomes `<a href="https://localchurchgathering.app">Churches</a>`

Paste steps: confirm the page ID and element ID, compare the editor code with the rollback file, replace only that Custom HTML element with the paste file, keep the existing section width and padding, then save and publish. Check the footer Churches link and any form or iframe. Do not submit test forms.

## 3. SEO settings to type into HighLevel page settings

Only pages whose current title, description or keywords contain "lead" or "Lead Response" are listed. Where the social title or description (og:title, og:description) repeats the old text, set it to the same new text. Leave every other field as it is. The canonical URL of /rockstarai-lead-response stays as it is.

| Page | Field | Current | New |
|---|---|---|---|
| https://getrockstarai.com/ | Title | AI for Small Business \| RockstarAI Answers Every Call and Lead | AI for Small Business \| RockstarAI Answers Every Call and Inquiry |
| https://getrockstarai.com/ | Meta description | RockstarAI answers every call, text and web lead in seconds and books the appointment. Built for plumbers, home services and local businesses. Live in 14 days. | RockstarAI answers every call, text and web inquiry in seconds and books the appointment. Built for plumbers, home services and local businesses. Live in 14 days. |
| https://getrockstarai.com/ | Keywords | ai for small business, ai receptionist, ai answering service, ai for plumbers, ai for home services, missed calls, ai lead response, ai appointment booking, rockstarai | ai for small business, ai receptionist, ai answering service, ai for plumbers, ai for home services, missed calls, ai instant response, ai appointment booking, rockstarai |
| https://getrockstarai.com/rockstar-tech-page | Title | RockstarAI Tools \| AI Reception, Lead Response, Booking, Follow Up | RockstarAI Tools \| AI Reception, Instant Response, Booking, Follow Up |
| https://getrockstarai.com/rockstar-tech-page | Meta description | Four AI tools that answer every call, text, web lead and DM, book the appointment and chase every quote. Phone, text, web, email and social, 24/7. | Four AI tools that answer every call, text, web inquiry and DM, book the appointment and chase every quote. Phone, text, web, email and social, 24/7. |
| https://getrockstarai.com/rockstar-tech-page | Keywords | rockstarai tools, ai receptionist, ai lead response, ai appointment booking, ai follow up, ai for small business, ai text messaging, voice ai | rockstarai tools, ai receptionist, ai instant response, ai appointment booking, ai follow up, ai for small business, ai text messaging, voice ai |
| https://getrockstarai.com/rockstarai-lead-response | Title | AI Lead Response \| RockstarAI Answers Every Lead in 12 Seconds | AI Instant Response \| RockstarAI Answers Every Inquiry in 12 Seconds |
| https://getrockstarai.com/rockstarai-lead-response | Meta description | RockstarAI Lead Response replies to every web form, Google, Facebook and Instagram lead in 12 seconds, qualifies it and books the appointment. | RockstarAI Instant Response replies to every web form, Google, Facebook and Instagram inquiry in 12 seconds, qualifies it and books the appointment. |
| https://getrockstarai.com/rockstarai-lead-response | Keywords | ai lead response, speed to lead, instant lead response, ai lead follow up, facebook lead response, google lead response, rockstarai lead response | ai instant response, speed to inquiry, instant inquiry response, ai inquiry follow up, facebook inquiry response, google inquiry response, rockstarai instant response |
| https://getrockstarai.com/rockstarai-follow-up | Meta description | RockstarAI Follow Up chases every quote, wakes up old leads, brings back past customers and asks happy customers for Google reviews. Done for you. | RockstarAI Follow Up chases every quote, wakes up old inquiries, brings back past customers and asks happy customers for Google reviews. Done for you. |

The other 10 pages have no "lead" in their title, description or keywords.

## 4. Page schema to paste

On getrockstarai.com the schema lives in the HighLevel page schema setting (schemaMarkup), not in the Custom HTML. All 14 pages already have real schema (Organization, WebSite, WebPage, breadcrumbs, Service and FAQ blocks). Six of them contain "lead" or "Lead Response". For those six, the new schema is the current schema with only that wording changed, including the rename to "RockstarAI Instant Response". The FAQ text in the schema matches the FAQ on the page. The other 8 pages have no "lead" in their schema and stay as they are. Rollback copies of the current schema are in `/workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/rollback/`.

For each page marked "Replace", replace the page schema with the file contents (the JSON only, no script tag).

| Page | Schema file | Rollback file |
|---|---|---|
| https://getrockstarai.com/ | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/home.schema.json | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/rollback/home.schemaMarkup.json |
| https://getrockstarai.com/rockstarai-reception | No change. Current schema has no "lead". | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/rollback/rockstarai-reception.schemaMarkup.json |
| https://getrockstarai.com/rockstarai-lead-response | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/rockstarai-lead-response.schema.json | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/rollback/rockstarai-lead-response.schemaMarkup.json |
| https://getrockstarai.com/rockstarai-booking | No change. Current schema has no "lead". | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/rollback/rockstarai-booking.schemaMarkup.json |
| https://getrockstarai.com/rockstarai-follow-up | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/rockstarai-follow-up.schema.json | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/rollback/rockstarai-follow-up.schemaMarkup.json |
| https://getrockstarai.com/rockstar-tech-page | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/rockstar-tech-page.schema.json | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/rollback/rockstar-tech-page.schemaMarkup.json |
| https://getrockstarai.com/home-services | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/home-services.schema.json | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/rollback/home-services.schemaMarkup.json |
| https://getrockstarai.com/tattoo-piercing | No change. Current schema has no "lead". | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/rollback/tattoo-piercing.schemaMarkup.json |
| https://getrockstarai.com/restaurants | No change. Current schema has no "lead". | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/rollback/restaurants.schemaMarkup.json |
| https://getrockstarai.com/missed-call-calculator | No change. Current schema has no "lead". | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/rollback/missed-call-calculator.schemaMarkup.json |
| https://getrockstarai.com/choose-your-ai-demo | No change. Current schema has no "lead". | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/rollback/choose-your-ai-demo.schemaMarkup.json |
| https://getrockstarai.com/voicedemo | No change. Current schema has no "lead". | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/rollback/voicedemo.schemaMarkup.json |
| https://getrockstarai.com/about | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/about.schema.json | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/rollback/about.schemaMarkup.json |
| https://getrockstarai.com/contact | No change. Current schema has no "lead". | /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/rollback/contact.schemaMarkup.json |

## 5. Checks

Word-boundary grep for lead/leads and a managemychurch check, run on every paste file and schema file. The CSS class `rs-lead` does not count. The URL slug /rockstarai-lead-response is allowed and left unchanged on purpose.

| File | URL slug /rockstarai-lead-response (allowed) | Other "lead"/"leads" words | managemychurch |
|---|---|---|---|
| /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/highlevel/getrockstarai-home.html | 3 | 0 | 0 |
| /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/highlevel/getrockstarai-rockstarai-reception.html | 3 | 0 | 0 |
| /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/highlevel/getrockstarai-rockstarai-lead-response.html | 2 | 0 | 0 |
| /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/highlevel/getrockstarai-rockstarai-booking.html | 3 | 0 | 0 |
| /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/highlevel/getrockstarai-rockstarai-follow-up.html | 3 | 0 | 0 |
| /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/rockstar-tech-page.html | 3 | 0 | 0 |
| /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/home-services.html | 3 | 0 | 0 |
| /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/tattoo-piercing.html | 3 | 0 | 0 |
| /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/restaurants.html | 3 | 0 | 0 |
| /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/missed-call-calculator.html | 3 | 0 | 0 |
| /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/choose-your-ai-demo.html | 3 | 0 | 0 |
| /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/voicedemo.html | 3 | 0 | 0 |
| /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/about.html | 2 | 0 | 0 |
| /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/extra-pages/contact.html | 2 | 0 | 0 |
| /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/about.schema.json | 0 | 0 | 0 |
| /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/home-services.schema.json | 0 | 0 | 0 |
| /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/home.schema.json | 2 | 0 | 0 |
| /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/rockstar-tech-page.schema.json | 2 | 0 | 0 |
| /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/rockstarai-follow-up.schema.json | 0 | 0 | 0 |
| /workspace/getrockstarai-redesign/repo/live-paste-getrockstarai-rebel-pro/schema/rockstarai-lead-response.schema.json | 10 | 0 | 0 |

Render checks in the live HighLevel shell, 1440 and 390, with the hosted `getrockstarai-rebel.css`:

- home desktop-1440: h1 "EVERY MISSED CALL / IS A LOST / JOB." (Anton), background rgb(243, 234, 215), scroll width 1440 of 1440, rounded elements 0, overflowing elements 0, visible "lead" 0, Churches link https://localchurchgathering.app/, failed requests 0.
- home mobile-390: h1 "EVERY MISSED CALL / IS A LOST / JOB." (Anton), background rgb(243, 234, 215), scroll width 390 of 390, rounded elements 0, overflowing elements 0, visible "lead" 0, Churches link https://localchurchgathering.app/, failed requests 0.
- rockstarai-reception desktop-1440: h1 "EVERY CALL / ANSWERED. / EVERY TIME." (Anton), background rgb(243, 234, 215), scroll width 1440 of 1440, rounded elements 0, overflowing elements 0, visible "lead" 0, Churches link https://localchurchgathering.app/, failed requests 0.
- rockstarai-reception mobile-390: h1 "EVERY CALL / ANSWERED. / EVERY TIME." (Anton), background rgb(243, 234, 215), scroll width 390 of 390, rounded elements 0, overflowing elements 0, visible "lead" 0, Churches link https://localchurchgathering.app/, failed requests 0.
- rockstarai-lead-response desktop-1440: h1 "EVERY INQUIRY / ANSWERED IN / 12 SECONDS." (Anton), background rgb(243, 234, 215), scroll width 1440 of 1440, rounded elements 0, overflowing elements 0, visible "lead" 0, Churches link https://localchurchgathering.app/, failed requests 0.
- rockstarai-lead-response mobile-390: h1 "EVERY INQUIRY / ANSWERED IN / 12 SECONDS." (Anton), background rgb(243, 234, 215), scroll width 390 of 390, rounded elements 0, overflowing elements 0, visible "lead" 0, Churches link https://localchurchgathering.app/, failed requests 0.
- rockstarai-booking desktop-1440: h1 "A FULL CALENDAR / WITHOUT THE / PHONE TAG." (Anton), background rgb(243, 234, 215), scroll width 1440 of 1440, rounded elements 0, overflowing elements 0, visible "lead" 0, Churches link https://localchurchgathering.app/, failed requests 0.
- rockstarai-booking mobile-390: h1 "A FULL CALENDAR / WITHOUT THE / PHONE TAG." (Anton), background rgb(243, 234, 215), scroll width 390 of 390, rounded elements 0, overflowing elements 0, visible "lead" 0, Churches link https://localchurchgathering.app/, failed requests 0.
- rockstarai-follow-up desktop-1440: h1 "THE MONEY IS / IN THE / FOLLOW UP." (Anton), background rgb(243, 234, 215), scroll width 1440 of 1440, rounded elements 0, overflowing elements 0, visible "lead" 0, Churches link https://localchurchgathering.app/, failed requests 0.
- rockstarai-follow-up mobile-390: h1 "THE MONEY IS / IN THE / FOLLOW UP." (Anton), background rgb(243, 234, 215), scroll width 390 of 390, rounded elements 0, overflowing elements 0, visible "lead" 0, Churches link https://localchurchgathering.app/, failed requests 0.

All 5 redesigned pages: no horizontal scroll, no rounded corners, cream Rebel Pro background, Anton headlines, no visible "lead", and the Churches link goes to https://localchurchgathering.app.

Iframe page /contact, before vs after: both iframes load before and after (the contact form https://app.rockstarinfo.com/widget/form/2yIvMgEpgeJwERIO9o92 and the booking calendar https://app.rockstarinfo.com/widget/bookings/rockstarai). The desktop screenshots are pixel identical, because the changed sentence wraps the same way at that width. On mobile the only pixel differences are the wording changes: "leaking leads" becomes "leaking jobs", and the footer link "RockstarAI Lead Response" becomes "RockstarAI Instant Response", which reflows the footer links. Screenshots: `mockups/final/check-contact-before-*.png` and `mockups/final/check-contact-after-*.png`.

After publishing, view source on each live page: no "lead" or "leads" as a word, including schema and SEO tags, apart from the URL slug /rockstarai-lead-response; every AI Audit button goes to https://aiaudit.rockstarinfo.com and opens in a new tab; the footer Churches link goes to https://localchurchgathering.app; the product reads "RockstarAI Instant Response"; no @mg.rockstarinfo.com.
