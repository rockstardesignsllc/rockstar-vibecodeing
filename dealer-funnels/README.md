# Dealer funnel pages

Lead-magnet article pages (3 Secrets trade, 3 Secrets credit, 4 Questions) and an About page (`"layout": "about"`: hours, chat, Privacy Policy, Terms and SMS Terms for A2P) styled to match each dealer's own website.
A page with `chat_widget_id` gets the HighLevel chat widget added to its loader snippet (uses `ghl_location_id` from dealer.json).
Each HighLevel funnel page holds only a small loader; the page itself is served from
`assets.rockstarinfo.com/dealer-funnels/<dealer>/<page>.js`, so edits here go live without re-pasting.

- `<dealer>/dealer.json`: name, phone, address, colors, logo and every button link.
- `<dealer>/pages/<page>.json`: page copy, buttons and its `version` / `updated` stamp. Bump both on every change.
- `python3 dealer-funnels/build.py` writes `dist/<dealer>/`: the `.js` files and `logo.png` to copy into
  `site-assets/dealer-funnels/<dealer>/` on the `site-assets` branch, `.html` previews, and `loaders/` (the snippet pasted once into a full-width Code element on the HighLevel page, with the page's Custom CSS left empty).
