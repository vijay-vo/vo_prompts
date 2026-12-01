# VoiceOwl demo-booking tools (local service)

Three HTTP routes that the platform's tools call. All date, time and timezone work is done here,
never by the model. Plain Node 20, no packages to install.

| Platform tool | Route | Body the platform sends |
|---|---|---|
| getAvailableSlots | `POST /getAvailableSlots` | injected by the platform: `timezone`; from the model: `preferredDay` (one of: today, tomorrow, day after tomorrow, monday...sunday, `in N days`, or a date `1`-`31`), `preferredTime` (morning/afternoon/evening or `HH:MM` 24-hour) |
| bookAppointment | `POST /bookAppointment` | from the model: `startTime` (copied from the chosen option), `appointmentNotes`; injected by the platform: `email`, `timezone`, `fname`, `lname`, `company` |
| sendGmail (after the PCA) | `POST /sendGmail` | `to` (contact email), `subject` (PCA emailSubject), `body` (PCA emailMessage), optional `html` (sent with `body` as the plain-text version); "none" sends nothing. Every mail carries the header `X-VoiceOwl-Agent: ruchika-ai` (older mails with `tanya` still count as the agent's); the reply has `messageId` and `threadId`. See docs/GMAIL_SETUP.md |
| email replies | `POST /checkReplies`, `POST /pendingReplies`, `POST /replyInThread` | `{}`, `{}`, `{messageId, body}`. New mail is checked against the gate; mails Ruchika AI may answer wait in `/pendingReplies`; her answer goes out in the same thread. See docs/GMAIL_SETUP.md section 8 |
| emailContext (before a call) | `POST /emailContext` | `email`, optional `threadId`; returns the last 5 emails with that address as dated lines, for priorContext. See docs/GMAIL_SETUP.md section 7 |

Every reply carries a `toolResponse` for the model. All times are the prospect's own local time. A booked reply
also has `prospectTime`, `salesTime`, `meetLink` and `eventId`. Full mapping with examples: docs/PLATFORM_SETUP.md.

`returnCode` comes first in every reply of both tools and is only ever `200` or `500`: `200` when the API worked and returned data (any `Success:` or `Failure:` answer, booked or not), `500` when the calendar could not be checked, the booking did not go through, or the request was rejected.

Every request needs the header `x-api-key: <API_KEY from .env>`.

Responses:
- `/getAvailableSlots` → `{"returnCode":200,"toolResponse":"Success: Two times are free. Option 1: today, four in the evening, startTime 2026-11-24T16:00. Option 2: ..."}`
- `/bookAppointment` → always the same eight fields (returnCode first): `{"returnCode":200|500,"booked":true|false,"reason":"booked"|"slot_taken"|"not_offered"|"no_start_time"|"error","toolResponse":"...","prospectTime":"...","salesTime":"...","meetLink":"...","eventId":"..."}`;
  when not booked the last four are "Not Available" (slot_taken and not_offered offer new times)

## Rules built in
- Slots are 15 minutes, every quarter hour (:00, :15, :30, :45), back to back, inside the sales team's hours (IST 10 AM to
  11 PM, Monday to Friday) AND the prospect's own 9 AM to 7 PM, Monday to Friday.
- At least 10 minutes' notice (a call at 3:00 PM can book 3:15 PM), up to 15 days ahead, earliest
  first. The second offer is the first free slot at least 60 minutes after the first, else at
  least 30 minutes after it, else the next free slot. `AVOID_FRIDAY=1` skips the prospect's Fridays when other days exist (off).
- Booking takes the startTime only when it is still one of the free slots; otherwise it offers the two
  free slots nearest to it. The model cannot book a time that was never free.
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
One HTML template to a CSV list (only the email and first name columns are used), sent through the Gmail API about one
mail every 30 seconds. Campaign mails are built by campaign.mjs and **carry no `X-VoiceOwl-Agent` header**, so Ruchika AI
never answers replies to them; replies land in the inbox for a person.

1. In `.env` set `PUBLIC_URL` to this service's https address. Every link in the mail goes through it, so it must stay
   up while people read the mails (an always-on host, or the fixed ngrok domain with the laptop on).
2. If the template has placeholders other than the first name, fill them in the campaign JSON's `values`; an empty one stops the send.
3. `node campaign.mjs preview ../campaign/black_friday_2026.json --list leads.csv`, then open the preview.html it names.
4. `node campaign.mjs test ../campaign/black_friday_2026.json --to you@voiceowl.ai --first Vijay`
5. `node campaign.mjs send ../campaign/black_friday_2026.json --list leads.csv` shows the plan; add `--yes` to send.
   `--max` (400) and `--delay` (30 s) set the pace. Stopping and running it again carries on; nobody gets it twice.
6. `node campaign.mjs stats ../campaign/black_friday_2026.json [--csv report.csv]`: sent, opened, clicked, booked
   (a booking on the calendar by an address that was mailed), unsubscribed. Opens are approximate. A click within
   two minutes of sending is counted as a mail scanner, not a person. Test sends are left out.

Tracking routes (no API key): `GET /t/o/...gif` open, `GET /t/c/...` click then on to the real page,
`GET|POST /u/...` unsubscribe (also the mail app's one-click Unsubscribe). Someone who answers "no thanks":
`node campaign.mjs unsubscribe their@address`. Data is in `campaign_data/` (git-ignored, it holds addresses).
Tests: `node campaign.test.mjs`.
