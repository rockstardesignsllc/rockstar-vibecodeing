# 2027 GHL Pages

Paste-ready HTML for GoHighLevel. Each file goes into the GHL page at the slug listed below.

## Self-updating blocks

Some sections are wrapped in `<!-- rs-block:start <site>/<name> -->` ... `<!-- rs-block:end -->` and carry `data-rs-block` and `data-rs-v`.
Paste the whole page into GHL once. After that, change the block here, bump its `data-rs-v` and the page version stamp, run
`python3 pages-2027/build-blocks.py <site-assets folder>` and push the result to the `site-assets` branch. `rockstar-shared.js`
swaps the newer block into the live page; the pasted copy stays for search engines and as the backup.

Current blocks: `aifordealers/call-coach-demo` and `aiforpowersports/call-coach-demo` (the hidden Rex demo pages, between nav and footer; the form script sits outside the block), `aifordealers/automotive-call-coaching` and `aiforpowersports/powersports-call-coaching` (the whole page between
nav and footer), `aifordealers/ai-tools-call-coach`, `aiforpowersports/ai-tools-call-coach`, `rockstarinfo/solutions-call-coach`.

New menu and footer links reach pages pasted before the link existed through `LINKS` in `rockstar-shared.js`, and new blocks reach them through `INSERTS` (placed after a named element), so a re-paste is only needed for search engines to see the new copy.

## rockstarinfo.com (hub)

| File | Slug |
|---|---|
| 01-home.html | `/` |
| 02-about.html | `about` |
| 03-solutions.html | `solutions` |
| 04-industries.html | `industries` |
| 05-contact.html | `contact` |
| 06-speaking.html | `speaking` |
| 07-privacy-policy.html | `privacy-policy` |
| 08-tos.html | `tos` |
| 09-eula.html | `eula` |
| 10-disclaimer.html | `disclaimer` |
| 11-cookie-compliance-policy.html | `cookie-compliance-policy` |
| 12-isp.html | `isp` |
| 13-blog-header.html | not pasted: menu for the HighLevel blog, served as block `rockstarinfo/blog-header` by `rockstar-blog.js` |
| 14-blog-footer.html | not pasted: footer for the HighLevel blog, served as block `rockstarinfo/blog-footer` by `rockstar-blog.js` |

SEO for all 12 pages lives in `rockstarinfo/seo/rockstarinfo-seo.md`: the title, description, keywords, social image and JSON-LD schema for each page. The social images are in `rockstarinfo/social-images/`.

## aifordealers.com

| File | Slug |
|---|---|
| 01-home.html | `/` |
| 02-ai-tools.html | `rockstar-tech-page` |
| 03-compare-ai.html | `automotive-ai-comparison-page` |
| 04-ai-demos.html | `choose-your-ai-demo` |
| 05-payment-calculator.html | `customer-engagement-calculator` |
| 06-contact.html | `contact` |
| 07-rockstarai-sales.html | `rockstarai-sales` |
| 08-rockstarai-bdc.html | `rockstarai-bdc` |
| 09-rockstarai-service.html | `rockstarai-service` |
| 10-rockstarai-reception.html | `rockstarai-reception` |
| 11-rockstar-ai-text-message-demo.html | `rockstar-ai-text-message-demo` |
| 12-rockstar-ai-text-message-demo-thanks.html | `rockstar-ai-text-message-demo-thanks` |
| 13-voicedemo.html | `voicedemo` |
| 14-about.html | `about` |
| 15-vs-podium.html | `rockstarai-vs-podium` |
| 16-vs-fullpath.html | `rockstarai-vs-fullpath` |
| 17-vs-callrevu.html | `rockstarai-vs-callrevu` |
| 18-vs-pam.html | `rockstarai-vs-pam` |
| 19-vs-dealership-accelerator.html | `rockstarai-vs-dealership-accelerator` |
| 20-vs-matador.html | `rockstarai-vs-matador` |
| 21-automotive-call-coaching.html | `automotive-call-coaching` |
| 22-call-coach-demo.html | `call-coach-demo` (hidden: noindex, never linked from menus, footers or other pages) |
| 23-vs-impel.html | `rockstarai-vs-impel` |
| 24-vs-numa.html | `rockstarai-vs-numa` |
| 25-vs-stella.html | `rockstarai-vs-stella` |
| 26-buyer-guide.html | `best-ai-for-car-dealerships` |
| 27-faq.html | `dealership-ai-faq` |
| 28-pricing.html | `pricing` |
| 29-dealer-results.html | `dealer-results` |

SEO for the Compare AI pages (03 and 15 to 20) lives in `aifordealers/seo/`: `aifordealers-compare-seo.md` has the title, description, keywords and JSON-LD schema for each page, and `social-images/` has the matching 1200 x 630 social images. The home page title, description, keywords and social image are in `aifordealers-home-seo.md`.

