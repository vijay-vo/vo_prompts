# Demo booking flow: getAvailableSlots and bookAppointment

How a demo call gets booked, from the prospect naming a day and time to the Google Calendar event.
The examples are real outputs of `slots.mjs`, run with an empty calendar on Wednesday 9 Dec 2026, 10:00 AM IST.

Core rule: all date, time and timezone work happens in this service. The voice agent (the model) only passes
what the prospect said, and copies back a time of day (`HH:MM`). It never builds a date.

Code map:
- `server.mjs`: the HTTP routes, the API-key check, and the `returnCode` and logging on every reply.
- `slots.mjs`: the slot logic: `resolveDay`, `parseTime`, `candidates`, `pickTwo`, `makeOffers` (the cache),
  `getAvailableSlots` and `bookAppointment`.
- `labels.mjs`: the spoken and written forms of times, and timezone parts.
- `google.mjs`: the Google Calendar calls: FreeBusy, `events.insert` and `events.get`.

Every request needs the header `x-api-key: <API_KEY from .env>`.

---

## 1. The prospect suggests a time

The prospect says "Thursday afternoon". The agent passes the day and the part of the day exactly as said.

## 2. getAvailableSlots

### Request
`POST /getAvailableSlots`
```json
{ "email": "rahul@acme.com", "timezone": "Asia/Kolkata",
  "preferredDay": "Thursday", "preferredTime": "afternoon" }
```
- `email` and `timezone` (an IANA name) are injected by the platform. `preferredDay` and `preferredTime` come from the model.
- `preferredDay` accepts:
  - today, tomorrow, day after tomorrow, or "in N days";
  - a weekday name;
  - a day of the month, "1" to "31".
- `preferredTime` accepts morning, afternoon or evening, or an exact time as `HH:MM` on a 24-hour clock.
- Both are optional. Without them, the earliest free slots are offered.

### What the backend does
1. **Resolves the day** (`resolveDay`). "Thursday" becomes `2026-12-10` in the prospect's timezone.
   - A weekday that is today means today. If today has no slot left, it falls back to the same weekday next week.
   - A day of the month means the next date with that number.
   - Each of these answers with a `Failure:` and books nothing: a weekend, a day that has passed, a day more than
     `WINDOW_DAYS` (15) away, and a day it can't understand.
2. **Reads busy times.** It calls Google Calendar FreeBusy for the next 15 days.
3. **Builds candidate slots** (`candidates`).
   - Slots are `SLOT_MINUTES` (15) long, on a 15-minute grid (:00, :15, :30, :45).
   - Each needs at least `MIN_NOTICE_MINUTES` (10) of notice.
   - Each must fit inside both:
     - the sales hours: `WORK_START_HOUR`–`WORK_END_HOUR`, 10:00–23:00 `SALES_TZ` (IST), on `WORK_DAYS` (Mon–Fri);
     - the prospect's local hours: `PROSPECT_START_HOUR`–`PROSPECT_END_HOUR`, 09:00–19:00, Mon–Fri.
   - Only slots in the requested part of the day are kept: morning is before 12:00, afternoon 12:00–16:00, evening after 16:00.
   - Slots that overlap a busy event (plus `BUFFER_MINUTES`) are dropped.
4. **Picks the times to offer** (`pickTwo`).
   - The first offer is the earliest free slot.
   - The second is the first free slot at least 60 minutes later, else at least 30 minutes later (`SECOND_SLOT_GAPS_MINUTES`),
     else the next free slot.
   - The two never share the same `HH:MM`. That is what makes the time-only booking unambiguous.
   - For an exact time like `16:00`, it offers that slot alone when it's free, otherwise the two nearest free slots.
   - `AVOID_FRIDAY=1` skips the prospect's Fridays when other days exist. It's off by default.
5. **Saves the offered slots in the offer cache** under the prospect's email (see section 5).

### Response
```json
{ "returnCode": 200,
  "toolResponse": "Success: Two times are free. Option 1: tomorrow, twelve noon, startTime 12:00. Option 2: tomorrow, one in the afternoon, startTime 13:00. Offer both in words, never the startTime, and ask which works better. To book, pass the startTime of the option they choose." }
```
The agent reads the options out in words, and the prospect picks "one in the afternoon".

## 3. bookAppointment

### Request
`POST /bookAppointment`
```json
{ "email": "rahul@acme.com", "timezone": "Asia/Kolkata", "startTime": "13:00",
  "fname": "Rahul", "lname": "", "company": "Acme", "appointmentNotes": "..." }
```
- `startTime` and `appointmentNotes` come from the model.
- `email`, `timezone`, `fname`, `lname` and `company` are injected by the platform.
- `startTime` is only the time of day of the chosen option, as strict `HH:MM` on a 24-hour clock.
  Anything else books nothing: "1 PM", "9:00", "13:00:00", a full date-time, or an empty value.

### What the backend does
1. **Checks the format** (`minuteOfDay`). `startTime` must match `HH:MM` exactly.
2. **Matches the offer.** It reads the cached offer for this email and finds the offered slot whose local time is 13:00.
   That gives the full date-time, `2026-12-10T13:00` in Asia/Kolkata.
3. **Re-checks the slot.** It calls FreeBusy again, in case someone booked the slot since it was offered.
4. **Builds a stable event ID.** The ID is the SHA-256 of the slot and the email.
   If the platform retries a booking that already went through, the service finds its own event and answers "booked" again
   instead of creating a second event.
