# Rockstar AI Audit changelog

## v1.45: First touch uses the contact's vehicle when no ADF lead is stored
- `POST /adf/crm/<location>/first-touch` still builds the opener from the stored ADF lead when the Worker received one. When no stored lead matches (manually created HighLevel contacts for Dealer Connection and Dealer Inspire leads seen only in eLead), it reads the contact's own vehicle fields from the HighLevel contact already fetched: year, make, model, trim, stock, VIN, price, lead source and customer comments, by field key or id. A named vehicle gets the same vehicle opener, calendar times and booking email as an ADF lead. Comments with no vehicle still go through the existing no-vehicle opener. The generic "What can I get you information on?" line is used only when neither the ADF lead nor those contact fields exist. Consent, Do Not Disturb, after-hours text wording, and the once-per-contact guard are unchanged.

## v1.44: Browser inventory crawls run in short resumable batches
- Jay Hodge Ford, McCloskey and Coastal still crawl only while the Worker is answering an HTTP request from the setup page, because those sites refuse the cron crawler. Crawl now and browser-run no longer hold one 10-20 minute request open. The page starts a job, then calls `POST /inventory/admin/crawl/<dealer>/next` for each batch of about 20 vehicle pages, through InventoryFetcher, with the same bot name, `Accept: */*` and one request a second.
- Progress (sitemap snapshot, cursor, parsed vehicles) is saved in InventoryDesk after every batch. If the tab drops, opening the page or pressing Crawl now resumes from the cursor. A second batch for the same dealer waits if one is already in flight. Live inventory is replaced only after the full run passes the existing sanity checks.
- The setup page shows pages done / total. 429 and 5xx responses are retried with backoff, and each batch logs the dealer response statuses. MCP, search, feed and setup URLs are unchanged.

## Audit page v2.0: Rebel Pro redesign (draft, 2026-12-30)
- pages/audit.html puts the existing Rex chat inside a full Rebel Pro page with a hero, what you get, how it works, customer testimonials, and the matching rockstarinfo.com header and footer. Mobile visitors now start at the top of the page instead of being scrolled to the chat. Chat markup, API calls, saved sessions, and completion redirect are unchanged. See PUBLISH-REBEL-PRO.md.

## v1.43.6: Short customer acknowledgements no longer alert
- The unanswered text alert skips a closer such as "Thx you", "Got it, thank you", "Thanks Alfred!", "Will do!", "sounds good", "appreciate it", or an emoji-only reply, including punctuation, casing, and a trailing name. A question or request after the thanks still alerts, at every dealer that uses the watch.

## v1.43.5: Wildcat missing trade fields go out empty
- ADF leads posted to Wildcat (`6205zrhddscNmdtODZ0P`) now send every `adf.sellVehicle` field as a trimmed empty string when the lead has no trade. A single space there was copied into Trade Make / Trade Model, and Wildcat's `ADF/XML Leads AI Conversation Starter` treated it as a selling lead with no vehicle of interest, which turned Alfred AI off for 48 hours. Other dealers still get the single-space fallback. New lead intake, reading a kept email again, and the dashboard dry run all pass the dealer's location id into the payload.

## v1.43.4: First message never promises a contact method
- A lead with no vehicle and the comment "don't call me" was emailed "we'll keep it to text" although there was no phone number. The AI opener line no longer says how the customer will be contacted: a comment that only states a contact preference gets "What can I get you information on?" in code, without waiting on the model. A sentence that still promises texting, calling, or a contact preference is dropped; a helpful remainder, such as offering to email a Carfax or an out-the-door price, is kept.

## v1.43.3: "Ok thank you" no longer alerts
- Closers made of several words ("Ok thank you", "Okay thanks") are skipped like single ones.

## v1.43.2: Unanswered text alert sends from Rockstar
- The first alerts were refused because the manager had unsubscribed from email in the dealership sub-account. They now go out from the Rockstar sub-account.

## v1.43.1: Report when the unanswered text alert fails
- A failed check now emails the error, once a day for each distinct error.

## v1.43: Unanswered text alert for Wildcat
- A customer text with nothing after it for 15 minutes is now emailed to a Wildcat manager, even when the AI agent never saw it. See "Unanswered text alert" in the README.

## v1.42.2: Sold report shows how we helped
- "Rex Contacted" lists every sold buyer Rex sent a message to, replied or not, with verified help under the name. The "No Rex message" and separate replied sections are gone; the other buyers are listed as "More sold from your leads". Widget page v1.4.

## v1.42.1: Sold report headline is the total number of sold buyers
- The headline counts every sold buyer and the count cards are gone; the lists still split replied to Rex, messaged only, and no Rex message. Widget page v1.3.

## v1.42: Sold report, and confirmed dealer-CRM sales on the lead source widget
- Sales confirmed in a dealership's own CRM are listed in `worker/src/leads/sold.ts` (ids and dates only). The lead source widget counts them as sold without changing HighLevel, because marking a deal Won there starts the sold-customer messages.
- New page `GET /leads/<location>/sold?key=<view key>`: one month of sold buyers with lead date and sold date, split into replied to Rex, Rex messaged only, and no Rex message. Widget page v1.2.
- Jay Hodge Ford: 5 December sales recorded from the eLead sold report through 12/26.

## v1.41: Call Coach scores calls from RingCentral, GoTo Connect and CallRevu/Calldrip
- Dealers whose calls are not on HighLevel can feed their own phone system into Call Coach. Each dashboard now links to a new **Help and phone connections** page (`/coach/d/<location>/help?key=`) with step-by-step instructions and Connect buttons.
- RingCentral and GoTo Connect connect by the dealer's admin signing in once (OAuth, `/coach/connect/<source>/start` and `/callback`). Every 5 minutes the dealer's DealerCoach reads recorded calls from the last 24 hours (RingCentral company call log; GoTo Call Events Report), scores those 5+ minutes after they end, and renews the access token as needed. Both APIs are free to use. Only one sign-in phone system per dealer; connecting another replaces it. Disconnect is on the help page.
- Calldrip (CallRevu): the help page shows a private webhook address, `POST /coach/hook/calldrip/<location>/<hook key>`, that the dealer adds in Calldrip (Integrations, Webhook, JSON). "After the Call" events with a recording are queued and scored on the next check; other events are acknowledged and ignored. The help page explains that the CallRevu phone system without Calldrip has no self-serve feed and offers tracking numbers instead.
- Recordings from these systems are transcribed with Workers AI Whisper (new `AI` binding), cut into 1 MB slices (MP3) or 60 second pieces with rewritten headers (WAV). Transcripts carry no speaker labels, and the scorer is told so. Recordings play on the call page through the dealer's connection.
- Calls from these systems have no HighLevel contact, so they get the coaching email, dashboard entry and digest but no contact note. Staff are matched by the email or name the phone system gives, then the name heard on the call, against the sub-account's users and staff list.
- A HighLevel error on the 5 minute check no longer stops the phone system check; the error is still recorded.
- New optional secrets: `RINGCENTRAL_CLIENT_ID`, `RINGCENTRAL_CLIENT_SECRET`, `RINGCENTRAL_SERVER`, `GOTO_CLIENT_ID`, `GOTO_CLIENT_SECRET`. Setup page v1.14 shows the connected phone system in the dealer status line.

## v1.40.1: Auto.dev count check learns each dealer's usual ratio before alerting
- The first check (12/11) read Wildcat as 437 here vs 3,054 on Auto.dev and alerted. Auto.dev's unfiltered count carries old copies of sold cars, so the count now uses Auto.dev's default filters (a price, a vehicle page and photos).
- No alert goes out until 3 days of checks set the dealer's usual ratio; after that, a ratio below 70% of usual alerts as before. The earlier rule (alert below half of Auto.dev's count on day one) is gone. Changing how the count is taken clears the check history and any alert state once, on deploy.

