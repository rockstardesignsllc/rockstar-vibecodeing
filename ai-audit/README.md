# Rockstar AI Audit (Rex)

A self-serve AI Audit for the HighLevel page you send to anyone who says yes to an audit. Rex from Rockstar chats with
the prospect, reads their website, asks the audit questions, recommends a RockstarAI path, and offers a 20 minute
Strategy Call. When the audit is done, Claude writes a report, the Worker fills the prospect's HighLevel contact, and a
HighLevel workflow emails Mat the full summary, his next steps, and a ready-to-send email for the prospect.

```
aiaudit.rockstarinfo.com (pages/audit.html)  ──►  Cloudflare Worker (worker/)  ──►  Claude (Sonnet 5.5)
                                      │  one Durable Object per audit holds the conversation
                                      └──►  HighLevel API: contact, AI Audit fields, note, tags
                                                 └──►  Workflow on tag "ai audit complete" emails Mat
aiaudit.rockstarinfo.com/audit-complete (pages/audit-complete.html): thank-you page with the booking calendar
```

## What the prospect sees

1. Rex asks for first and last name, business name, website, mobile number and email, one at a time. Rex reads the
   website as soon as it is given and mentions something specific from it.
2. As soon as all six details are in, the contact is created in HighLevel with the tag `ai audit started`, so an audit
   abandoned halfway is still a lead.
3. Rex asks the 12 audit questions, adapted to their industry:
   1. Where new customers come from
   2. What happens to after-hours and weekend leads
   3. How fast they respond to a new lead
   4. Leads per month, and how many become customers
   5. Average sale or customer value
   6. Follow-up with people who do not buy right away
   7. How they get reviews, and how many Google reviews they have
   8. The repetitive task that eats the most team time
   9. Software, CRM and phone system
   10. The one thing they would hand to AI tomorrow
   11. What has held them back
   12. How soon they want something live
4. Rex gives the headline: the biggest opportunity, the rough monthly cost, and the RockstarAI path. Then Rex asks
   whether they want a 20 minute Strategy Call.
5. Rex closes out, and a few seconds later the prospect moves to the Audit Complete page. If they said yes, the page
   greets them by name and shows your booking calendar, prefilled with their name, email and phone. If they said no,
   it tells them the results will be sent over within 24 hours and offers the calendar as a softer option.

Pricing questions always get: "RockstarAI tools start as low as $10 per day, but we customize our pricing to help you
get the best results for the lowest investment."

## What Mat gets

About 30 seconds after the audit ends:

- The contact's **AI Audit -** fields are filled in (all 27 are listed in `worker/src/fields.ts`).
- A contact note holds the summary, the recommendations, Mat's next steps and the full transcript.
- Tags: `ai audit complete`, plus `ai audit wants call` when they asked for the Strategy Call.
- The workflow below emails mat@rockstarinfo.com with everything, including the prospect email draft to review, copy
  and send.

## Setup

### 1. Deploy the Worker (one time)

Use the same Cloudflare API token and account as the quote store (`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`).

```bash
cd ai-audit/worker
npm install
npx wrangler deploy
npx wrangler secret put ANTHROPIC_API_KEY     # the Claude API key
npx wrangler secret put HIGHLEVEL_TOKEN       # the Private Integration token from step 2
openssl rand -hex 24 | npx wrangler secret put ADMIN_KEY   # only needed for the redeliver command below
```

The Worker goes live at `https://rockstar-ai-audit.rockstar-designs-llc.workers.dev`, which is already in `pages/audit.html`.
If Cloudflare gives it a different address, put that address in `apiUrl` at the top of the script in `pages/audit.html`.

### 2. HighLevel Private Integration token

In the **Rockstar Designs** sub account: Settings, Private Integrations, Create new integration. Name it
"Rockstar AI Audit" and give it the scopes `contacts.write` and `contacts.readonly`. Copy the token into the
`HIGHLEVEL_TOKEN` secret.

### 3. The two pages

Follow `SEO.md`: it has both pages' names, addresses, the file to paste into each, and their titles, descriptions,
keywords and social sharing images. Page 1 is `https://aiaudit.rockstarinfo.com`, page 2 is
`https://aiaudit.rockstarinfo.com/audit-complete`.