5. **Creates the event.** It calls Google Calendar `events.insert` with:
   - the prospect as attendee, plus `EXTRA_ATTENDEES`;
   - a Google Meet link;
   - `sendUpdates=all`, so Google emails the invite right away.

### Response: booked
```json
{ "returnCode": 200, "booked": true, "reason": "booked",
  "toolResponse": "Success: The call is booked for tomorrow, one in the afternoon. Tell the prospect the invite is in their email and they can accept it whenever it suits them. Do not push them to accept it now.",
  "prospectTime": "Thursday, 10 December 2026, 1:00 PM (Asia/Kolkata)",
  "salesTime": "Thursday, 10 December 2026, 1:00 PM (Asia/Kolkata)",
  "meetLink": "https://meet.google.com/...", "eventId": "ca46f678..." }
```

### Response: not booked (for example "15:00", which was not offered)
```json
{ "returnCode": 200, "booked": false, "reason": "not_offered",
  "toolResponse": "Failure: That time is not one of the times offered. Option 1: tomorrow, twelve noon, startTime 12:00. Option 2: tomorrow, one in the afternoon, startTime 13:00. Offer both in words, never the startTime, and ask which works better. To book, pass the startTime of the option they choose.",
  "prospectTime": "Not Available", "salesTime": "Not Available", "meetLink": "Not Available", "eventId": "Not Available" }
```

## 4. Reply fields and reasons

Every bookAppointment reply has the same eight fields, with `returnCode` first. When nothing is booked,
the last four are "Not Available".

| reason | When | What comes back |
|---|---|---|
| `booked` | The event was created, or it already existed on a retry | The booking details |
| `slot_taken` | The offered slot is no longer free | The nearest free times, cached again |
| `not_offered` | A valid `HH:MM` that wasn't among the cached offers | The offered times still free, else the earliest free ones, cached again |
| `bad_format` | `startTime` is not strict `HH:MM` | Times to offer again, cached again |
| `no_start_time` | `startTime` is empty | Times to offer again, cached again |
| `error` | Google Calendar failed, or the request was invalid | "Tell the prospect our team will send the details", `returnCode` 500 |

`returnCode` is 200 whenever the API worked, whether the answer is `Success:` or `Failure:`, booked or not.
It is 500 only when the calendar couldn't be checked, the booking didn't go through, or the request was rejected.
Every reply of both tools is also printed in the terminal under its request line, with emails masked.

## 5. The offer cache (`makeOffers` in slots.mjs)

**Why it exists.** The agent books with only a time of day ("13:00"), which carries no date. The cache remembers
which full date-times we offered this prospect, so the service can turn "13:00" back into the exact slot.
This keeps all date work out of the model, and it means only times we offered can be booked.

**What it stores.** A `Map` in the server's memory, with one entry per prospect:
```
email (trimmed, lowercased)  ->  { at: <when saved>, list: [<offered slot start times, epoch ms>] }
```

**When it's written.** On every reply that offers times: getAvailableSlots, and the retry options in a failed
bookAppointment (`slot_taken`, `not_offered`, `bad_format`, `no_start_time`). A newer offer replaces the older one
for that email.

**How a booking reads it.** It takes the cached list for the email and keeps the slot whose local `HH:MM` (in the request's
`timezone`) equals `startTime`. Offered times never share an `HH:MM`, so there is at most one match.

**Expiry.** Each entry lives `OFFER_TTL_MINUTES` (60) minutes. Expired entries are ignored on read, and removed
on the next write.

**Limits, and what happens when they're hit.**
- The cache lives in the process's memory, so a restart of `node server.mjs` empties it.
- It isn't shared between instances. With more than one instance behind a load balancer, a booking can reach an instance
  that never made the offer. Run one instance, or move the cache to a shared store such as Redis, keyed the same way.
- The booking must carry the same email as the getAvailableSlots call. The platform injects both, so they normally match.
- The prospect must decide within 60 minutes of the last offer.

In every one of these cases nothing is booked wrongly. The reply is `not_offered` with fresh options, which are cached
again, so the agent offers them and the prospect picks again.

## 6. Settings (.env)

See `.env.example`. The ones the flow above uses:
- `SALES_TZ`, `WORK_START_HOUR`, `WORK_END_HOUR`, `WORK_DAYS`
- `PROSPECT_START_HOUR`, `PROSPECT_END_HOUR`
- `SLOT_MINUTES`, `GRID_MINUTES`, `BUFFER_MINUTES`, `MIN_NOTICE_MINUTES`, `WINDOW_DAYS`
- `SECOND_SLOT_GAPS_MINUTES`, `AVOID_FRIDAY`, `OFFER_TTL_MINUTES`
- `EXTRA_ATTENDEES`, `API_KEY`

The Google sign-in variables and their setup are in README.md.

## 7. Trying it

- Without Google: `node test.mjs` runs the whole flow against an in-memory calendar.
- With Google: start `node server.mjs`, then:
```
curl -s -X POST localhost:8787/getAvailableSlots -H 'x-api-key: KEY' -H 'content-type: application/json' \
  -d '{"email":"you@example.com","timezone":"Asia/Kolkata","preferredDay":"tomorrow","preferredTime":"afternoon"}'
curl -s -X POST localhost:8787/bookAppointment -H 'x-api-key: KEY' -H 'content-type: application/json' \
  -d '{"email":"you@example.com","timezone":"Asia/Kolkata","startTime":"<an offered HH:MM>","fname":"Test"}'
```
