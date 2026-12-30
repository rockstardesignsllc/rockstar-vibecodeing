# aifordealers.com Rebel Pro: publish guide

Mat approved the homepage and Sales mockups and all of COPY.md on Dec 30, 2026 at 3:19 PM CT ("Good to go bro!"). The other 11 funnel pages are built in the same pattern. Nothing in this guide has been pasted into HighLevel yet.

- Funnel: **AI for Car Dealers**, id `Xl3v2rNm4ic95YK1mWeT`, location `hrsRmtnUmvqCKm3d01tx`.
- Branch: `aifordealers-rebel-pro`. Paste files: `/workspace/aifordealers-redesign/repo/live-paste-aifordealers-rebel-pro/highlevel/`.
- Stylesheet: `https://assets.rockstarinfo.com/aifordealers-rebel.css` is live (site-assets commit e830b20, a new file only, on top of bbdb96a). It returned 200 as text/css, and the bytes match the repo file. Every paste file loads it after `rockstarinfo-rebel.css`.
- The funnel's Custom CSS still holds the old master template (rockstar-master v1.2), inlined on every page. Leave it. The Rebel CSS overrides it. All 13 pages were rendered inside the live HighLevel shell with that CSS and the hosted stylesheet: no horizontal overflow and no rounded corners at 1440 or 390.

## 1. The 13 pages

Page IDs and custom-code element IDs were checked against the live page HTML fetched today and against the HighLevel page list for this funnel. All match `/workspace/site-fixes/branch/live-paste-2026-12-30/PUBLISH.md`.

Each rollback file is the current live Custom HTML, byte-for-byte, as of today.

| # | URL | HighLevel page ID | Custom-code element ID | Paste file | Rollback file |
|---|---|---|---|---|---|
| 1 | https://aifordealers.com/ | a9u1O6SQsqPr48ukatSb | custom-code-olNwl6IMFY | /workspace/aifordealers-redesign/repo/live-paste-aifordealers-rebel-pro/highlevel/aifordealers-home.html | /workspace/site-fixes/branch/live-paste-2026-12-30/highlevel/aifordealers-home.html |
| 2 | https://aifordealers.com/rockstarai-sales | 9dc8YaZvDfQATXtKd26k | custom-code-LmqWXhgFHD | /workspace/aifordealers-redesign/repo/live-paste-aifordealers-rebel-pro/highlevel/aifordealers-rockstarai-sales.html | /workspace/site-fixes/branch/live-paste-2026-12-30/highlevel/aifordealers-rockstarai-sales.html |
| 3 | https://aifordealers.com/rockstarai-bdc | WNAB82RtrSpuXgTw2MHP | custom-code-jGvvFbq9_F | /workspace/aifordealers-redesign/repo/live-paste-aifordealers-rebel-pro/highlevel/aifordealers-rockstarai-bdc.html | /workspace/site-fixes/branch/live-paste-2026-12-30/highlevel/aifordealers-rockstarai-bdc.html |
| 4 | https://aifordealers.com/rockstarai-service | quELu7LeTou7efnvu3R0 | custom-code-gmpuCJlVWG | /workspace/aifordealers-redesign/repo/live-paste-aifordealers-rebel-pro/highlevel/aifordealers-rockstarai-service.html | /workspace/site-fixes/branch/live-paste-2026-12-30/highlevel/aifordealers-rockstarai-service.html |
| 5 | https://aifordealers.com/rockstarai-reception | udfbodNXsBGKGUqwqAF0 | custom-code-xMIyemsaMh | /workspace/aifordealers-redesign/repo/live-paste-aifordealers-rebel-pro/highlevel/aifordealers-rockstarai-reception.html | /workspace/site-fixes/branch/live-paste-2026-12-30/highlevel/aifordealers-rockstarai-reception.html |
| 6 | https://aifordealers.com/rockstar-tech-page | 0rM7IIqryK0CXXBRzGZs | custom-code-pp0B2Ay64_ | /workspace/aifordealers-redesign/repo/live-paste-aifordealers-rebel-pro/highlevel/aifordealers-rockstar-tech-page.html | /workspace/site-fixes/branch/live-paste-2026-12-30/highlevel/aifordealers-rockstar-tech-page.html |
| 7 | https://aifordealers.com/pricing | pqbWRcoXLjmVsyVpEqkj | custom-code-FUG4B_euM7 | /workspace/aifordealers-redesign/repo/live-paste-aifordealers-rebel-pro/highlevel/aifordealers-pricing.html | /workspace/site-fixes/branch/live-paste-2026-12-30/highlevel/aifordealers-pricing.html |
| 8 | https://aifordealers.com/best-ai-for-car-dealerships | jMA3B4OX6GESwjIMi2tg | custom-code-7_sDeChWNy | /workspace/aifordealers-redesign/repo/live-paste-aifordealers-rebel-pro/highlevel/aifordealers-best-ai-for-car-dealerships.html | /workspace/site-fixes/branch/live-paste-2026-12-30/highlevel/aifordealers-best-ai-for-car-dealerships.html |
| 9 | https://aifordealers.com/dealer-results | ERYTi8wz4lvHR2homzKF | custom-code-0MkUJpEAVJ | /workspace/aifordealers-redesign/repo/live-paste-aifordealers-rebel-pro/highlevel/aifordealers-dealer-results.html | /workspace/site-fixes/branch/live-paste-2026-12-30/highlevel/aifordealers-dealer-results.html |
| 10 | https://aifordealers.com/dealership-ai-faq | qRXMp84DAXItp77wMbv9 | custom-code-D4M4EpUzc5 | /workspace/aifordealers-redesign/repo/live-paste-aifordealers-rebel-pro/highlevel/aifordealers-dealership-ai-faq.html | /workspace/site-fixes/branch/live-paste-2026-12-30/highlevel/aifordealers-dealership-ai-faq.html |
| 11 | https://aifordealers.com/rockstarai-vs-impel | 628IDvloguLHrxRRAhsL | custom-code-RtLUw1pdhy | /workspace/aifordealers-redesign/repo/live-paste-aifordealers-rebel-pro/highlevel/aifordealers-rockstarai-vs-impel.html | /workspace/site-fixes/branch/live-paste-2026-12-30/highlevel/aifordealers-rockstarai-vs-impel.html |
| 12 | https://aifordealers.com/rockstarai-vs-numa | wz10pvOSk2d0QBXGS9xn | custom-code-QInQwxWm4U | /workspace/aifordealers-redesign/repo/live-paste-aifordealers-rebel-pro/highlevel/aifordealers-rockstarai-vs-numa.html | /workspace/site-fixes/branch/live-paste-2026-12-30/highlevel/aifordealers-rockstarai-vs-numa.html |
| 13 | https://aifordealers.com/rockstarai-vs-stella | G1UgO1mbMNdohvPqjI1H | custom-code-Y3S0fZm8Ie | /workspace/aifordealers-redesign/repo/live-paste-aifordealers-rebel-pro/highlevel/aifordealers-rockstarai-vs-stella.html | /workspace/site-fixes/branch/live-paste-2026-12-30/highlevel/aifordealers-rockstarai-vs-stella.html |