The Worker only answers pages on the domains in `ALLOWED_ORIGINS` in `worker/wrangler.jsonc`: `aiaudit.rockstarinfo.com`,
`app.rockstarinfo.com` (the HighLevel preview domain), `rockstarinfo.com` and `getrockstarai.com`. To move the audit to
another domain, add it there and run `npx wrangler deploy` again, and change `completeUrl` in `pages/audit.html`.

### 4. Mat's email workflow

1. Automation, Workflows, Create workflow. Trigger: **Contact Tag Added**, tag `ai audit complete`.
2. Action: **Internal Notification**, type Email, to the specific email `mat@rockstarinfo.com`.
   Subject: `AI Audit: {{contact.company_name}} ({{contact.ai_audit__opportunity_score}}/10)`
3. In the email body's code view, paste in `emails/mat-notification.html`.
4. Publish.

Optional: a second workflow for abandoned audits. Trigger on tag `ai audit started`, wait 2 hours, and if the contact
does not have `ai audit complete`, notify Mat or start a follow-up text.

### 5. Put the fields in the AI AUDIT folder

HighLevel's API can't create folders for contact fields, so this is one manual step. Go to Settings, Custom Fields,
and search "AI Audit". Select all 27 fields, choose Move to folder, and create the folder **AI AUDIT**. The Worker
writes fields by ID, so moving them changes nothing.

### 6. Test it

Open the page, run an audit with your own details, and say yes to the call. Within a minute, the contact should have
its AI Audit fields, a note and both tags, and the email should be in your inbox.

## Running it

- **Cost:** Claude Sonnet 5.5 runs roughly 20 to 40 cents per completed audit, including the report. The fixed
  instructions are cached, so later messages in an audit cost less.
- **Logs:** Cloudflare dashboard, Workers, rockstar-ai-audit, Logs. A failed HighLevel write is retried 5 times over a
  few minutes. If it still fails (for example the token expired), fix the problem and resend the audit:

  ```bash
  curl -X POST -H "x-admin-key: <ADMIN_KEY>" https://rockstar-ai-audit.rockstar-designs-llc.workers.dev/sessions/<session id>/redeliver
  ```

  The session id is in the log line.
- **Limits:** 5 new audits and 30 messages per minute per visitor, 60 messages per audit, 1,500 characters per message.
- **Data kept:** an unfinished audit is deleted after 30 days. A finished one is deleted from Cloudflare 90 days after
  it is sent to HighLevel. HighLevel keeps the contact, fields and note.
- **Changing Rex:** the questions, voice, product catalog and pricing line are in `worker/src/prompt.ts`. Deploy again
  after any change.
- **AI Gateway (optional):** set `ANTHROPIC_BASE_URL` to a Cloudflare AI Gateway URL to get request logs and cost
  tracking.

## Rex BDC Demo (bdcdemo.aifordealers.com)

A self-selling demo you send to dealers. It runs on this same Worker, under `/demo`, with its own Durable Object
(`DemoSession`), so it shares the Claude key, the HighLevel token and the rate limits.

1. Rex asks for the dealership name, first and last name, email, mobile (with a consent line) and website.
2. He reads the homepage and the About page (no inventory, about 10 seconds at most) and mentions something from it.
   The contact lands in HighLevel with the tag `ai demo started`.
3. He explains the vehicle details will be made up, the screen counts down 3, 2, 1, and Rex becomes
   "Rex with <dealership>". The dealer plays a shopper. Rex answers with believable details, gives a real price, asks a
   qualifying question, and after a couple of answers says there are a few options and offers two appointment times.
4. Once a time is set, the screen shows Demo Over and Rex asks what they thought, then offers a real demo with Mat.
   A yes gets the booking link in chat, and the page shows a booking button and the calendar.
5. About 30 seconds later the contact gets: AI Summary, Demo Conversation, Demo business name, Demo business industry,
   Demo Thoughts, a note with Mat's next steps and the full chat, and the tags `ai demo completed` (plus
   `ai demo wants call` on a yes). Idle for 30 minutes before finishing: the same fields with the tag `ai demo incomplete`.

Setup: deploy the Worker again (`npx wrangler deploy`; no new secrets), paste `pages/bdc-demo-loader.html` into the page once (it loads `pages/bdc-demo.html` from `/demo/embed.js`, so later page changes go live with each deploy)
(settings in `BDC-DEMO-SEO.md`), and build the workflow: trigger **Contact Tag Added** `ai demo completed`, action **Internal
Notification** email to `mat@rockstarinfo.com`, subject `AI Demo done: {{contact.demo_business_name}} ({{contact.first_name}} {{contact.last_name}})`,
body `emails/bdc-demo-notification.html`. Rex's script is in `worker/src/demo/prompt.ts`.

