# getrockstarai.com: live-site notes (checked Dec 30, 2026, about 7:30 PM CT)

## Funnel page list

HighLevel funnel **AI for Small Business | RockstarAI Answers Every Call and Lead**, id `f3eerj0p4yVmo7yOsxRA`, location `hrsRmtnUmvqCKm3d01tx`. The HighLevel page list returns **14 pages**, and the sitemap lists the same 14. Unlike aifordealers and aiforpowersports, there are no hidden extra pages. The funnel name itself says "Lead".

| # | URL | Page ID | Custom-code element | Plan |
|---|---|---|---|---|
| 1 | https://getrockstarai.com/ | PLgJA4jxJmauRnilMzl3 | custom-code-5jy61Lgw5P | Rebel Pro redesign (mocked up) |
| 2 | https://getrockstarai.com/rockstar-tech-page | QFIiHILmtpvZoIfnXa0T | custom-code-hINYs8a5qg | Rebel Pro redesign (AI Tools overview) |
| 3 | https://getrockstarai.com/rockstarai-reception | auUJDAYNFIvbXgn5wV0s | custom-code-hWvkTkI7n3 | Rebel Pro redesign (mocked up as the inner page) |
| 4 | https://getrockstarai.com/rockstarai-lead-response | Lop1i4F3ZJuizhAC1Wnh | custom-code-uSEqYqcWx- | Rebel Pro redesign |
| 5 | https://getrockstarai.com/rockstarai-booking | mIcBaKgWQNtBaVQjM14X | custom-code-rcJLheiiwN | Rebel Pro redesign |
| 6 | https://getrockstarai.com/rockstarai-follow-up | 4uHja7dFCHpQtr3VH7mc | custom-code-jrkMehKFSD | Rebel Pro redesign |
| 7 | https://getrockstarai.com/home-services | hY1eYc8V9Qh1LuurmEGi | custom-code-KaElVjwDaN | Rebel Pro redesign (industry) or text cleanup |
| 8 | https://getrockstarai.com/tattoo-piercing | WvLd92Nwk3vni2JnB5tz | custom-code-pXk-0DRPs7 | Rebel Pro redesign (industry) or text cleanup |
| 9 | https://getrockstarai.com/restaurants | HLPuc8kIT2UdjE7Rc4ja | custom-code-6qMR_LYUzc | Rebel Pro redesign (industry) or text cleanup |
| 10 | https://getrockstarai.com/missed-call-calculator | 6nL8owUxg5aYoaQnIfmx | custom-code-OZrrhyJzYr | Text cleanup, keep the calculator working |
| 11 | https://getrockstarai.com/choose-your-ai-demo | aUlPf2ngzYUWNe2XMYXr | custom-code-zaIPvKUu02 | Text cleanup |
| 12 | https://getrockstarai.com/voicedemo | 6SRDZ2Wt7ShguaxDEKHa | custom-code-tHApg28Zlh | Text cleanup |
| 13 | https://getrockstarai.com/about | ooLI9UYMJ2udDXUo66JE | custom-code-ACQs90Wgvu | Text cleanup |
| 14 | https://getrockstarai.com/contact | Vla3okAqUqprL2YoPSzr | custom-code-c1KGN6y0Fx | Text cleanup, keep the form (2 iframes) working |

The earlier publish guide only listed 6 of these pages. The other 8 (industry pages, calculator, demos, about, contact) are live and linked from the nav and footer.

## "lead" / "leads" counts per page

| Page | Visible text | Page title | Meta and social descriptions | Page schema (JSON-LD) |
|---|---|---|---|---|
| Home | 16 | 1 | 3 | 9 |
| rockstar-tech-page | 13 | 1 | 3 | 9 |
| rockstarai-reception | 8 | 0 | 0 | 0 |
| rockstarai-lead-response | 28 | 2 | 6 | 21 |
| rockstarai-booking | 8 | 0 | 0 | 0 |
| rockstarai-follow-up | 15 | 0 | 2 | 2 |
| home-services | 6 | 0 | 0 | 1 |
| tattoo-piercing | 6 | 0 | 0 | 0 |
| restaurants | 6 | 0 | 0 | 0 |
| missed-call-calculator | 8 | 0 | 0 | 0 |
| choose-your-ai-demo | 6 | 0 | 0 | 0 |
| voicedemo | 3 | 0 | 0 | 0 |
| about | 10 | 0 | 0 | 1 |
| contact | 3 | 0 | 0 | 0 |
| **Total** | **136** | **4** | **14** | **43** |

Much of the visible count is the product name and nav/footer label "RockstarAI Lead Response", which appears on every page. The URL slug /rockstarai-lead-response also contains "lead". Slugs are not counted above. Changing the slug would break links unless a redirect is added.

## ManageMyChurch links

Every one of the 14 pages has the footer link `<a href="https://managemychurch.org">Churches</a>`. "managemychurch" appears 3 times per page in the HTML (the link plus copies in the page data). It should point to https://localchurchgathering.app with the label "Churches". The mockups already do this.

## CSS

- Every page loads `rockstar-master.css` from assets.rockstarinfo.com, which is the current live design.
- The funnel also inlines the old master template CSS in the `<head>` of every page: a 41 KB style block with 329 `.rs-page` rules, the same block seen on the other funnels. That block caused the Rebel Pro leak on rockstarinfo.com.
- The mockups render inside the live HighLevel HTML, so that block is included. With rockstarinfo-rebel.css (which has the HL-master override, the dropdown hover fix and the hover bridge), aifordealers-rebel.css, aiforpowersports-rebel.css and the local getrockstarai-rebel.css, the renders show a cream background, square corners (0 rounded elements), Anton headlines and no horizontal overflow at 1440 or 390.

## Links

- All internal links on the 14 pages resolve. All external links return 200: aiaudit.rockstarinfo.com, the booking calendar app.rockstarinfo.com/widget/bookings/rockstarai, rockstarinfo.com and its 5 legal pages, aifordealers.com, aiforpowersports.com, managemychurch.org and localchurchgathering.app. No broken links found.
- Every AI Audit link on the live site already opens in a new tab (target="_blank").
- No @mg.rockstarinfo.com addresses and no visible email addresses on the site. No CRM names on the site. It already says "sends conversations to your CRM".
- Plain curl gets a Cloudflare challenge (403). Pages load normally with a browser user agent.

## Mockup notes

- The redesigned pages reuse the powersports Rebel stylesheet, so each paste loads rockstarinfo-rebel.css, aifordealers-rebel.css and aiforpowersports-rebel.css, then getrockstarai-rebel.css. getrockstarai-rebel.css only adds the calculator poster rows, the Google rating line and the 4-tile industry grid. It is now deployed at https://assets.rockstarinfo.com/getrockstarai-rebel.css.
- Mat picked the rename "RockstarAI Lead Response" to "RockstarAI Instant Response". getrockstarai-rebel.css is now deployed at https://assets.rockstarinfo.com/getrockstarai-rebel.css.