## v1.40: Free VIN decode on leads, and a daily Auto.dev count check on dealer inventory
- A lead (ADF or plain text) whose vehicle or trade has a VIN but a blank year, make, model or trim gets the blanks filled from NHTSA's free vPIC decoder before it posts to HighLevel, so opener texts, drips and the CRM update name the car. Only blank fields are filled, a failed or slow decode (4 second limit) leaves the lead as it was, and each fill adds a "vin decode:" line to the lead's extra details. Reading a kept email again does the same.
- New optional secret `AUTODEV_API_KEY` (Auto.dev free plan). Once a day after 6 AM Central, InventoryDesk looks up each dealer's Auto.dev dealer id from a few of its own VINs (again every 30 days), asks Auto.dev how many vehicles that dealer lists, and compares it with our stored count. Our count below half of theirs, or below 70% of the usual ratio once 3 days of history exist, emails Mat once until the counts line up again. The inventory status page (v1.3) shows the latest check under each dealer's vehicle count. Internal only: nothing from Auto.dev reaches the AI agents or shoppers.

## v1.39: AI summary email to a dealer's managers when a conversation is complete
- Dealer rows take a new optional setting, `summary_emails` (a list, or a comma-separated string, of up to 10 addresses). After a "complete" ping (conversation closed, handed to a salesperson, or appointment confirmed) and 15 quiet minutes, those managers get one email with the AI summary, the customer's phone and email, lead source, vehicle of interest and trade, the latest messages, and an "Open the conversation" button to the contact in HighLevel (desktop only; the email says to reply from the LeadConnector app on a phone). It goes out once per completed conversation with new messages, from the dealer's leads address as "Rockstar AI", and a note on the contact records who got it.
- This replaces the ADF update for dealers whose CRM files every ADF as a new lead (eLead at Jay Hodge Ford). A dealer can have the email, the CRM ADF, both, or neither. The dashboard's dealer form keeps `summary_emails` when it saves.

## v1.38.1: A vehicle page that fails to load no longer drops a car still for sale
- The Jay Hodge Ford read removes a car only when it leaves the site's inventory sitemap. If a car is still listed but its page can't be read that night, its stored record is kept instead of being dropped until the next run.

## v1.38: Jay Hodge Ford inventory read from its website's vehicle pages
- DealerInspire's /llm/inventory/ list only answers AI crawlers it recognizes; everyone else is sent to the normal search page, whose cars load in the browser, so the reader found 0 vehicles. The DealerInspire reader now walks the site's inventory sitemap and reads each vehicle page's own record (VIN, stock, year, make, model, trim, body, color, New/Used/Certified, asking price) plus its Mileage detail, one page a second as the site's robots.txt asks (about 7 minutes for ~370 vehicles).
- Jay Hodge Ford moves from crawl_trigger "feed" to "browser", so the nightly browser run reads it until the vAuto feed arrives. A run that can't read more than 20% of the vehicle pages keeps yesterday's list.

## v1.38.3: Unreadable lead emails stay on Cloudflare
- An email to a Cloudflare dealer that holds no ADF or plain-text lead was relayed to the old AWS intake, which drops emails without ADF anyway. It is now logged as failed with the whole email kept (viewable and readable again from the dashboard), Mat gets one email per message (SendGrid retries do not alert again), and SendGrid gets 200. Only addresses no dealer here owns still go to `ADF_AWS_RELAY_URL`; with that secret removed they are logged as skipped. This takes AWS out of the path for all five dealers before its shutdown.

## v1.38.2: First-touch email comes from the assigned rep
- The first-touch email is sent from the contact's assigned user's email address (HighLevel `emailFrom`), matching the rep who signs it. A contact with no assigned user, or a user with no email, still sends from the sub-account's default address.

## v1.38.1: First-touch text drops its own opt-out line
- HighLevel already appends "Reply STOP to unsubscribe." to a contact's first text, so the first-touch text (`contact.first_touch_sms`) no longer ends with "Reply STOP to opt out." and customers get one opt-out line, not two.