Resend a finished demo: `curl -X POST -H "x-admin-key: <ADMIN_KEY>" https://rockstar-ai-audit.rockstar-designs-llc.workers.dev/demo/sessions/<session id>/redeliver`

## Files

| Path | What it is |
|---|---|
| `pages/audit.html` | Page 1, the Rex chat. Paste into a HighLevel Custom HTML/JS element |
| `pages/audit-complete.html` | Page 2, the thank-you page with the booking calendar |
| `SEO.md` | Page names, addresses, SEO titles, descriptions, keywords and share images |
| `social/` | The share images (PNG) and the HTML they are rendered from |
| `emails/mat-notification.html` | Mat's notification email body for the HighLevel workflow |
| `worker/src/index.ts` | Routes, CORS and rate limits |
| `worker/src/session.ts` | The `AuditSession` Durable Object: conversation, tools, report delivery |
| `worker/src/prompt.ts` | Rex's instructions, the RockstarAI catalog and the report instructions |
| `worker/src/tools.ts` | Rex's tools (`read_website`, `save_contact`, `complete_audit`) and input checks |
| `worker/src/website.ts` | Reads the prospect's homepage and spots chat, booking and form tools |
| `worker/src/report.ts` | Writes the structured report for Mat and the prospect email draft |
| `worker/src/highlevel.ts` | HighLevel contact upsert, note and tags |
| `worker/src/fields.ts` | The 27 HighLevel AI Audit field IDs and the tags |
| `pages/bdc-demo.html` | The Rex BDC Demo page for bdcdemo.aifordealers.com |
| `emails/bdc-demo-notification.html` | Mat's email body for the BDC demo workflow |
| `worker/src/demo/` | The BDC demo: `session.ts` (Durable Object), `prompt.ts` (Rex's script), `tools.ts`, `highlevel.ts` (fields, tags, recap) |

## Call Coach (call scoring and coaching)

Scores every inbound sales, BDC and service call a dealership takes in HighLevel and coaches the staff member. Code in
`worker/src/coach/`; the rubric is `rubric.ts`, the coaching voice is the system prompt in `score.ts`.

```
HighLevel calls + transcripts  ──►  Worker /coach (one DealerCoach Durable Object per sub-account, polls every 5 min)
                                      ├──►  Claude scores the call against the department's framework
                                      ├──►  HighLevel: contact note, coaching email (staff + managers), 7 AM summary email
                                      └──►  Dashboard, full call summary and recording pages (links carry the dealer's view key)
```

### Turn on a dealership

1. In the dealership's sub-account: Settings, Private Integrations, create "Rockstar Call Coach" with the scopes
   `conversations.readonly`, `conversations/message.readonly`, `conversations/message.write`, `contacts.readonly`,
   `contacts.write`, `users.readonly` and `locations.readonly`. The sub-account needs call recording and call
   transcription turned on.
2. Open `https://callcoach.rockstarai.app/coach/setup`. Enter the `ADMIN_KEY`, the
   sub-account's location ID and the token, then the manager emails, which phone number belongs to which department,
   and one framework per department (paste text or upload a PDF). Save.
3. Use "Test on one call" to score a recorded call without sending anything, then check the summary page.
4. Saving shows the manager dashboard link. Add it to the sub-account as a Custom Menu Link (open in an iframe) so
   managers see it inside HighLevel.

Only calls that come in after setup are scored automatically. Emails go out through the sub-account's own HighLevel
email, so each staff member and the first manager get a contact record there.

### Dealers on another phone system (RingCentral, GoTo Connect, CallRevu/Calldrip)

A dealership still needs a HighLevel sub-account set up as above (a "Call Coach only" sub-account is enough): emails,
the dashboard and the staff list run from it. Its own phone system then feeds calls in as well. The dashboard links to
**Help and phone connections** (`/coach/d/<location>/help?key=`), where the dealership's phone admin connects:

- **RingCentral** (free API): the Super Admin clicks Connect RingCentral and authorizes. The Worker reads the company
  call log for recorded calls every 5 minutes and downloads each recording.
- **GoTo Connect** (free API): a Super Admin (or a user with View Reports) clicks Connect GoTo Connect and allows. The
  Worker reads the Call Events Report for calls with a recording.
- **Calldrip** (CallRevu): the page shows a private webhook address; the dealer pastes it into Calldrip (Integrations,
  Webhook, Data Format JSON, add to their flows). Calldrip posts each "After the Call" event with its recording URL.
  Calldrip calls are scored whatever their direction. The CallRevu phone system without Calldrip has no self-serve
  feed, so the page points those dealers to Call Coach tracking numbers.

These phone systems hand over audio, not transcripts, so recordings are transcribed with Workers AI Whisper
(`@cf/openai/whisper-large-v3-turbo`, about $0.0005 per audio minute, binding `AI`). The transcript has no speaker
labels; the scorer tells staff from customer by what they say. Calls from these systems have no HighLevel contact, so
they get the coaching email and dashboard entry but no contact note.

One-time setup for the sign-in apps (only Mat can do these; until the secrets exist the help page says "ask your
Rockstar rep" for that system):

1. RingCentral: at developers.ringcentral.com create a REST API app, auth "3-legged OAuth flow authorization code",
   app type "Server-side web app", multi-account ("Other RingCentral customers"), permissions **Read Call Log** and
   **Read Call Recording**, redirect URI `https://callcoach.rockstarai.app/coach/connect/ringcentral/callback`. Graduate
   it to production (free). Add Worker secrets `RINGCENTRAL_CLIENT_ID` and `RINGCENTRAL_CLIENT_SECRET`. Optional:
   `RINGCENTRAL_SERVER=https://platform.devtest.ringcentral.com` to test against the sandbox first.
2. GoTo Connect: at developer.goto.com create an OAuth client with redirect URI
   `https://callcoach.rockstarai.app/coach/connect/goto/callback` and the scopes for call reports (`cr.v1.read`) and
   recordings. Add Worker secrets `GOTO_CLIENT_ID` and `GOTO_CLIENT_SECRET`.

The setup page's status line shows the connected phone system and its last error.

### New-lead safety net (`/leadwatch`)

HighLevel sometimes drops a tag trigger, so a new lead can get no first text from the AI agent (Wildcat, Jerry Rice,
2026-12-02). The safety net re-starts the opener. Code in `worker/src/leadwatch/routes.ts`; it uses the dealership's
Call Coach token, so the dealership must be set up in Call Coach first (scoring can be off).

1. Set the `LEAD_WATCH_KEY` secret on the Worker (Cloudflare dashboard, `rockstar-ai-audit`, Settings, Variables and
   Secrets, type Secret). Any long random value.
2. In the dealership's sub-account, a workflow triggered by the AI tag being added (`adf lead received`) waits 10
   minutes, then runs a standard Webhook action: `POST https://callcoach.rockstarai.app/leadwatch/<location id>/check`
   with the header `x-leadwatch-key: <LEAD_WATCH_KEY>`. HighLevel's payload already carries `contact_id`. Add a custom
   data item `tag` when the AI agent listens for a different tag. Leave "allow re-entry" off so the re-added tag does
   not loop. Wildcat: workflow "10b ADF No-Text Safety Net" in folder 10 Lead Intake (ADF).
   Optional custom data `lookback_minutes` (5 to 960, default 30) widens the "did a text go out" window, for a safety net
   with a time window that may run the next morning (McCloskey, Coastal: 720).
3. When nothing has gone out to the contact in the last 30 minutes (or `lookback_minutes`) and the contact has a phone number, the Worker
   removes and re-adds the tag (the AI agent's outbound trigger fires again), adds the tag `ai opener retried` and a
   note. A workflow on `ai opener retried` can alert the BDC. Answers `{"outcome": "opener_sent" | "no_phone" | "refired"}`.

### Unanswered text alert
Every 10 minutes (`worker/src/leadwatch/unanswered.ts`), from 10:15 AM to 9 PM dealership time, any conversation that has
ended on a customer's text for 15 minutes or more is emailed to one person at the dealership, so the alert arrives 15 to
25 minutes after the text. It does not rely on the AI agent. Opt-outs, short acknowledgements and closers ("thanks",
"got it", "will do", "sounds good", a trailing name or emoji), review ratings, reactions and staff contacts are skipped.
A text that still asks a question or makes a request is emailed. The email is sent from the Rockstar sub-account, each
text is reported once, and only texts that arrive after the watch first ran count. Add a dealership to `WATCHES` in that
file (it must be set up in Call Coach, which holds its token). Watching: Wildcat.

### Call Coach address
Call Coach is served at `https://callcoach.rockstarai.app` (a custom domain on this Worker, set in `worker/wrangler.jsonc`; rockstarai.app is in the same Cloudflare account). `COACH_BASE_URL` is the address used in notes, emails and dashboard links. The workers.dev address still answers, so links sent before the change keep working.
The setup page and admin API answer only on that address, and Cloudflare Access (Zero Trust, application `Call Coach setup`, policy `Rockstar Team`) asks for an allowed email before they load. Add a team member by adding their email to that policy. Local `wrangler dev` serves requests as that address, so setup works there unchanged.

### Rex demo pages (aifordealers.com/call-coach-demo, aiforpowersports.com/call-coach-demo)

Hidden pages (noindex, not linked from any menu, footer or page) where a dealer tries Rex, the practice line. The form
posts to `POST /coach-demo/leads` (`worker/src/coachdemo.ts`); the answer carries the first number in
`COACH_PRACTICE_LINES`, so the number never sits in the page source. The Worker then saves the contact in Rockstar
Designs (tag `call coach demo started`) and emails mat@rockstarinfo.com. Page source: `pages-2027/aifordealers/22-call-coach-demo.html`
and `pages-2027/aiforpowersports/21-call-coach-demo.html` on the `rockstar-2027-pages` branch.

## New client onboarding (Approve button)
When a dealer fills in the signup form, Mat gets an email with a review link. Pressing Approve on that page creates the HighLevel sub-account from the snapshot and the logins. Code: `worker/src/onboard/`, page: `pages/onboard-review.html`.

One-time setup:
1. HighLevel agency view > Settings > Private Integrations > Create new integration, named "Rockstar onboarding", with scopes `locations.write`, `locations.readonly`, `users.write`, `users.readonly`, `snapshots.readonly`. Copy the token.
2. Cloudflare > Workers > rockstar-ai-audit > Settings > Variables and Secrets > add secret `GHL_AGENCY_TOKEN` with that token.
3. The Rockstar Designs token (`HIGHLEVEL_TOKEN`) needs the `forms.readonly` scope to read the signup forms. Add it to that Private Integration if the review emails don't arrive.
4. `/coach/setup` and `/coach/admin` are already behind Cloudflare Access, which covers the review page and its API.

Checking by hand: `POST /coach/admin/onboard/check` and `GET /coach/admin/onboard` (header `x-admin-key`) run a check now and list every signup with its review link.

Deal Desk: the review page's Deal Desk card takes the logo and the calculator answers. They go in the summary email and in a note on the client contact; tell Claude "Build the Deal Desk for <dealer>" to start the build from `payment-calculator/NEW-CALCULATOR.md`. For a dealer created earlier, open its review link and press "Save and send Deal Desk details".

Address: add HighLevel's built-in Street Address, City, State and Postal Code fields to the Dealer Enrollment form and the review page fills them in by itself. Without them, the one free-text address box is split as well as it can be.

### Enrollment site (v1.33)
Dealers enroll at `https://dealeronboarding.rockstarcrm.app` (served by this Worker; also at `https://callcoach.rockstarai.app/enroll` for testing). After Approve on the review page:
1. In the new sub-account create a Private Integration "Rockstar setup" with scopes `calendars.write`, `calendars.readonly`, `calendars/events.write`, `contacts.write`, `contacts.readonly`, `locations.readonly`.
2. Copy the Inbound Webhook URL of its "ADF/XML Leads (intake)" workflow.
3. Paste both in the review page's Connect card and press Connect and build.
4. Set the switches the API has no call for (AI Studio, WordPress, WhatsApp, commerce off; Ask AI on) in the sub-account's features.

Domain: `dealeronboarding.rockstarcrm.app` must be a Custom Domain of this Worker (Workers > rockstar-ai-audit > Settings > Domains & Routes > Add > Custom domain). Remove any old DNS record for that name first, or Cloudflare refuses it.

Adding Powersports: add an entry to `worker/src/onboard/products.ts` with its dealer form, staff form and field ids. The first time, pick the Powersports snapshot on the review page; it is remembered.

## ADF lead router (`/adf`)
Providers email ADF leads to `<dealer>@leads.rockstarcrm.app`. Today SendGrid Inbound Parse posts each one to the old AWS intake. The router replaces it one dealer at a time without changing any address: SendGrid posts to this Worker, a dealer marked `cloudflare` is handled here, and every other address is relayed to AWS unchanged. Code: `worker/src/adf/`.

One-time setup (Mat):
1. Cloudflare > Workers > rockstar-ai-audit > Settings > Variables and Secrets, add secrets: `ADF_INBOUND_KEY` (a long random string), `ADF_KEY` (another one, for the workflow pings), and `ADF_AWS_RELAY_URL` (the URL in SendGrid > Settings > Inbound Parse for leads.rockstarcrm.app, copied before step 4).
2. Cloudflare > Email > Email Service: onboard `leads.rockstarcrm.app` as a sending domain so CRM updates can go out from the dealer's lead address. Check the DNS records it asks for before adding them, and leave the MX records alone.
3. Add the dealers with `PUT /adf/admin/dealers` (header `x-admin-key`), one JSON body each: `address`, `name`, `location_id`, `webhook` (the dealer's ADF intake inbound webhook), `handler` (`aws` until the dealer moves), `crm_email` (blank for none), `crm_vendor_code` (optional), `quiet_hours` (0 = off). Check with `GET /adf/admin/dealers`.
4. SendGrid > Settings > Inbound Parse > leads.rockstarcrm.app: change the destination URL to `https://callcoach.rockstarai.app/adf/inbound/<ADF_INBOUND_KEY>`. With every dealer still on `aws`, leads keep flowing through AWS exactly as before.
5. Move a dealer by saving it again with `handler: "cloudflare"`, then send a test lead and check `GET /adf/admin/log?address=<address>`.

First touch for new leads: set the dealer row's `first_touch_calendar_id` (the sales calendar) and `booking_url` (its public booking link) with `PUT /adf/admin/dealers`, add the `calendars.readonly` scope to the dealer's "Rockstar Call Coach" Private Integration, and create a contact custom field "First Touch SMS" (`contact.first_touch_sms`, multi-line). The intake workflow then calls `POST /adf/crm/<location>/first-touch` (header `x-adf-key`, body `{"contact_id": "{{contact.id}}"}`) after the contact is created and assigned, waits a minute, and sends `{{contact.first_touch_sms}}` as the opener text when it is not empty. The Worker emails the customer and sends the CRM a "first response sent" ADF update, once per contact. When the Worker stored the original ADF lead, first touch names that vehicle. When the contact was created by hand and no ADF lead is stored, it uses the contact's vehicle custom fields (`contact.vehicle_year`, `contact.vehicle_make`, `contact.vehicle_model`, and the matching trim, stock, VIN, price, source and comments fields).

AI summaries and dealer CRM updates: the dealer's workflows call `POST /adf/crm/<location>/ping` with header `x-adf-key` and body `{"contact_id": "{{contact.id}}", "event": "message"}` on every customer reply, and with `"event": "complete"` (the default) when a conversation is complete: the customer said goodbye, the chat was handed to a salesperson, or an appointment was booked. Fifteen minutes after the last message of either side, the contact's AI Summary field (`contact.ai_summary`) is overwritten with a fresh summary and a note is added, at every dealer, once per quiet period with new messages. After a complete ping the dealer's CRM also gets an ADF lead with that summary; a later completion with new messages sends an update with the same id and a higher sequence. The CRM address is the sub-account's custom value "ADF/XML Dealer CRM Email Outbound" (part of the dealer snapshot), or the dealer row's `crm_email` when that is blank or unreadable. The dealership needs a Call Coach setup, whose token reads the conversation (add the `locations/customValues.readonly` scope so it can read the custom value). `GET /adf/admin/crm` (header `x-admin-key`) shows what each dealer would use. Send one at once for a test with `POST /adf/admin/crm/<location>/<contact>` (header `x-admin-key`).

Lead dashboard: `GET /adf/admin/dashboard` (header `x-admin-key`) returns the private link `https://callcoach.rockstarai.app/adf/dashboard?key=...`. Put it in the Rockstar Designs RockstarTools > "ADF Dashboard" custom menu link. It lists every dealer address and every lead email (forwarded here, relayed to AWS, failed or skipped), lets you add, edit, pause and delete dealers, shows analytics and a watch list, and has a dry-run "Test a lead". Each lead's window shows the original email. Plain-text lead emails with no ADF (CARFAX at Jay Hodge Ford) are read by `src/adf/text.ts`. If the link leaks, `POST /adf/admin/dashboard/rotate` makes a new one and the old one stops working.

Later: once every dealer is on `cloudflare`, the leads domain's MX can move to Cloudflare Email Routing with a catch-all rule to this Worker (the `email()` handler), and SendGrid and AWS can be turned off. Both need Mat's OK.

## Live inventory search for dealer AI agents (`/inventory`)
HighLevel's knowledge base web crawler never removes sold cars. This replaces it for inventory: every dealer's own website is crawled at 1 AM Central (sold units drop off, new arrivals are added) and each dealer's Conversation AI agent searches it live through an MCP server.

- Dealers are listed in `worker/src/inventory/dealers.ts`. Adding one is one entry: the platform (`dealercarsearch`, `dealerinspire` or `overfuel`; look for "Powered by" in the site footer or the image host), the full inventory list path and the page shoppers are sent to. A dealer that has never been crawled is crawled within 10 minutes of the deploy. Another platform needs a reader in `inventory/parse.ts` and `inventory/crawl.ts`.
- Status page: `https://callcoach.rockstarai.app/inventory/setup` (same admin key as the Call Coach setup page). It shows each dealer's count, last crawls and crawl progress (pages done / total), has "Crawl now", a test search, and the two links to copy. For Jay Hodge Ford, McCloskey and Coastal, Crawl now starts a job and the page then reads short batches; keep the page open until it finishes. If the tab drops, open it again and press Crawl now to resume. `POST /inventory/admin/browser-run` starts those same jobs; the setup page continues the batches.
- Connect an agent (one time per sub-account): Settings > Labs > turn on "MCP support for Conversation AI". Then on the prompt-based agent (Auto-Pilot): MCP Servers > Add custom server > paste the dealer's **MCP URL** (no client id or secret). Tools: `search_inventory`, `inventory_overview`, `get_vehicle`. Then remove the inventory pages from the agent's knowledge base web crawl.
- The **search URL** answers the same search as JSON `{text}` (`?query=&body_type=&make=&model=&price_max=&miles_max=&condition=&sort=&limit=`, or a JSON body) for a HighLevel custom action, if MCP isn't available.
- Each dealer's link carries a token derived from `ADMIN_KEY`, so there is no extra secret. Changing `ADMIN_KEY` changes every link.
- Safety: a crawl that fails, finds nothing, or finds less than half of the night before keeps the old list and emails Mat. A dealer whose last good crawl is over 36 hours old is retried every 6 hours.
- **Feed files** (Jay Hodge Ford via vAuto and McCloskey via Overfuel; any dealer may send one, `crawl_trigger: 'feed'` stops crawling): the dealer's inventory system uploads a CSV (or a ZIP holding one) to the Rockstar FTP inbox, a DigitalOcean droplet built by `ai-audit/inventory-ftp/setup.sh`. Every 5 minutes the droplet posts the newest finished file to `POST /inventory/feed/<dealer>/<feed token>` ("Copy feed upload URL" on the status page; its token is separate from the MCP token). Each file replaces the dealer's whole list with the same safety checks as a crawl; columns are matched by name in `inventory/feed.ts`, and the answer lists the file's columns and any fields not found. No good file for 36 hours emails Mat (then every 6 hours). Add another dealer on the droplet's Console: `add-feed-dealer <slug> <feed upload URL>`, then read `/root/ftp-accounts.txt` for its login. Upload log: `/var/log/rockstar-feeds.log`.

### Auto.dev count check (optional)
Once a day after 6 AM Central, the Worker asks Auto.dev how many vehicles each dealer lists and compares that with our stored count. After 3 days of checks set each dealer's usual ratio (Auto.dev's count can run above or below the site's), a ratio below 70% of usual, Mat gets one email until the counts line up again. The status page shows each check under the vehicle count. It uses Auto.dev's free plan (about 160 of its 1,000 monthly calls) and is internal only: no Auto.dev data reaches the AI agents or shoppers.

To turn it on: sign in at auto.dev, copy the API key from the dashboard, then Cloudflare > Workers > rockstar-ai-audit > Settings > Variables and Secrets > add secret `AUTODEV_API_KEY`. Removing the secret turns the check off.
