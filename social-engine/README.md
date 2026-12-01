# Rockstar social content engine

Posts 12 times a day, Mon-Sat, 7 AM-7 PM Central, through GoHighLevel Social Planner
(sub-account Rockstar Designs, location `hrsRmtnUmvqCKm3d01tx`):

| Account | Times (Central) | What it gets |
| --- | --- | --- |
| LinkedIn, Mat Koenig (profile) | 7:00, 12:00, 5:00 | Opinion post + 4-slide PDF carousel |
| LinkedIn, Rockstar Designs LLC (page) | 8:30, 1:30, 6:30 | Proof post + slide 1 image |
| Instagram, rockstardesignsai | 9:00, 2:00, 7:00 | The profile ideas as 4-slide carousels |
| TikTok, Rockstar AI | 8:00, 3:00, 6:00 | The page ideas as slideshow videos |

Brands rotate: AI for Dealers, AI for Powersports, Rockstar Texting, Rockstar Info (hub).
Voice: Hormozi style, short, slightly spicy. Core message: you're overpaying and stuck in vendor
contracts; Rockstar has no contracts and prices to business size and lead volume. Never name a
competitor. Never invent a result; label example math as an example.

## Weekly loop

1. Write `weeks/<monday>.py` (36 ideas: 6 a day, slots 1-3, one `personal` and one `page` per slot;
   follow the brand rotation in `ROTATION` below and the month's theme in the plan doc).
2. `python3 social-engine/build.py <monday>` renders `out/<monday>/` (slides, TikTok videos, `manifest.json`).
3. Copy `out/<monday>/*.jpg *.mp4` to `site-assets/social/<monday>/` on the `site-assets` branch, PR, merge.
   Media is then served from `https://assets.rockstarinfo.com/social/<monday>/`.
4. `python3 social-engine/review.py <monday> <dir>` builds the review page; publish it and send Mat the link.
5. After Mat approves, create every post in `manifest.json` with Social Planner `create-post`
   (`status: scheduled`, `userId` = Mat's GHL user id, fields as in the manifest minus `id`, `account`, `bioLink`).
6. Monday 8 AM: ROI report (Social Planner stats + GHL contacts tagged by UTM).

ROTATION (slot 1, 2, 3): Mon dealers/powersports/texting, Tue powersports/texting/hub,
Wed texting/hub/dealers, Thu hub/dealers/powersports, Fri dealers/powersports/texting,
Sat texting/dealers/powersports.

Plan doc: https://claude.ai/artifact/UwWgougrqSaMkCkn2pwepE