## v1.38: First-touch email + text for new leads, with a "first response sent" ADF to the dealer's CRM
- New `POST /adf/crm/<location>/first-touch` (`x-adf-key`, body `{"contact_id"}`), called by a dealer's intake workflow once a new lead's contact exists. Once per contact it emails the customer through HighLevel (vehicle from the lead, two real open times from the dealer's sales calendar, and a "Pick a time to visit" booking button), then emails the dealer's CRM an ADF update whose comments open with "FIRST RESPONSE SENT TO CUSTOMER" and carry the email's full text and send time, and adds a note to the contact. The matching text is written to `contact.first_touch_sms` for the workflow to send in its texting hours; a text written after 9 PM words its times from the next morning.
- Leads with no vehicle get the AI opener line (v1.34) in place of times. No calendar read (missing `calendars.readonly` scope or an error) falls back to "later this afternoon or tomorrow morning" style choices.
- Dealer rows take two new optional settings, `first_touch_calendar_id` and `booking_url`; a dealer without a calendar id answers `not_set_up`. The dashboard's dealer form keeps them when it saves.
- First built for Jay Hodge Ford, to stop Ford's lead response clock. Whether eLead counts the ADF update as a response is not confirmed yet.

## v1.37.3: Coastal reads Overfuel's published CSV feed
- Overfuel published Coastal Auto Group's inventory at a fixed CSV link (38 columns, including Condition, Body, Certified, colors, drivetrain, MSRP, Price and VDP Url). Coastal moves from crawling 972cars.com pages to that link, still in the nightly browser run.

## v1.37.5: Deleted contacts are skipped on every path, at every dealer
- v1.37.4 only caught a deleted contact when the conversation was read. The CrmSync alarm now drops the sync quietly whenever any HighLevel call for the contact (messages, contact record, AI Summary field, note) answers 404 or CONTACT_NOT_FOUND, so a contact deleted mid-run never emails Mat. The lead safety net (`/leadwatch`) answers 200 `contact_gone` instead of 502 for a deleted contact. The check is one shared `isContactGone` in `highlevel.ts`.

## v1.37.4: A deleted contact ends its CRM sync quietly
- Redemption contact uwgWBiZ1iGfEGO5kXAbL was gone by the time its 15 minute wait ended, so every try failed with HighLevel 400 CONVERSATIONS_CONTACT_NOT_FOUND and Mat got a failure email. When HighLevel answers 404 or CONTACT_NOT_FOUND for the contact, the CrmSync object now clears its state and logs `contact_gone` with no retry or email. A later ping for the same id starts fresh.

## v1.37.3: CRM leads name the original lead source in the comments
- ProMax showed our McCloskey test lead as Leadsource Internet / Adsource Rockstar. The dealer's CRM already gets the original lead straight from the provider, so the ADF update keeps Rockstar AI as its provider. The customer comments now open with "Original lead source: <provider>" (the provider the lead came in from, else the HighLevel contact source), so the source shows in the CRM notes. The provider name still reads "Rockstar AI (<source>)".

## v1.34.2: LocalShift leads show as Facebook Marketplace
- LocalShift (sender support@localshift.io) posts dealer inventory to Facebook Marketplace and emails each Marketplace chat as ADF. Its provider name is now "Facebook Marketplace" (dashboard, lead log, CRM ADF) at every dealer. `adf.leadInfo.source` stays the sender domain `localshift.io`, which the dealers' intake workflows match on.

## v1.37.2: Body type from the model name when a feed has none
- Overfuel's McCloskey CSV has no body style, so 100 of 170 vehicles had no body type and "SUVs under $30k" missed every Wrangler and Grand Cherokee. `bodyFrom` now falls back to SUV, coupe and sedan model lists, and the truck list matches Super Duty "F-250SD" and Ram/F-series 4500/5500 HD.

## v1.37.1: McCloskey's CSV feeds are read by the nightly browser run
- static.overfuel.com answers the scheduled crawler (InventoryDesk) with 403, like the dealer sites, but gives the Worker 200 while it answers a browser request (probe 12/08: 170 vehicles). McCloskey goes back to `crawl_trigger: 'browser'`, still reading the CSV links instead of the website pages.

## v1.37: McCloskey reads Overfuel's published CSV feeds
- Overfuel published one CSV per McCloskey site at fixed links (BigJoeAuto.com and Big Joe Truck Town), refreshed around midnight and noon UTC, in-stock units only. New platform `csv` with `csv_urls`: the 1 AM run fetches every link, reads each with `feed.ts`, and joins them (a VIN listed twice is kept once). McCloskey moves from the nightly browser run to the Worker's own schedule, so no FTP is needed for it.
- `feed.ts` also matches a "Vehicle Page URL" column. Overfuel's file has no body style or color, so body type comes from the model name.

## v1.36.1: Any dealer can send an inventory feed file
- McCloskey (Overfuel) will also send inventory by FTP. Every dealer now has a feed upload URL, so a vendor's file can be checked while the dealer is still crawled; switch the dealer to `crawl_trigger: 'feed'` once the nightly file runs, or the next crawl replaces the file's list. Status page v1.2 shows "Copy feed upload URL" for every dealer and hides "Crawl now" only for feed dealers.

## v1.36: Inventory feed files (vAuto) for dealers whose sites block the crawler
- Jay Hodge Ford's DealerInspire site gives the crawler 0 vehicles, and Rick also runs vAuto, which exports inventory by FTP. New `crawl_trigger: 'feed'`: the dealer's inventory system uploads a CSV to the Rockstar FTP inbox (DigitalOcean droplet, `inventory-ftp/setup.sh`), which posts each new file to `POST /inventory/feed/<dealer>/<feed token>`. The file replaces the dealer's list through the same `applyCrawl` checks (kept_previous on a short or empty file).
- `inventory/feed.ts` reads CSV, tab or pipe files and finds each field by known header names (VIN, Stock #, New/Used, Year, Make, Model, Series/Trim, Body, Odometer, Internet Price/Price, MSRP for new units without a price, Exterior Color, Drivetrain, VDP URL); the upload answer lists the file's columns and the fields it could not find.
- Feed tokens are HMAC(ADMIN_KEY, "inventory-feed:<slug>"), separate from the agent's MCP token, so an agent URL can't overwrite inventory. Status page v1.1 shows "Copy feed upload URL" for feed dealers and hides "Crawl now" for them.
- A feed dealer with no good file for 36 hours gets a failed entry and an email to Mat, repeated every 6 hours (dealers that never sent a file are skipped).
- Jay Hodge Ford moves from the nightly browser run to `feed`.

## v1.34.1: No AI summary without a customer message; live chat counts
- The first real pings (Wildcat 12/07) summarized a staff notification contact whose only messages were internal emails with no readable text, so the AI Summary field got "no conversation on file". A summary is now written only when the conversation has at least one readable customer message; otherwise the quiet period is marked done and nothing is written (a CRM send still goes out when one is due).
- Live chat (`TYPE_LIVE_CHAT`, `TYPE_WEBCHAT`) and Google Business messages now count as conversation, so chat-widget conversations get summaries and hold the 15 minute wait.

## v1.35.1: Opener line never names a day or time
- The AI opener line for no-vehicle leads could suggest "this afternoon or tomorrow" in a text that goes out at night. Its two-choice question now offers choices like "new or used?" and never names a day or time.

## v1.35: AI opener line for leads with no vehicle
- Mat's rule (12/07): when a lead names no vehicle, the first text answers the customer's comments and moves the conversation forward; when the comments are blank too, it asks "What can I get you information on?". Every ADF post now carries `adf.leadInfo.opener`: empty when the lead names a vehicle (dealers keep their vehicle opener), "What can I get you information on?" when there are no comments, otherwise a short Claude-written reply to the comments that ends with one question (no invented prices, stock or approvals; falls back to "Thanks for reaching out. What can I get you information on?" on any error). Dealer intake workflows map it to a contact field and use it in their no-vehicle opener (`adf/opener.ts`).

## v1.34: Fresh AI summary after every quiet conversation, at every dealer
- Mat 12/07: every time a conversation goes quiet for 15 minutes, a new AI summary should overwrite the contact's AI Summary field and be added as a note, at all dealers, again for every later conversation with the same contact. Before this, `CrmSync` only summarized when it sent a dealer's outside CRM, never wrote the field, and did nothing at Wildcat and Redemption.
- The ping now takes `"event"`: `"message"` (sent on every customer reply) or `"complete"` (goodbye, handover, booked; the default, so the existing CRM push workflows keep working). Fifteen minutes after the last message of either side, a quiet period with new messages gets a fresh summary in `contact.ai_summary` plus a note "Rockstar AI conversation summary". After a complete ping, dealers with a CRM address also get the ADF, as before; a CRM send with nothing new to summarize reuses the last summary.
- Pings are accepted for every dealer in the router; the answer for an unknown location is `not_set_up` (was `no_crm`). A failed retry no longer overwrites a summary already written.

## v1.33.3: No more "Got your request on the    ." when a lead has no vehicle
- ADF leads with no vehicle (Overfuel calculator, contact-us forms) were posted to HighLevel with a single space in interest vehicle year, make, model and trim, the old AWS habit. HighLevel counts a space as "not empty", so openers took the "+ vehicle" branch and texted a blank car (McCloskey, Alyssa Hamilton 12/07). Those four fields now go out empty, so the dealers' existing no-vehicle branches fire. Other fields keep the single space.
- New key `interestVehicle.modelOrVehicle`: the model, or the word "vehicle" when there is none, for drip emails like "Are you still interested in the ...?" (Coastal maps it to Lead Model).

## v1.33.2: Staff added right after enrolling are no longer lost
- The background save of a new enrollment to Rockstar Designs wrote back the copy it read before calling HighLevel, which wiped staff the dealer added on the staff page in the meantime (seen on the live test). Background steps now re-read the signup and change only their own field (`OnboardDesk.update`).

## v1.33: Dealer CRM address from HighLevel, sent 15 minutes after a conversation completes
- The CRM sender (`CrmSync`) now takes the dealer's CRM address from the sub-account's "ADF/XML Dealer CRM Email Outbound" custom value, so a dealer can change it in HighLevel. When that value is blank or the token can't read custom values, it uses the dealer row's `crm_email`, and the CRM send log says so.
- Dealer rows set 12/07: Coastal leads@972cars.email, Jay Hodge Ford sales@jayhodgefordofmorrilton.forddirectcrmpro.com, McCloskey McCloskeyMotors@promaxonline.net. Redemption and Wildcat have no outside CRM.
- The ping (`POST /adf/crm/<location>/ping`) is now sent by the dealer's workflows when a conversation is complete (goodbye, handover to a salesperson, appointment booked). The ADF goes 15 minutes later, held back while new messages arrive; a later completion with new messages sends an update with a higher sequence. Pings are accepted for any dealer; a dealer with no CRM address sends nothing.
- `GET /adf/admin/crm` (x-admin-key) lists each dealer's HighLevel token status and the CRM address a send would use, with where it came from.

## v1.33.1: dealeronboarding.rockstarcrm.app in the Worker config
- The enrollment site's custom domain is now listed in `wrangler.jsonc`, so a deploy keeps it.

## v1.33: Our own dealer enrollment site, auto lead address, calendar and locked-down logins
- New enrollment site served by this Worker at `dealeronboarding.rockstarcrm.app` (and at `/enroll` on the Worker's own address until that domain points here). Page `pages/enroll.html` v1.0, code `src/onboard/site.ts` and `enroll.ts`. It asks everything the old HighLevel Dealer Enrollment form asked, with real Street/City/State/ZIP fields, plus: Franchise or Independent; for Independent "Do you specialize in sub-prime financing?" Yes/No; weekly sales hours; Current CRM; the CRM's ADF/XML lead email (with help text); Inventory Provider company, contact name, phone and email; an optional logo.
- On submit the lead address `<dealershipname>@leads.rockstarcrm.app` is made at once in the lead router (`AdfRouter.claimAddress`; city or a number is added if the name is taken). Leads to a dealer with no webhook yet are held as pending ("held until the dealer's HighLevel account is connected") and posted as soon as the webhook is saved. The dashboard accepts a dealer with neither location id nor webhook.
- The enrollment is saved in Rockstar Designs right away: contact upsert with the custom fields (new fields Current CRM, Dealership Type, Sub-Prime Specialist, Staff Access Level), a full note, and tags `dealer enrollment submitted`, `dealer`, `dealership`, `dealership customer`. Mat's review email goes out at once (no 10-minute wait).
- The dealer then lands on a staff page (reusable link `/staff/<id>?k=`): name, email, mobile, title, working hours, receives leads Yes/No, User or Administrator. Each staff contact is saved in Rockstar Designs with `dealer`, `dealership`, `dealership customer`. Staff added after approval email Mat.
- Review page v1.2: Sub-Prime Deal Desk pre-selected when the dealer said yes; logo from the enrollment; Leads column (round robin); lead address editable until connected; sub-account feature switches (the 25 HighLevel location permissions, applied on Approve) plus the list of switches that only exist by hand (AI Studio, WordPress, WhatsApp, commerce off, Ask AI on); an editable welcome email to the enrollee with their lead address, sent from Rockstar Designs on Send; "Create logins for new staff" after approval.
- Every login made by onboarding (old form or new site) gets locked-down access (`src/onboard/access.ts`): users get contacts, conversations, tags, opportunities, Ask AI and booking appointments but cannot edit calendars; admins also get calendar editing, Settings and reports; nobody gets AI agents, AI Studio, Voice AI, Conversation AI, workflows or payments.
- New Connect step (`POST /coach/admin/onboard/<id>/connect`, `src/onboard/location.ts`): with the new sub-account's Private Integration token and its ADF/XML Leads (intake) webhook it makes the round robin "Dealership Sales Calendar" (dealer hours, store address, sticky contact off), each rep's working hours limited to the store's, reminders (email 24h + 2h with reschedule link, text 2h + 1h, to customer, guests and rep, with a map link), tags staff contacts `staff`, `stop bot`, `ai off`, and points the lead address at the sub-account so held leads are delivered.

## v1.32: Lead system watches itself every 10 minutes
- The weekend checks ran from Mat's Chrome, which stops when his Mac sleeps. The Worker's 10 minute cron now calls `AdfRouter.health()`, which needs no browser and emails Mat only about a problem:
  - retries more than 5 minutes overdue (the router's alarm did not run) are sent, and the alarm is set again;
  - quiet dealers are checked, now including dealers still relayed to AWS (Wildcat), one email per quiet spell;
  - a relay to the old AWS intake still failed after 30 minutes of SendGrid retries is emailed once (new `health_alerts` table);
  - no lead email for any dealer in 8 hours (SendGrid Inbound Parse likely broken) is emailed once per silent spell.

## v1.31.1: Wait longer for HighLevel before trying a lead again
- Donna Irby's CARFAX lead (re-read 12/05 10:19 PM CT) landed in Jay Hodge Ford's HighLevel on the first post, but HighLevel took more than 15 seconds to answer, so it was posted twice more. The webhook wait is now 60 seconds. The dealers' 24-hour "ai greeted" locks kept the extra posts from texting the customer again.

## v1.31: Plain-text lead emails (CARFAX) read and delivered, and every lead email kept
- Jay Hodge Ford's CARFAX account sends plain "Label: value" emails, not ADF. The old AWS intake skipped every one ("No XML Content", 8 since 12/02), so none reached HighLevel. McCloskey, Redemption and Wildcat get CARFAX as ADF and were fine.
- New `src/adf/text.ts` reads a plain-text (or HTML-only) lead email: a dictionary of label names for customer, vehicle and trade-in fields, a combined "Year/Make/Model" split, the "X is interested in" line for the name, multi-line comments, and every unknown label kept in `extras`. It needs a phone or email plus a name or vehicle. A "Trade-In" subject puts the car in the trade slot.
- A `cloudflare` dealer's email with no ADF is now read this way and posted to its webhook like any lead (same payload, same skip rules, so CARFAX "Phone Lead" emails are still skipped). Only an email with no lead at all is relayed to AWS.
- Every lead email is kept with its log row (`raw` column: from, subject, text and HTML bodies, up to 5 attachments). The dashboard's lead window shows it under "Original email", with the HTML in a sandboxed frame.
- `POST /adf/dashboard/api/leads/<id>/retry` also reads a failed or relayed email that had no ADF again from the kept email and posts it ("Read again and send to HighLevel" in the lead window).
- Test a lead accepts a plain-text lead email and shows how it was read. Page `adf-dashboard.html` v1.2.

## v1.30.1: A lead the new parser can't find ADF in goes to the old intake
- A CARFAX lead to Jay Hodge Ford (12/05 9:01 PM CT) came through with no ADF the parser could find and was dropped. While AWS still runs, an email for a `cloudflare` dealer with no ADF found is now relayed to the old intake byte for byte (logged as relayed, "no ADF found by the new parser") instead of failing.
- Every attachment except images, audio and video is now read for ADF, whatever its name or type, since providers label ADF files many ways.
- An email with no ADF keeps a sample (attachments, text and HTML bodies) in the lead's detail, so the parser can be taught that format.

## v1.30: Ignore a former client's lead address
- Watch list > unknown addresses gets an Ignore button (with a confirmation) and an "Ignored addresses" list with Stop ignoring. An ignored address's lead emails are answered 200 and dropped without logging or relaying, and its logged leads are removed. `POST /adf/dashboard/api/ignored {"address","ignored"}`; refused while a dealer owns the address. Page `adf-dashboard.html` v1.1.

## v1.29.6: Browser-started inventory run for sites that refuse the scheduled crawler
- McCloskey, Coastal and Jay Hodge Ford answer 403 to every request the scheduled crawl makes (from the desk, or through the InventoryFetcher binding), and 200 to the Worker while it answers a browser's request. Dealers now have `crawl_trigger`: `schedule` (Redemption, Wildcat) or `browser` (the other three).
- `POST /inventory/admin/browser-run` (x-admin-key) reads every `browser` dealer's pages in the Worker handling that request and hands the result to the desk (`InventoryDesk.applyCrawl`), with the same keep-the-old-list and alert-once rules. Mat's browser calls it nightly at 1 AM Central until the dealers' vendors send inventory feeds. `POST /inventory/admin/crawl/<dealer>` crawls a `browser` dealer the same way.
- The 1 AM schedule and the 10 minute catch-up crawl only `schedule` dealers, so the three are not crawled into a 403 and alerted about every night.

## v1.29.5: Inventory pages fetched by the Worker
- v1.29.4 moved the desk to Chicago (ORD, US) and the sites still answered it 403, while the Worker (ATL, US) got 200 with the same bot name. Location was not the cause: McCloskey, Coastal and Jay Hodge Ford refuse requests made by a Durable Object.
- New `InventoryFetcher` entrypoint (`src/inventory/fetcher.ts`), bound to this same Worker as `INVENTORY_FETCHER`. The desk makes every crawl page request through it, with the same honest bot name.
- The probe's `crawler` part now shows the desk's own requests (`direct`) next to the same requests through the Worker (`via_worker`).

## v1.29.4: Inventory desk pinned to the US
- The v1.29.3 probe showed the headers were never the problem: the Worker got 200 from McCloskey, Coastal and Jay Hodge Ford with every client name, while the InventoryDesk object got 403 with all of them, even for `/inventory.md`. The object sits wherever its first request came from, and these sites refuse traffic from outside the US.
- The desk is now `idFromName('us')` with `locationHint: 'enam'` (eastern North America). The old "all" desk is left unused; the 10 minute cron crawls every dealer into the new one within minutes of the deploy.
- The probe also reports where its requests left from (Cloudflare data center and country) and how many vehicles the dealer's reader finds on the list page.

## v1.29.3: Inventory crawl sends plain Accept headers; probe compares Worker and crawler
- McCloskey, Coastal and Jay Hodge Ford answered the probe (Worker, `Accept: */*`) with 200 but the crawl (inside the InventoryDesk object, browser-style Accept headers) with 403. The crawl now sends only the bot name and `Accept: */*`.
- The probe also runs from inside InventoryDesk and tries the old browser-style headers, so one run shows which of the two made the difference.

## v1.29.2: Inventory site probe
- `POST /inventory/admin/probe/<dealer>` (x-admin-key) fetches the dealer's inventory page, robots.txt and inventory.md from the Worker under the crawler's bot name and a plain RockstarAI name, and reports each status and server, to find out why a site answers 403.

## v1.29.1: Inventory alerts once per failure streak, one email per run
- A dealer whose crawl fails is emailed about once, then not again until a crawl works and fails again. The nightly run sends one email listing every dealer that just started failing, instead of one email per dealer.

## v1.29: Live inventory search for dealer AI agents
- New `worker/src/inventory/`: every dealer's own website is crawled at 1 AM Central (crons at 06:00 and 07:00 UTC, the one that is 1 AM in Chicago runs) and the dealer's HighLevel Conversation AI agent searches it through an MCP server, `POST /inventory/mcp/<dealer>/<token>`. Sold units drop off and new arrivals are added every night, which HighLevel's knowledge base crawler never did.
- Site readers for DealerCarSearch (Redemption, Wildcat: listing pages at 100 per page, body type from the site's own body filters, where "Wagon" means SUV), DealerInspire (Jay Hodge Ford: the site's `/llm/inventory/` list for AI tools) and Overfuel (McCloskey, Coastal: the vehicle records in the page data).
- Tools: `search_inventory` (free text plus body type, make, model, year, price, miles, condition, sort), `inventory_overview` (counts by type and make, price range) and `get_vehicle` (stock number or VIN). Answers are short lines with price, miles and the listing link; vehicles with no price say "no price listed yet", and a price-range search also names matching vehicles with no price.
- `InventoryDesk` Durable Object (migration v7) stores the lists and runs one dealer per alarm. A crawl that fails, finds nothing, or finds under half of the night before keeps the old list and emails Mat; a dealer never crawled is crawled by the 10 minute cron, and a stale one is retried every 6 hours.
- `GET /inventory/search/<dealer>/<token>` gives the same answers as JSON for a custom action. Status page `GET /inventory/setup` (`pages/inventory-setup.html` v1.0) with counts, recent crawls, Crawl now, a test search and the links to copy; admin routes under `/inventory/admin` (x-admin-key). Tokens are derived from `ADMIN_KEY`.
## v1.28.1: Unknown lead addresses stop SendGrid retries
- When no dealer owns an address and the old AWS intake answers 404 (its dealer table lacks it too), the email is logged as skipped and SendGrid gets 200, instead of a 502 that made SendGrid retry it for days and showed it as failed on the dashboard. These emails were always dropped; they still show on the Watch list under unknown addresses.

## v1.28: ADF lead dashboard (replaces the old ghlsupportbot dashboard)
- New page `pages/adf-dashboard.html` v1.0 at `GET /adf/dashboard?key=<key>`, for the RockstarTools "ADF Dashboard" custom menu link. Tabs: Leads (dealer, status, date and search filters, sortable columns, 50 per page, click a lead for its fields, HighLevel payload and original ADF), Dealers (add, edit address/name/webhook/CRM email, switch Cloudflare/AWS, pause/resume, delete a paused dealer behind a confirmation), Analytics (date range, total/forwarded/relayed/failed/skipped/delivery-rate/CRM cards, leads by dealer, leads by day, per-dealer breakdown, leads by source, skip reasons), Watch list (quiet dealers, failed leads with Resend, retries in progress, leads to unknown addresses, paused dealers, dealer CRM sends) and Test a lead (dry run: shows the parsed lead, the HighLevel JSON and the CRM ADF; nothing is logged, posted or emailed). Times show in the viewer's local time.
- The key lives in the `AdfRouter` (made on first use). `GET /adf/admin/dashboard` returns the private link; `POST /adf/admin/dashboard/rotate` replaces it.
- Every lead email is now logged, not only `cloudflare` dealers: relays to AWS log as `relayed` (light parse for customer and source), relay failures as `failed`, addresses with no relay as `skipped`. Logging never turns a relay that worked into an error. A SendGrid retry updates the same row.
- Dealers get `paused`: a paused address's leads are logged as skipped and neither parsed nor relayed. Only a paused dealer can be deleted. `PUT` dealers accepts `original_address` to change an address; a body without `paused` keeps the current state.
- Lead log stores the raw ADF (`xml` column, added in place) and the clean provider name (`providerName`), with a `received_at` index. New `crm_sends` table: `CrmSync` records every send and final failure. Failed leads can be resent from the dashboard.
- Shared pieces moved out: `adf/http.ts` (JSON, key checks, dealer validation and save), `adf/rules.ts` (skip rules, customer line), `adf/dryrun.ts` (the test lead).

## v1.27: ADF lead router and dealer CRM updates (McCloskey first, nothing switched on)
- New `worker/src/adf/`: the Cloudflare replacement for the AWS ADF intake (SendGrid Inbound Parse -> API Gateway -> Lambda). `POST /adf/inbound/<ADF_INBOUND_KEY>` takes SendGrid's post. A dealer marked `cloudflare` gets its leads parsed, logged and posted to its HighLevel webhook in the same `adf.{leadInfo,contact,interestVehicle,sellVehicle}` shape (blanks as " ", `source` = sender domain), so the dealers' intake workflows need no change. Extra keys carry the provider name, lead id, request date, address, timeframe, other phones and any ADF fields with no slot.
- Every other address is relayed byte for byte to `ADF_AWS_RELAY_URL`, so dealers move one at a time and no lead address changes. A failed relay answers 502 and SendGrid retries.
- Parser (`parse.ts`): lowercase tags, field aliases (odometer/mileage/miles/km, stock/stocknumber, price/msrp, color), trade-in found by `interest` with the old positional fallback, ADF read from the text body, an XML attachment or an HTML body. Same skip rules as AWS (blocked test sender, subject containing "Phone") and de-duplication.
- `AdfRouter` Durable Object (migration v6): dealer list, 180-day lead log, retries at 1, 5, 15, 60 and 180 minutes, and an email to Mat when a lead can't be read, can't be delivered, or an address goes quiet for its `quiet_hours`. Admin: `GET/PUT /adf/admin/dealers`, `GET /adf/admin/log` (x-admin-key).
- `CrmSync` Durable Object, one per contact: `POST /adf/crm/<location>/ping` (x-adf-key = `ADF_KEY`) from the dealer's workflows starts a 15 minute wait; the send waits for 15 quiet minutes after the last message either way, then emails the dealer CRM a spec ADF 1.0 lead (`<?ADF VERSION "1.0"?>`, `vendorname`, `provider`, `id source="RockstarAI"` with a rising `sequence`, status `resend` for updates) with a fresh Claude summary of the whole conversation and the latest messages. Re-engagement sends an update. A note is added to the contact; three failed tries email Mat. `POST /adf/admin/crm/<location>/<contact>` sends at once for testing.
- Sent through Cloudflare Email Service (`send_email` binding `ADF_EMAIL`) from the dealer's lead address. An `email()` handler is ready for when leads.rockstarcrm.app's MX moves to Cloudflare Email Routing.
- Shared helpers: `anthropic.ts` (one Claude client for the whole Worker), `ghl.contactMessages` (now behind `outboundSince`), `ghl.contact` returns the address and source, `readJsonBody` exported from leadwatch.

## v1.26.2: Lead source widget footer says RockstarAI
- `pages/lead-source-widget.html` v1.1: the footer reads "Live from RockstarAI" and the loading line reads "Loading…", so the dealer-facing widget doesn't name HighLevel.

## v1.26.1: Lead source widget treats "undefined" as a blank source
- Some lead providers write the literal text `undefined` (or `null`) into Source. Those leads now fall back to HighLevel's first attribution or "No source" instead of showing an "Undefined" row.

## v1.26: Live lead source widget for dealer dashboards
- New `GET /leads/<location>?key=<view key>` (`worker/src/leads/`, page `pages/lead-source-widget.html` v1.0): the monthly leads-by-source report as a live page for a HighLevel dashboard's Embed element. A month picker covers this month and the 11 before it, in the dealership's own time zone; the current month refreshes every 10 minutes.
- `GET /leads/<location>/data?key=&month=YYYY-MM` builds the numbers with the dealership's Call Coach token, which never reaches the page. Pipeline dealerships (Wildcat, Redemption, Jay Hodge Ford) count opportunities in the Leads pipeline as sold, open or lost; Coastal and McCloskey, whose deals don't move through a pipeline yet, count new contacts. A blank Source falls back to HighLevel's first attribution (Facebook, Instagram, website chat, added by hand) and CSV uploads are left out. Results are cached 10 minutes for the current month and 6 hours for past months.
- Plate colours and counting method per dealership are in `leads/dealers.ts`. The token needs `opportunities.readonly` and `contacts.readonly`.
- The setup page (`pages/call-coach-setup.html` v1.13) shows a "Lead source widget" link for each dealer next to the dashboard link. `coach/ghl.ts` exports `request` and `VERSION` for reuse.

## v1.25.2: Safety net takes a longer look back for time-windowed workflows
- `/leadwatch` accepts an optional `lookback_minutes` (top level or `customData.lookback_minutes`, 5 to 960, default 30). McCloskey's and Coastal's AI starters only text between 8 AM and 9 PM, so their safety nets run in the same window and ask for 720 minutes. A lead that came in at 8:55 PM and got its opener at 8:57 PM is then checked the next morning without a false alarm. Calls without the field behave as before.

## v1.25.1: Safety net accepts HighLevel's standard webhook
- `/leadwatch` now takes bodies up to 256 KB. HighLevel's standard Webhook action sends the whole contact with its custom fields, which can pass the old 10 KB limit; `contact_id` is read from that payload, and `tag` from the top level or the webhook's custom data (`customData.tag`).

## v1.25: New-lead safety net re-starts a missed AI opener
- New `POST /leadwatch/<location>/check` (`worker/src/leadwatch/routes.ts`, `x-leadwatch-key` = new `LEAD_WATCH_KEY` secret). A dealership's lead workflow calls it 10 minutes after a new lead's AI tag. When no text, email or social message has gone out to the contact in the last 30 minutes and the contact has a phone number, the tag is removed and added again so the AI agent's outbound trigger fires, and the contact gets the tag `ai opener retried` and a note. HighLevel dropped that trigger for a Wildcat lead on 2026-12-02, which left him with no first text.
- Uses the dealership's Call Coach token (`DealerCoach.leadWatchAccess`). New HighLevel helpers in `coach/ghl.ts`: `outboundSince`, `addTags`, `removeTags`.

## v1.24: Order the dealer's Deal Desk from the new client review page
- The review page (`pages/onboard-review.html` v1.1) has a Deal Desk card that asks the `payment-calculator/NEW-CALCULATOR.md` questions up front: the dealer logo (shrunk in the browser to 800 px), standard or subprime (no subprime for powersports), adjustable or Multi-Payment grid as the default with the grid's rate, terms and down payments, the accent color (blank matches the logo), the subdomain (suggested from the dealership name) and the quote alert emails (prefilled from the logins).
- Approve saves the answers with the signup. The logo is kept in the `OnboardDesk` Durable Object and served at `/coach/logo/<id>?t=<logo token>`, a public link with its own secret, so the Deal Desk build can use it. The summary email and the note on the client contact carry the full build brief and say to tell Claude "Build the Deal Desk for <dealer>".
- For a dealer that is already created, "Save and send Deal Desk details" (`POST /coach/admin/onboard/<id>/deal-desk`) does the same without touching the sub-account.
- The signup reader uses HighLevel's built-in Street Address, City, State and Postal Code form fields when the Dealer Enrollment form has them, and falls back to splitting the free-text address box.

## v1.23: New client onboarding with an Approve button
- Every 10 minutes a cron trigger reads the Auto signup form (Dealer Enrollment AI) in Rockstar Designs. Each new dealership is kept in the new `OnboardDesk` Durable Object (migration v5) and Mat gets an email with a "Review and approve" link.
- The review page (`pages/onboard-review.html` v1.0, at `/coach/setup/onboard/<id>`, behind the existing Cloudflare Access) shows the form answers, lets Mat fix the name and address, pick the snapshot (remembered per product line) and tick which logins to create. Staff come from the Dealership Staff Enrollment form, matched by dealership name; GM, owner and similar titles default to admin.
- Approve creates the sub-account from the snapshot with the agency token (`GHL_AGENCY_TOKEN` secret, `GHL_COMPANY_ID` var), creates each login with a random password (users set their own with "Forgot password"), tags the client contact `sub-account created`, adds a note and emails Mat a summary with the manual next steps (phone number, A2P 10DLC, domain, lead routing). A same-name sub-account blocks approval unless "Create it anyway" is ticked. Pressing Approve again after a failure never makes the sub-account or a user twice.
- Nothing is created without Mat's click. Powersports is added later as another entry in `onboard/products.ts`.

## v1.22: Practice calls HighLevel's call list misses; Rex stays the customer
- HighLevel's message export leaves some conversations out entirely, so a practice call on Rex's line (2026-11-23, from a tester who said "Jones Ford") was never seen, never scored and never emailed. Each check now also reads the newest conversations: any conversation whose last call in the past day has no match in the export has its calls read directly. The test box finds such calls too.
- Practice scoring: a step Rex did in the Rep's place (when Rex slipped out of the customer role) is not applicable, neither credit nor a miss.
- Rex prompt v1.5 (`docs/rex-practice-line/rex-agent-prompt.md`): a "who is who" section up top, a per-line check during the role-play with the questions a customer never asks, no filling in steps the rep skips, a recovery line when the rep says Rex slipped, frameworks labeled as the rep's lines only, a final reminder at the end, and the scorecard email spelled back letter by letter.

## v1.21: Click-to-call Rex on every call page
- The call page and coaching email box now reads "Get instant coaching on how to improve this call" with a big tap-to-call "Call Rex" button for the practice line, so reps never have to look up Rex's number.
- Calls with a live practice code still show the code under the button. Older calls (no code, or past 7 days) show the button too, and ask the rep to tell Rex what happened. Practice calls show "Want another round? Call Rex again".

## v1.20: Practice a specific call with Rex (practice codes)
- Every newly scored call gets a six-digit practice code, unique across all dealerships and good for 7 days. The coaching email and the call page show a "Practice this call with Rex" box with the practice line and the code; the dashboard shows the code next to the call while it works.
- New `POST /coach/practice/lookup` for Rex's HighLevel custom action (Bearer `COACH_PRACTICE_KEY`). It returns what Rex needs to replay the call: scenario, what happened with the customer's name replaced by `[customer]`, what went well and the tune-ups. Bad, unclear or expired codes answer `found: false` with a message Rex can say. Spelled-out digits are understood.
- Practice calls made with a code are scored as usual, then each tune-up from the real call is judged fixed or not yet. The practice page shows "Tune-ups from the real call: 2 of 3 fixed" and links to the real call; the email says how many were fixed. An unmatched caller is credited as the rep on the real call.
- Rex prompt v1.4 (`docs/rex-practice-line/rex-agent-prompt.md`): "a specific call, or general practice?", code read-back, one retry, then general practice.

## v1.19: Rex demo page form
- New `POST /coach-demo/leads` for the hidden Rex demo pages (aifordealers.com/call-coach-demo and aiforpowersports.com/call-coach-demo). The form sends name, dealership (both required), phone and email (optional).
- The answer carries the Rex practice line from `COACH_PRACTICE_LINES`, so the number is never printed in the page source and can't be dialed without filling in the form. A filled hidden honeypot field or a submit under 2.5 seconds gets a polite answer with no number. Five tries per visitor per minute.
- In the background: the contact is created or updated in Rockstar Designs (source "Rex Call Coach Demo", tags `call coach demo started` plus `call coach demo auto` or `call coach demo powersports`, and a note), and mat@rockstarinfo.com gets a "Rex demo started" email with a link to the contact. The email goes out through Rockstar Designs' Call Coach setup, falling back to the Worker's own HighLevel token.
- `aiforpowersports.com` and `www.aiforpowersports.com` added to `ALLOWED_ORIGINS`.

## v1.18: Call Coach staff roles
- Setup page v1.12: the staff dropdown also offers Service Writer, Sales Manager, Service Manager, GSM, GM and Owner. Like the departments, a role labels the person on the dashboard and does not change how their calls are scored.

## v1.17: Call Coach staff departments and dropdown
- Setup page v1.11: the staff list is one row per person with a department dropdown in place of typed lines.
- Staff can also be listed under Reconditioning or Finance. These label the person on the dashboard; calls are still scored as sales, BDC, service or outbound.

## v1.16: Call Coach staff list and Practice Calls on dealer dashboards
- Setup page v1.10: a staff list per dealership (name, department, optional mobile and email). Calls are attributed to the listed name, so "Matt" and "Matt Piarski" are one person. Calls already scored are regrouped when the dashboard is opened; nothing is rescored.
- Each dealership's dashboard has a "Practice Calls" section, by person, in the 30 day view and the day view. Practice calls no longer mix into the regular call lists or the 7 AM summary.
- A practice call by a matched staff member is copied to their own dealership, and their scorecard email links to that dealership's page. The recording is streamed from the sub-account that owns the practice line, only for that dealership's own practice calls.
- The practice line recognizes a caller by the mobile number on the staff list, then by HighLevel user phone, then by name and dealership.

## v1.15: Call Coach scores practice calls with Rex
- Calls to the Rex practice line (`COACH_PRACTICE_LINES`, now +1 269-575-0069) are scored as practice calls: the caller is the staff member, Rex is the customer. Five scenarios, each with its own framework: inbound sales, inbound BDC, outbound prospecting, service survey, inbound service.
- The caller is matched to a user of any dealership set up for Call Coach (by phone, else by name and dealership said on the call). Their scorecard email copies that dealership's managers. Unmatched callers get it at the email on their contact or the one they gave Rex, with the Rockstar Designs managers copied.
- The practice call's note goes on the caller's contact in Rockstar Designs, and the contact's blank name, email and company are filled in so Rex knows them next time.
- Rex's prompt (v1.2) and the new inbound service framework are in `docs/rex-practice-line/`.

## v1.14.2: Rockstar branding on the Call Coach setup page
- Setup page v1.9: Rockstar logo header, title "Rockstar Call Coach Setup", black, red, white and gray styling, and the logo as the tab icon.
- New "Remember the admin key on this computer" box. The key is kept only in that browser's storage, never in the page or the repository; unticking it forgets the key.

## v1.14.1: Call Coach setup only on its own address
- `/coach/setup` and `/coach/admin` now answer only on `callcoach.rockstarai.app`, where Cloudflare Access (email sign-in) guards them. On the workers.dev address the setup page redirects there and admin calls are refused. Dealer dashboards, coaching pages and recordings still work on both addresses.

## v1.14: Call Coach lives at callcoach.rockstarai.app
- `COACH_BASE_URL` is now `https://callcoach.rockstarai.app`, so new notes, emails, coaching pages and dashboard links use the branded address. Links on the workers.dev address keep working.
- Removed the unused `coach-domain/` Pages project (the custom domain made it unnecessary). Setup guide v1.2 carries the new setup address.

## v1.13.3: Call Coach custom domain
- The Worker now also answers on `callcoach.rockstarai.app` (a custom domain in `wrangler.jsonc`; rockstarai.app is in the same Cloudflare account). The workers.dev address stays on. `COACH_BASE_URL` is unchanged until the new address is confirmed.

## v1.13.2: Call Coach branded address (first half)
- New `ai-audit/coach-domain/`: a Cloudflare Pages project (`rockstar-call-coach`) that passes `/coach/*` to the Worker through a service binding, so Call Coach can live at `callcoach.rockstarcrm.app` while that domain's DNS stays at GoDaddy. Setup steps are in the README. `COACH_BASE_URL` still points at workers.dev until the new address is confirmed working.

## v1.13.1: Call Coach setup messages stay in view
- Setup page v1.8: the green and red status message now sticks to the bottom of the window. Before, pressing My dealers without the admin key put "Enter the admin key first" at the bottom of the page, out of sight, so the button looked dead.

## v1.13: Call Coach scores by what the call was about
- Every call is tagged by topic, "Sales related", "Service related" or "Other", whoever answered it. The pill shows on the dashboard, the coaching page, the email, the note and the 7 AM summary.
- The topic picks the scorecard: the dealership's Sales (or BDC) framework for a sales related call, its Service framework for a service related call, and a new built-in General scorecard for everything else. A salesperson who takes a service call is no longer graded on the sales framework, and a dealership with no frameworks at all is scored on the General scorecard.
- General scorecard: answered professionally, listened and understood, took ownership and resolved it, got the name and number, asked for the visit (only when one applies), said what happens next, customer satisfaction, name use, other questions, tone.
- Every call now records the customer's mood at the end and each follow-up the staff member promised. Follow-ups are listed in the note, the email and the coaching page. The 7 AM summary and the one-day dashboard open with a "Needs attention" block of frustrated customers and promised follow-ups.
- "No appointment set" is no longer shown on General scorecard calls.
- Setup page v1.7: frameworks are optional, and "Department when unsure" is gone because the topic decides.
- The setup guide (PDF v1.1 and its source) is in `ai-audit/docs/`.

## v1.12: Call Coach dashboard by staff member
- The manager dashboard now opens on the last 30 days grouped by staff member: name, average score, calls and appointments set. Clicking a name opens all of their calls, newest first, each with its score and a link to the full summary.
- The one-day view is still there (the 7 AM email links to it) and each view links to the other.

## v1.11: Call Coach dealer list
- Setup page v1.6 has a "My dealers" button: every dealership set up, on or paused, calls scored, its dashboard link (copy or open), Edit and Delete. Backed by a new `CoachDirectory` Durable Object (migration v4) that each dealership registers with on Save, and on its next automatic check for dealerships saved earlier.
- Delete removes a dealership's settings, token and scored calls and stops its scoring. Notes already written in HighLevel stay.
- The coaching page button now reads "Open this call in Rockstar".
- A call with no assigned user and no name match falls back to the user the contact is assigned to.

## v1.10: Call Coach outbound scoring (add-on)
- New per-dealer switch "Also score outbound calls" and an Outbound framework box (setup page v1.5). Off by default, so inbound-only dealers are unchanged.
- Outbound calls get their own scorecard: who they are and why they are calling, keeping the call on its goal, handling questions, the appointment items when a visit applies, tone and next step. A voicemail left is not scored.
- Notes, emails and the coaching page say "outbound call", and the customer phone is the number that was dialed.

## v1.9: Call Coach launch changes
- The coaching email is now a short notice: subject "Call Scoring for [customer] [phone] complete at [date time]", the score, a one-line summary and a button to the coaching page. The full coaching stays on the page and in the contact note.
- The coaching page has an "Open this call in the CRM" button that goes to the call's conversation in HighLevel (recording and transcript). The address comes from the new `COACH_APP_URL` var.
- Calls HighLevel leaves unassigned (phone tree calls) are matched to a user by the name the staff member gives on the call, so the email still reaches them. No match, or two users with that name, sends to the managers only.

## v1.8.9: Call Coach recordings play in Safari
- The recording link now answers byte-range requests, which Safari and iPhones need before they will play audio. A recording HighLevel refuses is reported with its status instead of a blank player.

## v1.8.8: Call Coach setup page clears the old dealer's name
- Changing the sub-account ID on the setup page (v1.4) clears the name, time zone and token boxes, so a second dealership is not saved under the first one's name.

## v1.8.7: Call Coach reads calls by date
- On a busy dealership HighLevel answered the call list starting months back instead of newest first, so recent calls were never seen. The automatic check now asks for the last 24 hours by date, and "Test on one call" searches the last 2, 7, 30, then 90 days.

## v1.8.6: Call Coach test waits its turn, wrong-account tokens refused
- Save now refuses a token created in a different sub-account. HighLevel answers the call list for the token's own sub-account whatever location is asked for, so such a token silently read another account's calls.
- "Test on one call" clicked while the automatic check is running (it starts right after Save) now waits up to 45 seconds for it to finish instead of answering "A run is already in progress".

## v1.8.5: Call Coach transcript address
- The transcript was requested at the wrong HighLevel address (location and message swapped), so every call read as "no transcript". It now uses `/conversations/locations/<location>/messages/<message>/transcription`.

## v1.8.4: Test a call by its conversation ID
- "Test on one call" (setup page v1.3) accepts the conversation ID from the HighLevel URL and scores that conversation's longest answered inbound call. A call's message ID still works.

## v1.8.3: Call Coach transcript fetch
- A transcript that HighLevel refuses to hand over (token scope, API version) is now reported with HighLevel's own error instead of "no transcript". The transcript route is asked under both API versions.

## v1.8.2: Call Coach works with Private Integration tokens
- HighLevel refuses the single-message read to Private Integration tokens (401 "Token source/channel mismatch"). "Test on one call" now pages through the sub-account's call list to find the call. The list is sorted newest first on our side.
- Setup page v1.2 reports how many calls HighLevel returned and their date range when a call is not found.

## v1.8.1: Call Coach test-score fix
- "Test on one call" now fetches the call straight from HighLevel by its message ID instead of looking for it in the recent-calls list, which came back empty on the first live test. The recent-calls check asks under both HighLevel API versions.
- The setup page (`pages/call-coach-setup.html` v1.1) shows how many calls the last automatic check saw, and any error it hit.

## v1.8: Call Coach phase 1 (call scoring and coaching)
- New Call Coach under `/coach` on the same Worker (`worker/src/coach/`). Every 5 minutes it reads each dealership's new
  inbound HighLevel calls, waits until a call is 10 minutes old, pulls the transcript, and has Claude score it against
  that department's call framework (Sales, BDC or Service). Calls under 60 seconds, voicemails, wrong numbers and
  AI-answered calls are skipped.
- Results: a contact note titled "[customer] inbound call [date] [time] [staff]", a coaching email to the staff member
  with managers copied (wins first, then tune-ups with "say this next time" wording from the framework), a full summary
  page with the scorecard and recording, a manager dashboard by day, and a 7 AM dealership-time summary email.
- One `DealerCoach` Durable Object per HighLevel sub-account (migration `v3`) holds its settings, token and scores.
  New var `COACH_BASE_URL`. No new secrets; the setup page and admin routes use `ADMIN_KEY`.
- `pages/call-coach-setup.html` v1.0, served at `/coach/setup`: turn on a dealership, paste or upload (PDF) its
  frameworks, and test-score a single call.
- The Rex practice call is phase 2 and is not in this release.

## v1.7: Demo features and price-close order
- Rex names the main features in plain words when asked (touchscreen, sound system, moonroof, heated and cooled seats, driver assists) and never quotes package codes like "502A".
- No cash, finance, lease, trade or down payment questions until the shopper brings up price or payments.
- On a second price push, Rex asks the commitment question first ("If we got to $X out the door, is there anything else that would keep you from moving forward?"). Only after a yes does he ask about a trade and cash vs. finance, saying it doesn't change the price (`worker/src/demo/prompt.ts`).

## v1.6: The demo page updates itself
- New `GET /demo/embed.js` on the Worker serves `pages/bdc-demo.html` (bundled as text). HighLevel now holds only `pages/bdc-demo-loader.html` (v2.0), so page changes on main go live with the automatic Worker deploy, no paste. Browser cache: 5 minutes.

## v1.5: Demo pricing script + heads-up note
- Rex handles price pushback the way Mat sells: best vehicles at the best price, won't let a few dollars stop a deal, then side-by-side + two times. A second push gets "how close are we?", a few NEPQ-style questions, then the offer goes to the sales manager with a callback number confirmed (`worker/src/demo/prompt.ts`).
- `pages/bdc-demo.html` v1.2: heads-up note above the chat (made-up vehicle details; the AI is customized to your sales process). On phones the note stays in view above the chat.

## v1.4: Rex BDC Demo
- New self-selling demo at `https://bdcdemo.aifordealers.com` (`pages/bdc-demo.html` v1.0). Rex collects the dealership
  name, name, email, mobile (with a contact consent line) and website, reads the homepage and About page, then counts
  down 3, 2, 1 and role-plays as that dealership's AI agent. The dealer plays a shopper; Rex makes up the vehicle details
  and prices (and says so upfront), gives a real number on price questions, qualifies, and works for an appointment.
  After the mock appointment he steps out, asks what they thought, and offers a real demo with Mat (booking link plus
  an inline calendar).
- Same Worker as the audit, new `DemoSession` Durable Object (migration `v2`) under `/demo/sessions`. Same secrets.
  `bdcdemo.aifordealers.com` and `aifordealers.com` added to `ALLOWED_ORIGINS`.
- HighLevel: contact upsert (name, email, phone, company, website), Mat's existing fields AI Summary, Demo
  Conversation, Demo business name, Demo business industry and Demo Thoughts, a contact note with next steps and the
  transcript, and tags `ai demo started`, `ai demo completed`, `ai demo wants call`. A demo left idle for 30 minutes
  after the details are in is sent anyway with the tag `ai demo incomplete`.
- Mat's notification email: `emails/bdc-demo-notification.html`. Share image: `social/social-share-bdc-demo.png`.

## v1.3
- `pages/audit.html` v1.3: on phones the chat is sized to the visible screen, so the reply box is always in view
  without scrolling, whatever the phone's height or the browser's address bar. It re-fits when the screen rotates or
  the address bar shows or hides, and leaves the layout alone while the keyboard is open.

## v1.2
- Version stamps at the top of both pages: `pages/audit.html` v1.2, `pages/audit-complete.html` v1.1.
- Audit Complete page fires conversion events once per finished audit: Meta pixel `Lead` and Google
  `ai_audit_complete`, as soon as Mat adds those tags in the page's Tracking Code settings. A marked placeholder in
  the file says where the pixel goes.

## v1.1
- Two pages on the Rockstar Info site: the audit at `https://aiaudit.rockstarinfo.com` (`pages/audit.html`, was
  `embed.html`) and a new Audit Complete page at `https://aiaudit.rockstarinfo.com/audit-complete`
  (`pages/audit-complete.html`).
- When the audit ends, Rex sends the prospect to the Audit Complete page. It greets them by name and shows the
  Strategy Call calendar, prefilled with their details. If they said no to the call, it promises results within
  24 hours and offers the calendar as a softer option. Conversion tracking belongs on this page.
- The Worker's chat reply now carries `first_name`, and `booking_url` for every finished audit. `wants_call` still
  says whether they asked for the call. `aiaudit.rockstarinfo.com` is added to `ALLOWED_ORIGINS`.
- SEO titles, descriptions, keywords and social sharing images for both pages: `SEO.md` and `social/`.
- Mat's notification email moved to `emails/mat-notification.html` so it is not mixed up with the Audit Complete page.

## v1.0
- Rex from Rockstar runs a self-serve AI Audit inside a HighLevel page (`embed.html`, now `pages/audit.html`). Rex collects name, business,
  website, mobile and email, reads the website, asks 12 audit questions, gives the headline opportunity and RockstarAI
  path, and offers a 20 minute Strategy Call with the booking link.
- Cloudflare Worker `rockstar-ai-audit`, with one Durable Object per audit, on Claude Sonnet 5.5 with server-side
  refusal fallback.
- 27 contact fields in the Rockstar Designs sub account, named "AI Audit - ...". Tags: `ai audit started`,
  `ai audit complete` and `ai audit wants call`. A contact note holds the full report and transcript.
- Mat's notification email template: `emails/audit-complete.html` (now `emails/mat-notification.html`).