Reference screenshots, rendered in the live shell: `/workspace/aifordealers-redesign/mockups/final/aifordealers-<slug>-rebel-pro-desktop-1440.png` and `...-mobile-390.png`.

### Paste steps for each page
1. Open the page in the HighLevel editor. Before replacing anything, confirm the Custom HTML element ID matches the table. If the page was edited by hand since this morning, save that code first.
2. Replace the whole contents of that Custom HTML element with the paste file. Use a full-width section with no padding, the same setup used for rockstarinfo Rebel Pro.
3. Save and publish. Then open the live URL and compare it with the reference screenshot at desktop and phone widths.
4. Do the homepage first. If it doesn't match, paste its rollback file and stop.

None of the 13 pages has a form, calendar, or iframe inside its Custom HTML, so pasting can't break an embed. The demo, contact, and calculator forms live on other pages (see section 4).

### Schema
- JSON-LD that lived inside the Custom HTML is kept at the end of each paste file, with "lead" wording fixed: home (2 blocks), pricing, buyer guide, dealer results, FAQ, and the 3 comparison pages. Sales, BDC, Service, Reception, and AI Tools had no schema inside their Custom HTML.
- JSON-LD in the page header (page settings) stays as is, except on 3 pages where it contains "lead". Replace the page's header schema with the fixed file:

| Page | Fixed header schema |
|---|---|
| https://aifordealers.com/ | /workspace/aifordealers-redesign/schema-fixed/home.header-schema1.json |
| https://aifordealers.com/rockstarai-bdc | /workspace/aifordealers-redesign/schema-fixed/rockstarai-bdc.header-schema1.json |
| https://aifordealers.com/rockstar-tech-page | /workspace/aifordealers-redesign/schema-fixed/rockstar-tech-page.header-schema1.json |

Each page also has a site-wide Organization/WebSite header block. That block has no "lead" and needs no change.

## 2. SEO settings to type into HighLevel page settings

Only pages whose current title, description, or keywords contain "lead" are listed. Change the title and description in SEO settings. If the social (og) title or description repeats the old text, set it to the same new text. Leave every field not listed as it is.

