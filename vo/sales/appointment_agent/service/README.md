# VoiceOwl demo-booking tools (local service)

Three HTTP routes that the platform's tools call. All date, time and timezone work is done here,
never by the model. Plain Node 20, no packages to install.

**Booking flow, step by step with exact requests, responses and the offer cache: [BOOKING_FLOW.md](BOOKING_FLOW.md).**

| Platform tool | Route | Body the platform sends |
|---|---|---|
| getAvailableSlots | `POST /getAvailableSlots` | injected by the platform: `timezone`, `email`; from the model: `preferredDay` (one of: today, tomorrow, day after tomorrow, monday...sunday, `in N days`, or a date `1`-`31`), `preferredTime` (morning/afternoon/evening or `HH:MM` 24-hour) |
| bookAppointment | `POST /bookAppointment` | from the model: `startTime` (the chosen option's `HH:MM`), `appointmentNotes`; injected by the platform: `email`, `timezone`, `fname`, `lname`, `company` |
| sendGmail (after the PCA) | `POST /sendGmail` | `to` (contact email), `subject` (PCA emailSubject), `body` (PCA emailMessage), optional `html` (sent with `body` as the plain-text version); "none" sends nothing. Every mail carries the header `X-VoiceOwl-Agent: ruchika-ai` (older mails with `tanya` still count as the agent's); the reply has `messageId` and `threadId`. See docs/GMAIL_SETUP.md |
| email replies | `POST /checkReplies`, `POST /pendingReplies`, `POST /replyInThread` | `{}`, `{}`, `{messageId, body}`. New mail is checked against the gate; mails Ruchika AI may answer wait in `/pendingReplies`; her answer goes out in the same thread. See docs/GMAIL_SETUP.md section 8 |
| emailContext (before a call) | `POST /emailContext` | `email`, optional `threadId`; returns the last 5 emails with that address as dated lines, for priorContext. See docs/GMAIL_SETUP.md section 7 |

Every reply carries a `toolResponse` for the model. All times are the prospect's own local time. A booked reply
also has `prospectTime`, `salesTime`, `meetLink` and `eventId`. Full mapping with examples: docs/PLATFORM_SETUP.md.

`returnCode` comes first in every reply of both tools and is only ever `200` or `500`: `200` when the API worked and returned data (any `Success:` or `Failure:` answer, booked or not), `500` when the calendar could not be checked, the booking did not go through, or the request was rejected.

Every request needs the header `x-api-key: <API_KEY from .env>`.

Responses:
- `/getAvailableSlots` → `{"returnCode":200,"toolResponse":"Success: Two times are free. Option 1: today, four in the evening, startTime 16:00. Option 2: ..."}`
- `/bookAppointment` → always the same eight fields (returnCode first): `{"returnCode":200|500,"booked":true|false,"reason":"booked"|"slot_taken"|"not_offered"|"bad_format"|"no_start_time"|"error","toolResponse":"...","prospectTime":"...","salesTime":"...","meetLink":"...","eventId":"..."}`;
  when not booked the last four are "Not Available" (slot_taken and not_offered offer new times)

## Rules built in
- Slots are 15 minutes, every quarter hour (:00, :15, :30, :45), back to back, inside the sales team's hours (IST 10 AM to
  11 PM, Monday to Friday) AND the prospect's own 9 AM to 7 PM, Monday to Friday.
- At least 10 minutes' notice (a call at 3:00 PM can book 3:15 PM), up to 15 days ahead, earliest
  first. The second offer is the first free slot at least 60 minutes after the first, else at
  least 30 minutes after it, else the next free slot, and never at the same time of day (HH:MM) as the first. `AVOID_FRIDAY=1` skips the prospect's Fridays when other days exist (off).
- Every offer is remembered per email for `OFFER_TTL_MINUTES` (60); the newest replaces the older one, and a restart
  forgets them. startTime is accepted only as `HH:MM` (two digits each, 24-hour); any other form is `bad_format`.
  Booking finds the HH:MM among the offered times and books that one when it is still free; otherwise it offers times
  again. The model cannot book a time that was never offered or never free.
- Booking creates the event with a Google Meet link and emails the invite at once
  (`sendUpdates=all`). A retried booking of the same slot and email answers "booked" again
  instead of creating a second event.
- All settings are in `.env` (see `.env.example`).

## Setup (Google Workspace account)
1. Google Cloud console → new project → APIs & Services → enable **Google Calendar API**.
2. OAuth consent screen → User type **Internal** (Workspace only: no app review, no 7-day token
   expiry). Scopes: `.../auth/calendar.freebusy` and `.../auth/calendar.events.owned`.
3. Credentials → Create OAuth client ID → type **Desktop app** → copy the client ID and secret.
4. `cp .env.example .env`, fill in `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, a long random
   `API_KEY` (for example from `openssl rand -hex 24`).
5. `node auth.mjs` → open the link, sign in with the calendar's account, approve → paste the
   printed `GOOGLE_REFRESH_TOKEN` into `.env`. If Google rejects the scope
   `calendar.events.owned`, change it in auth.mjs to `.../auth/calendar.events` and run again.
6. `node server.mjs` → it listens on port 8787.
7. `ngrok http 8787` → copy the https URL. That is the base URL for both platform tools.

## Test
- Emails, replies and the new prompts, step by step with curl: docs/OMNICHANNEL_TESTING.md. `node fill.mjs <prompt> key=value` fills a prompt's placeholders for a quick test in any LLM.
- Without Google: `node test.mjs` (in-memory calendar).
- With Google:
  `curl -s -X POST localhost:8787/getAvailableSlots -H 'x-api-key: KEY' -H 'content-type: application/json' -d '{"timezone":"Asia/Kolkata"}'`
  then book one of the returned startTimes with your own email and check the invite and the Meet link.

## Running locally: limits
- The platform runs in the cloud, so it reaches this laptop only through ngrok.
- The laptop must be on, awake and online, with both `node server.mjs` and `ngrok` running,
  for every call. If it sleeps, Ruchika AI's calendar check fails mid-call.
- A free ngrok URL can change when ngrok restarts. Use the one free static domain in the ngrok
  dashboard, or update both platform tools each time.
- Good for building and test calls. For live calls, move the same code to an always-on host
  (for example Google Cloud Run in the same project): only the URL changes.

## Email campaigns (campaign.mjs)
Fully local, no server. Each lead group has its own folder under `../campaign/` (for example `bharat_leads/`), and each
send has a folder inside it named after its sheet and the send date (for example `bharat_leads/sheet1_2026-12-01/`) with
`campaign.json`, the email (`email.html`, `email.txt`) and the sheet (CSV, git-ignored). `"name"` in `campaign.json` is
the folder name; a new send needs a new name, because nobody gets the same campaign twice. Two sends can share one email
(paths in `campaign.json` may point to `../another_folder/`); the logo sits in the lead group folder. The links in the mail go
straight to their pages, so the mails work with the laptop off. Campaign mails **carry no `X-VoiceOwl-Agent` header**,
so Ruchika AI never answers replies to them.

The sheet needs **First Name** and **Email** (or **Mail id**) columns. Any other column fills the template by its
heading, for example `{{Company First Name}}`; a blank cell stops the send before the first mail. The script fills **Sent Status** (Yes once the mail went out) and
**Booked Status** (Yes for people who booked, blank for the rest). Don't edit the sheet while a send runs.

**Sign-in:** the campaign sends from, and checks the calendar of, the account in `campaign.json` `"from"`
(ruchika@voiceowl.ai), not the voice agent's account. Once: stop `node server.mjs`, run `node auth.mjs campaign`, sign in
as that account, and put the printed `CAMPAIGN_GOOGLE_REFRESH_TOKEN=...` line in `.env`. The send refuses to start if
the signed-in address is not the `"from"` address.

1. `node campaign.mjs preview ../campaign/bharat_leads/<send folder>/campaign.json`, then open the preview.html it names.
2. `node campaign.mjs test ../campaign/bharat_leads/<send folder>/campaign.json --to you@voiceowl.ai --first Vijay` (not counted).
3. `node campaign.mjs send ../campaign/bharat_leads/<send folder>/campaign.json` shows the plan; add `--yes` to send. `--max` (400)
   and `--delay` (45 s: a random gap of 30-60 s) set the pace; every mail prints one line (count, name, address). Stopping and running it again carries on; nobody gets it twice.
4. Any time later: `node campaign.mjs booked ../campaign/bharat_leads/<send folder>/campaign.json` lists who booked (a meeting on the
   sender's calendar, made after their mail, with their address as a guest) and fills Booked Status in the sheet.
   Someone who books with a different address is missed.

Send times are also kept in `campaign_data/` (git-ignored, it holds addresses). Tests: `node campaign.test.mjs`.

**Tracking (optional).** With `"track": {"base": "https://<campaign site>", "openPixel": true}` in `campaign.json`, the
links go through the campaign site (`../campaign/site`, a Cloudflare Worker; setup in its README): opens, clicks, the
video page, how far the video was watched and unsubscribes are counted by an opaque code per person (the sheet's `Code`
column; no address leaves the laptop). `node campaign.mjs stats <config>` reads the counts straight from the D1
database with this laptop's `wrangler login` (there is no stats web address, so only the Cloudflare account owner can
see them) and joins them back to the sheet.
Without `"track"`, nothing changes.
