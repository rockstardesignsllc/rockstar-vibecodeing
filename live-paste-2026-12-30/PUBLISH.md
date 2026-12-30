# Approved site fixes, 2026-12-30 — not live yet

These files are the live HighLevel Custom HTML, edited. They are not the newer pages-2027 branch versions.

Nothing in this folder has been pasted into HighLevel. The HighLevel connector can list funnel pages, but it cannot read or replace a Custom HTML/JS element, and it cannot change page SEO, canonical, header schema, blog SEO, or the sitemap.

Do not merge this branch into `site-assets` until the HighLevel pages can be updated in the same publish. A push to `site-assets` goes live on https://assets.rockstarinfo.com in about a minute. The hosted `rockstarinfo/home-texting` block at v2.0 would be inserted on the current homepage, which would publish the new cards before the rest of the homepage edits.

## Order when a browser can edit HighLevel

1. Upload these images so the homepage image URLs resolve:
   - `site-assets/img/rockstarinfo/mat-koenig-founder.jpg` -> https://assets.rockstarinfo.com/img/rockstarinfo/mat-koenig-founder.jpg
   - `site-assets/img/rockstarinfo/review-iom-plumbing.jpg` -> https://assets.rockstarinfo.com/img/rockstarinfo/review-iom-plumbing.jpg
   - `site-assets/img/rockstarinfo/review-seven-davis.jpg` -> https://assets.rockstarinfo.com/img/rockstarinfo/review-seven-davis.jpg
   The nav and footer logos already exist at https://assets.rockstarinfo.com/img/brand/.
2. Paste each file in `highlevel/` into the matching Custom HTML element, then publish that page.
3. Update page SEO, schema, canonical, blog SEO, and sitemap from `seo/` and the notes below.
4. Then publish the shared asset changes on `site-assets`: home-texting v2.0, blog header/footer church links, shared JS 1.12.1, and the three images.

## Paste targets

Location hrsRmtnUmvqCKm3d01tx.

### rockstarinfo.com, funnel fYkEgzZ7C5SKVjD7h71d

| URL | Page ID | Element | File |
|---|---|---|---|
| https://rockstarinfo.com/ | YXLjo05KuoVl5qUOMSTL | custom-code-gEGbBsckrg | highlevel/rockstarinfo-home.html |
| https://rockstarinfo.com/about | ez2PitwAxXaNUh16HSGe | custom-code-ZDE55xW9o4 | highlevel/rockstarinfo-about.html |
| https://rockstarinfo.com/solutions | jBfl17MerrgztOipAVVL | custom-code-LBHaX1NN-n | highlevel/rockstarinfo-solutions.html |
| https://rockstarinfo.com/industries | XI9m2QQMBMT8dAeqYoeE | custom-code-_9NDsd6sEf | highlevel/rockstarinfo-industries.html |
| https://rockstarinfo.com/contact | U7737iqc0SKTRLHX7TvC | custom-code-knUkB3CWi2 | highlevel/rockstarinfo-contact.html |
| https://rockstarinfo.com/speaking | dgaJcVRFD4xuWx7obcGi | custom-code-0ha4OXnwQR | highlevel/rockstarinfo-speaking.html |
| https://rockstarinfo.com/privacy-policy | 3ViAFnrzQJDM2o8LJ1Pm | custom-code-ZqLt8n30p2 | highlevel/rockstarinfo-privacy-policy.html |
| https://rockstarinfo.com/tos | fKu8GNOpzQBEby6ASKVq | custom-code-OQMtXXSjaf | highlevel/rockstarinfo-tos.html |
| https://rockstarinfo.com/eula | mnzjkF5kFAfQ22nwqjXD | custom-code-LrvMPJruAu | highlevel/rockstarinfo-eula.html |
| https://rockstarinfo.com/disclaimer | xNJwlIeQETNvBMcpbRG9 | custom-code-PGjkXsWPbh | highlevel/rockstarinfo-disclaimer.html |
| https://rockstarinfo.com/cookie-compliance-policy | gbzdVbAPyX9aJ2ZraKY2 | custom-code-1LfwHMk56t | highlevel/rockstarinfo-cookie-compliance-policy.html |
| https://rockstarinfo.com/isp | 2V046kskrerzNJLQtYGP | custom-code-XsZlpOfFeV | highlevel/rockstarinfo-isp.html |
| https://rockstarinfo.com/rockstar-texting | BJ8NTevVJkWUCgsBmcew | custom-code-2p0vTHCLDW | highlevel/rockstarinfo-rockstar-texting.html |

### aifordealers.com, funnel Xl3v2rNm4ic95YK1mWeT