| Page | Field | Current | New |
|---|---|---|---|
| https://aifordealers.com/ | Meta description | RockstarAI helps car dealers answer leads, handle phone calls, follow up by text, and book appointments. Get a free AI audit at AiFordealers.com. | RockstarAI helps car dealers answer inquiries, handle phone calls, follow up by text, and book appointments. Get a free AI audit at AiFordealers.com. |
| https://aifordealers.com/ | Keywords | ai for car dealers, dealership ai, automotive ai, ai bdc, ai receptionist for dealerships, dealership lead response, ai for dealerships, car dealer ai chat, rockstarai | ai for car dealers, dealership ai, automotive ai, ai bdc, ai receptionist for dealerships, dealership inquiry response, ai for dealerships, car dealer ai chat, rockstarai |
| https://aifordealers.com/rockstarai-bdc | Title | AI BDC for Car Dealers \| 12 Second Lead Response | AI BDC for Car Dealers \| 12 Second Inquiry Response |
| https://aifordealers.com/rockstarai-bdc | Meta description | RockstarAI BDC answers every AutoTrader, Cars.com, Facebook and website lead in 12 seconds, follows up until they answer and books the appointment. | RockstarAI BDC answers every AutoTrader, Cars.com, Facebook and website inquiry in 12 seconds, follows up until they answer and books the appointment. |
| https://aifordealers.com/rockstarai-bdc | Keywords | ai bdc, automotive bdc software, car dealer lead response, internet lead follow up, outsourced bdc alternative, dealership bdc ai, rockstarai bdc | ai bdc, automotive bdc software, car dealer inquiry response, internet inquiry follow up, outsourced bdc alternative, dealership bdc ai, rockstarai bdc |
| https://aifordealers.com/best-ai-for-car-dealerships | Meta description | A buyer's guide for dealership owners and GMs evaluating AI for lead response, phone calls, follow-up, and appointment booking. | A buyer's guide for dealership owners and GMs evaluating AI for inquiry response, phone calls, follow-up, and appointment booking. |
| https://aifordealers.com/dealer-results | Meta description | Discover what outcomes to track when using AI at your car dealership. RockstarAI covers lead response, phone calls, appointments, and follow-up. | Discover what outcomes to track when using AI at your car dealership. RockstarAI covers response speed, phone calls, appointments, and follow-up. |
| https://aifordealers.com/rockstarai-vs-impel | Meta description | Compare RockstarAI and Impel for dealership lead response, follow-up, phone calls, and appointments. Review product scope and try RockstarAI. | Compare RockstarAI and Impel for dealership inquiry response, follow-up, phone calls, and appointments. Review product scope and try RockstarAI. |

The other 8 pages (Sales, Service, Reception, AI Tools, Pricing, FAQ, vs Numa and vs STELLA) have no "lead" in their title, description, or keywords.

Internal HighLevel names, not shown on the site: the homepage is named "AI for Car Dealers | RockstarAI Answers Every Lead in 12 Seconds", the BDC page "AI BDC for Car Dealers | 12 Second Lead Response", and the funnel itself "AI for Car Dealers | RockstarAI Answers Every Lead in 12 Seconds". Renaming them is optional and doesn't change what visitors see.

## 3. Checks after publishing
- View source on each live page: no "lead" or "leads" as a word, including schema. The CSS class `rs-lead` doesn't count.
- Every AI Audit button goes to https://aiaudit.rockstarinfo.com and opens in a new tab.
- The footer "Churches" link goes to https://localchurchgathering.app.
- No @mg.rockstarinfo.com address anywhere.
- On AI Tools, the Call Coach button still reads "Book a Call Coach Demo". It carries `data-rs-keep-label="1"` so the shared script doesn't rename it to "Book a Meeting".

## 4. Linked pages in the same funnel that are not part of this redesign

All 8 pages below are in the same HighLevel funnel, Xl3v2rNm4ic95YK1mWeT. They were not redesigned. Each one links "Churches" in its footer to https://managemychurch.org, and that link should go to https://localchurchgathering.app. The old master CSS comment in the funnel Custom CSS also mentions managemychurch.org, but that is a comment, not a link.