SEO for 21-automotive-call-coaching.html (title, description, keywords, schema) is in `aifordealers/seo/aifordealers-seo.md`, social image in `aifordealers/seo/social-images/`.

Schema for all 21 pages is in `aifordealers/seo/aifordealers-schema.md`. Paste each block into that page's Header Tracking Code.

## aiforpowersports.com

| File | Slug |
|---|---|
| 01-home.html | `/` |
| 02-ai-tools.html | `rockstar-tech-page` |
| 03-compare-ai.html | `powersports-ai-comparison-page` |
| 04-ai-demos.html | `choose-your-ai-demo` |
| 05-payment-calculator.html | `customer-engagement-calculator` |
| 06-contact.html | `contact` |
| 07-rockstarai-sales.html | `rockstarai-sales` |
| 08-rockstarai-bdc.html | `rockstarai-bdc` |
| 09-rockstarai-service.html | `rockstarai-service` |
| 10-rockstarai-reception.html | `rockstarai-reception` |
| 11-rockstar-ai-text-message-demo.html | `rockstar-ai-text-message-demo` |
| 12-rockstar-ai-text-message-demo-thanks.html | `rockstar-ai-text-message-demo-thanks` |
| 13-voicedemo.html | `voicedemo` |
| 14-about.html | `about` |
| 15-motorcycle.html | `motorcycle` |
| 16-atv-utv.html | `atv-utv` |
| 17-marine.html | `marine` |
| 18-rv.html | `rv` |
| 19-multi-line.html | `multi-line` |
| 20-powersports-call-coaching.html | `powersports-call-coaching` |
| 21-call-coach-demo.html | `call-coach-demo` (hidden: noindex, never linked from menus, footers or other pages) |

SEO for the Call Coach page is in `aiforpowersports/seo/aiforpowersports-seo.md`, with its social image in `aiforpowersports/seo/social-images/`.

## getrockstarai.com

| File | Slug |
|---|---|
| 01-home.html | `/` |
| 02-ai-tools.html | `rockstar-tech-page` |
| 03-ai-demos.html | `choose-your-ai-demo` |
| 04-voicedemo.html | `voicedemo` |
| 05-about.html | `about` |
| 06-contact.html | `contact` |
| 07-rockstarai-reception.html | `rockstarai-reception` |
| 08-rockstarai-lead-response.html | `rockstarai-lead-response` |
| 09-rockstarai-booking.html | `rockstarai-booking` |
| 10-rockstarai-follow-up.html | `rockstarai-follow-up` |
| 11-home-services.html | `home-services` |
| 12-tattoo-piercing.html | `tattoo-piercing` |
| 13-missed-call-calculator.html | `missed-call-calculator` |
| 14-restaurants.html | `restaurants` |

SEO for all 14 pages lives in `getrockstarai/seo/getrockstarai-seo.md`: the title, description, keywords, social image and JSON-LD schema for each page. The social images are in `getrockstarai/social-images/`.

## managemychurch.org

| File | Slug |
|---|---|
| 01-home.html | `/` |
| 02-community.html | `community` |
| 03-courses.html | `courses` |
| 04-social-media.html | `social-media` |
| 05-follow-up.html | `follow-up` |
| 06-about.html | `about` |
| 07-walkthrough.html | `walkthrough` |
| 08-contact.html | `contact` |
| 09-donation.html | `donation` |

SEO for all 9 pages lives in `managemychurch/seo/managemychurch-seo.md`: the title, description, keywords, social image and JSON-LD schema for each page. The social images are in `managemychurch/social-images/`.

## churchcaptions.com (standalone)

| File | Slug |
|---|---|
| 01-home.html | `/` |

Standalone site: never link it to or from the other Rockstar sites. SEO and schema are in `churchcaptions/seo/churchcaptions-seo.md`, the share image is in `churchcaptions/social-images/`, and robots.txt and llms.txt are in `churchcaptions/robots-llms/`.

Each site folder has `rockstar-master.css`. rockstarinfo, getrockstarai and managemychurch also have `social-images/` (one share image per page), and managemychurch has `logo/`.

## matkoenig.com (Mat's personal brand site)

| File | Slug |
|---|---|
| 01-home.html | `/` |
| 02-about.html | `about` |
| 03-speaking.html | `speaking` |
| 04-contact.html | `contact` |

Uses the same `rockstar-master.css`. SEO for all 4 pages is in `matkoenig/seo/matkoenig-seo.md`, social images are in `matkoenig/social-images/`, and robots.txt and llms.txt are in `matkoenig/robots-llms/`. Footer links to every Rockstar site plus localchurchgathering.com. Never link churchcaptions.com.