| URL | Page ID | Element | File |
|---|---|---|---|
| https://aifordealers.com/ | a9u1O6SQsqPr48ukatSb | custom-code-olNwl6IMFY | highlevel/aifordealers-home.html |
| https://aifordealers.com/rockstarai-sales | 9dc8YaZvDfQATXtKd26k | custom-code-LmqWXhgFHD | highlevel/aifordealers-rockstarai-sales.html |
| https://aifordealers.com/rockstarai-bdc | WNAB82RtrSpuXgTw2MHP | custom-code-jGvvFbq9_F | highlevel/aifordealers-rockstarai-bdc.html |
| https://aifordealers.com/rockstarai-service | quELu7LeTou7efnvu3R0 | custom-code-gmpuCJlVWG | highlevel/aifordealers-rockstarai-service.html |
| https://aifordealers.com/rockstarai-reception | udfbodNXsBGKGUqwqAF0 | custom-code-xMIyemsaMh | highlevel/aifordealers-rockstarai-reception.html |
| https://aifordealers.com/rockstar-tech-page | 0rM7IIqryK0CXXBRzGZs | custom-code-pp0B2Ay64_ | highlevel/aifordealers-rockstar-tech-page.html |
| https://aifordealers.com/pricing | pqbWRcoXLjmVsyVpEqkj | custom-code-FUG4B_euM7 | highlevel/aifordealers-pricing.html |
| https://aifordealers.com/best-ai-for-car-dealerships | jMA3B4OX6GESwjIMi2tg | custom-code-7_sDeChWNy | highlevel/aifordealers-best-ai-for-car-dealerships.html |
| https://aifordealers.com/dealer-results | ERYTi8wz4lvHR2homzKF | custom-code-0MkUJpEAVJ | highlevel/aifordealers-dealer-results.html |
| https://aifordealers.com/dealership-ai-faq | qRXMp84DAXItp77wMbv9 | custom-code-D4M4EpUzc5 | highlevel/aifordealers-dealership-ai-faq.html |
| https://aifordealers.com/rockstarai-vs-impel | 628IDvloguLHrxRRAhsL | custom-code-RtLUw1pdhy | highlevel/aifordealers-rockstarai-vs-impel.html |
| https://aifordealers.com/rockstarai-vs-numa | wz10pvOSk2d0QBXGS9xn | custom-code-QInQwxWm4U | highlevel/aifordealers-rockstarai-vs-numa.html |
| https://aifordealers.com/rockstarai-vs-stella | G1UgO1mbMNdohvPqjI1H | custom-code-Y3S0fZm8Ie | highlevel/aifordealers-rockstarai-vs-stella.html |

### aiforpowersports.com, funnel Gg0Ua0JpV6en4X4DMA60

| URL | Page ID | Element | File |
|---|---|---|---|
| https://aiforpowersports.com/ | IIWYM6W4X3ei72180KsR | custom-code-mTqoOElkt1 | highlevel/aiforpowersports-home.html |
| https://aiforpowersports.com/rockstarai-sales | o2UKY0y2D3PjFPzg851u | custom-code-3yL2bB-G4h | highlevel/aiforpowersports-rockstarai-sales.html |
| https://aiforpowersports.com/rockstarai-bdc | gvapk5wvt7JYEce4V3oJ | custom-code-MinoBbNc4a | highlevel/aiforpowersports-rockstarai-bdc.html |
| https://aiforpowersports.com/rockstarai-service | 4UDMDZT1NJfKQoLmlacQ | custom-code-mQNxjPF7nK | highlevel/aiforpowersports-rockstarai-service.html |
| https://aiforpowersports.com/rockstarai-reception | 4UQES458acpVqngITyKh | custom-code-PgKAULmbfh | highlevel/aiforpowersports-rockstarai-reception.html |

### getrockstarai.com, funnel f3eerj0p4yVmo7yOsxRA

| URL | Page ID | Element | File |
|---|---|---|---|
| https://getrockstarai.com/ | PLgJA4jxJmauRnilMzl3 | custom-code-5jy61Lgw5P | highlevel/getrockstarai-home.html |
| https://getrockstarai.com/rockstar-tech-page | QFIiHILmtpvZoIfnXa0T | custom-code-hINYs8a5qg | highlevel/getrockstarai-rockstar-tech-page.html |
| https://getrockstarai.com/rockstarai-lead-response | Lop1i4F3ZJuizhAC1Wnh | custom-code-uSEqYqcWx- | highlevel/getrockstarai-rockstarai-lead-response.html |
| https://getrockstarai.com/rockstarai-booking | mIcBaKgWQNtBaVQjM14X | custom-code-rcJLheiiwN | highlevel/getrockstarai-rockstarai-booking.html |
| https://getrockstarai.com/rockstarai-follow-up | 4uHja7dFCHpQtr3VH7mc | custom-code-jrkMehKFSD | highlevel/getrockstarai-rockstarai-follow-up.html |
| https://getrockstarai.com/rockstarai-reception | auUJDAYNFIvbXgn5wV0s | custom-code-hWvkTkI7n3 | highlevel/getrockstarai-rockstarai-reception.html |

## SEO settings, not inside the Custom HTML

- Cookie policy canonical is https://www.rockstarinfo.com/cookie-compliance-policy. Change it to https://rockstarinfo.com/cookie-compliance-policy.
- Homepage social image: keep https://assets.cdn.filesafe.space/hrsRmtnUmvqCKm3d01tx/media/6ad10d2d0b02a495c6f40cee.png and remove the extra og:image https://assets.cdn.filesafe.space/hrsRmtnUmvqCKm3d01tx/media/6a2afe77240b96aa6e0369f8.png. Other pages repeat the same og:image twice; leave one.
- /blog has no title, meta description, canonical, or og tags. Suggested title: Rockstar Blog | Rockstar Designs. Suggested description: Sales, follow up and AI ideas from Rockstar Designs. Canonical: https://rockstarinfo.com/blog.
- Sitemap is missing /rockstar-texting and /blog. Proposed file: seo/sitemap.xml.
- Replace ManageMyChurch in schema with Gather, https://localchurchgathering.app. Proposed JSON-LD is in seo/. Homepage schema adds Rockstar Texting and Gather.
- Solutions page title and description still say ManageMyChurch. Suggested title: Solutions | RockstarAI, Engagement Calculator, Gather. Suggested description: See everything Rockstar Designs builds: RockstarAI for dealers and local businesses, the Engagement Calculator and Gather for churches.
- Disclaimer fallback link https://app.termageddon.com/api/policy/TVcxRksyNVNVbU16TmtjcmIwRTlQUT09 returns 404, and the policies.termageddon.com loader returns 404 for the same key. No replacement policy URL is known, so this was not changed.

## Not included

Rockstar Reviews card. It was not approved.