| URL | HighLevel page ID | Custom-code element ID | Text fixes |
|---|---|---|---|
| https://aifordealers.com/about | jHbKGN7ZvebcdejyNB41 | custom-code-ZUMo8js-yB | "chased a lead or lost a deal" becomes "chased a customer or lost a deal". "when online leads were brand new" becomes "when online car shopping was brand new". "Catch every lead" becomes "Catch every inquiry". "No lead falls through the cracks again." becomes "No inquiry falls through the cracks again." "Average lead response" becomes "Average response". Eyebrow "Works with your lead sources" becomes "Works with your inquiry sources". "Every lead, from everywhere, answered." becomes "Every inquiry, from everywhere, answered." Header schema description "to make sure every lead gets a fast follow up" becomes "to make sure every inquiry gets a fast follow up" (fixed file: /workspace/aifordealers-redesign/schema-fixed/extra-about.header-schema1.json). Churches link to Gather. |
| https://aifordealers.com/contact | m8qVdQN6zEqwiz3WKRcC | custom-code-SWMZggU8wT | "You'll know exactly where your store is leaking leads." becomes "You'll know exactly where your store is losing deals." Churches link to Gather. This page has 2 iframes (the contact form and the booking calendar). Edit the text only and leave the iframe code alone. |
| https://aifordealers.com/automotive-call-coaching | DWUdCl72q0JgpcNKlv1R | custom-code-gKUGyl4l5R | "Responds to every lead in seconds and follows up until it books." becomes "Responds to every inquiry in seconds and follows up until it books." Churches link to Gather. |
| https://aifordealers.com/choose-your-ai-demo | r5IgxozcnJWnXm2G6JDU | custom-code-BXIEvJJyJp | "qualifies leads and keeps momentum going" becomes "qualifies shoppers and keeps momentum going". "Every lead gets an answer in seconds." becomes "Every inquiry gets an answer in seconds." "so no lead gets lost in translation" becomes "so no customer gets lost in translation". Churches link to Gather. |
| https://aifordealers.com/customer-engagement-calculator | TDVEiUchGunVGJvRrLVp | custom-code-Zyi3EJ2Kz5 | No "lead" on the page. Churches link to Gather. |
| https://aifordealers.com/automotive-ai-comparison-page (same page as /automotive-ai-comparison) | 2KaySNVmm6DlLnYwnxpI | custom-code-j1hAZsdeoq | "Works AutoTrader, Cars.com and Facebook leads" becomes "Works AutoTrader, Cars.com and Facebook inquiries". "Advertised lead response" becomes "Advertised response time". "Not a lead responder" becomes "Not an inquiry responder". "Jerry, a sales lead AI for independent dealers" becomes "Jerry, a sales AI for independent dealers". "Works every call, text and lead, not just site visitors" becomes "Works every call, text and inquiry, not just site visitors". "A captured lead isn't a booked appointment." becomes "A captured inquiry isn't a booked appointment." "Phone system, call tracking and lead routing to your reps" becomes "Phone system, call tracking and call routing to your reps". "AI that answers every call and works every lead first" becomes "AI that answers every call and works every inquiry first". "Voice, text, web chat and internet leads in one workforce" becomes "Voice, text, web chat and internet inquiries in one workforce". "Your leads call too. We pick up." becomes "Your shoppers call too. We pick up." "Live voice, text and lead follow-up built around your store" becomes "Live voice, text and inquiry follow-up built around your store". "Test both with the same lead. Then decide." becomes "Test both with the same inquiry. Then decide." "Inbound calls plus lead follow-up, text and booking" becomes "Inbound calls plus inquiry follow-up, text and booking". "Fast lead response" becomes "Fast inquiry response". "missed leads your dealership is leaving on the table" becomes "missed inquiries your dealership is leaving on the table". Meta description "on calls, texts, leads and service" becomes "on calls, texts, inquiries and service". Header schema has the same description (fixed file: /workspace/aifordealers-redesign/schema-fixed/extra-automotive-ai-comparison-page.header-schema1.json). Churches link to Gather. |
| https://aifordealers.com/voicedemo | hJwyoAtL3c3GBcvCvnbA | custom-code-gF1qGV6G_8 | No "lead" on the page. Churches link to Gather. |
| https://aifordealers.com/rockstar-ai-text-message-demo | 4MyvusnRGUEF7H37SbVX | custom-code-nbpn4qZTvX | "100% of leads answered" becomes "100% of inquiries answered". "what your leads would experience at 11 PM on a Saturday" becomes "what your shoppers would experience at 11 PM on a Saturday". "Imagine every lead getting this experience." becomes "Imagine every shopper getting this experience." "Every lead answered in seconds" becomes "Every inquiry answered in seconds". "No lead waits overnight." becomes "No shopper waits overnight." Churches link to Gather. This page has 1 iframe (the demo form). Edit the text only. |

Other pages in the same funnel that weren't on the list:
- /rockstar-ai-text-message-demo-thanks (7etWic80tkLijavw7YmI, custom-code-WM0RgV1kCG): "Now picture that on every lead in your store." and "see how many leads, calls and appointments". Churches links to ManageMyChurch.
- /ai-guide (xeEKKr4DatpECmCyEBEw, custom-code-L0_LY01bea): about 51 uses of "lead". No ManageMyChurch link in its custom code.
- /call-coach-demo (mFhHZfxMLNjJO8uDttxL): no "lead", but Churches links to ManageMyChurch.
- /calendar and /getstarted: no "lead" and no ManageMyChurch link found.
