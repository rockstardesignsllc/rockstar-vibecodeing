# Local Church Gathering website (`church-site/`)

Source of truth for the **localchurchgathering.com** marketing site. The live site is
hosted in GoHighLevel; this folder is where the HTML/CSS is version-controlled and edited.

This is a separate project from the Rockstar products in this repo and does **not** share
their CSS or design system.

## Layout

| Path | What it is |
|---|---|
| `site.config.json` | Shared values used on every page — address, map link, service time, phone, email, socials, the top menu and footer links. **Change these here once** and every page picks it up on the next build. |
| `styles.css` | The one shared stylesheet for every page. |
| `pages/<slug>.html` | The `<main>` inner sections for one page. Uses `{{TOKENS}}` (see below) for shared values so no page hardcodes the address or service time. |
| `pages.json` | Per-page metadata: slug, title, which embed scripts the page needs, and its mobile sticky CTA. |
| `build.py` | Assembles each page: shared header + page body + shared footer + sticky bar + scripts → `dist/<slug>.html`. |
| `dist/` | Build output. Full standalone pages, ready to preview in a browser or paste into a GoHighLevel Custom HTML element. (Generated — do not edit by hand.) |

## Tokens

Use these inside `pages/*.html` and `pages.json` instead of hardcoding; `build.py` fills them from `site.config.json`:

`{{SITE_URL}}` `{{BRAND}}` `{{TAGLINE}}` `{{SERVICE_TIME}}` `{{ADDRESS}}` `{{ADDRESS_SHORT}}`
`{{MAP_URL}}` `{{PHONE}}` `{{PHONE_TEL}}` `{{EMAIL}}` `{{GIVE_URL}}` `{{MERCH_URL}}`
`{{FACEBOOK}}` `{{INSTAGRAM}}` `{{YOUTUBE}}` `{{TIKTOK}}` `{{ASSETS}}` `{{MESSAGE_VIDEO_ID}}` `{{MESSAGE_TITLE}}`

## How to make a change

1. **A shared thing** (address, service time, a menu or footer link): edit `site.config.json`.
2. **One page's content**: edit that page's `pages/<slug>.html`.
3. Rebuild: `python3 church-site/build.py`
4. The updated full page is in `dist/<slug>.html`.

## Publishing — auto-update (live)

Each GoHighLevel page carries a **one-time loader snippet** (from `loaders/<slug>.html`):

```html
<div id="lcg-app"></div>
<script src="https://assets.rockstarinfo.com/church/<slug>.js"></script>
```

The loader pulls the page's HTML, the shared CSS, the JSON-LD schema, and any form/give
embeds from `assets.rockstarinfo.com/church/`. After that snippet is pasted once per page,
**every future change here goes live with no re-paste.**

How a change reaches the live site:

1. Edit `site.config.json` or a `pages/<slug>.html` and rebuild (`python3 church-site/build.py`).
2. Commit; when it lands on `main`, `.github/workflows/church-publish.yml` builds `hosted/`
   and copies it to `church/` on the `site-assets` branch, which Cloudflare Pages serves at
   `https://assets.rockstarinfo.com/church/` (live within ~a minute, Cloudflare busts cache
   on deploy).
3. Every GoHighLevel page using the loader updates automatically.

Build outputs:
- `hosted/` — what gets published: `styles.css` + one `<slug>.js` loader per page.
- `loaders/` — the one-time snippet to paste into each GoHighLevel page (reference).
- `dist/` — full standalone pages (schema + scripts inline). Backup / paste-the-whole-page
  fallback if you ever want a page without the loader.

## Pages

`past-sermons` · `what-we-believe` · `social` · `contact-us` · `generosity` · `resources` ·
`privacy-policy` · `terms-of-service` · `/` (home) · `/meal` (seasonal — not linked in the
menu or footer) · `/worship` (utility slideshow) · Pastor Mat booking page.

## Blog

The blog is GoHighLevel's own blog widget and blog post template, so those pages can't be one
loader. They use partial layouts (`"layout"` in `pages.json`) instead:

- `/blog` (website page "Church Blog"): Custom HTML with `loaders/blog.html` (header and the torn
  paper hero) above the blog widget, and `loaders/blog-footer.html` (footer) below it.
- `/blog-site` (Growing Faith blog home, Sites > Blogs > Growing Faith > Edit blog site > Blog Home):
  `loaders/blog-site.html` in the top Custom HTML and `loaders/blog-footer.html` in the bottom one.
- Blog posts (Sites > Blogs > Growing Faith > Edit blog site > Blog Post): one Custom HTML element
  holding the two script tags from `loaders/blog-header.html` and `loaders/blog-footer.html`. With no
  placeholder on the page, these loaders add the header at the top of the page and the footer at the
  bottom, and hide the template's own menu.
- The blog widget and post styles are the "BLOG" section at the end of `styles.css`. Each post's
  share image is its own cover photo; `/blog` uses `og/og-blog.png`.

## Homepage message video (automatic)

The homepage "This week's message" video comes from `latestMessage` in `site.config.json`.
`.github/workflows/church-message-weekly.yml` runs Sunday afternoon, Sunday night, Monday morning and
Wednesday morning (Central). It runs `update_message.py`, which reads the channel's public YouTube RSS
feed and picks the newest full length upload (anything that isn't a Short). When that's a new video,
it commits the new ID and title to `main` and publishes the site. No YouTube login or API key is needed.

- Shorts never land on the homepage. Any other upload does, so keep full length uploads to messages.
- `latestMessage.since` is the publish time of the video showing. A run only switches to a full length
  upload published after it.
- To pick a video by hand (an unlisted edited version, say), set `latestMessage.videoId`, `title` and
  `since` (the current time), rebuild, and merge. It stays until a newer full length video is uploaded.
- To update right away, run the workflow from the Actions tab ("Run workflow").

## Images

`img/` holds site photos (homepage collage). The build publishes them to
`https://assets.rockstarinfo.com/church/img/<file>`, and pages use them as `{{ASSETS}}/img/<file>`.
