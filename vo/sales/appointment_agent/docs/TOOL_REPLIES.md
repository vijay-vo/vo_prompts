# getAvailableSlots and bookAppointment: expected replies

The exact reply of the two calendar tools for every case. This is the format the platform's tools must return,
word for word, because the agent prompt (default/default.txt) reads the `toolResponse` text.

These are real outputs of the reference service (`service/slots.mjs`, `service/server.mjs`), run against a mock
calendar on Wednesday 9 Dec 2026, 10:00 AM IST, with an empty calendar and the prospect in Asia/Kolkata. The days
and times change with the calendar and the clock; the wording does not.

How the service works, step by step: `service/BOOKING_FLOW.md`.

---

## getAvailableSlots

Returns only `returnCode` and `toolResponse`.

**G1. No day and no time (both sent as "not available")** → returnCode 200
```
Success: Two times are free. Option 1: today, ten fifteen in the morning, startTime 10:15. Option 2: today, eleven fifteen in the morning, startTime 11:15. Offer both in words, never the startTime, and ask which works better. To book, pass the startTime of the option they choose.
```

**G2. Day and part of day ("Thursday", "afternoon")** → 200
```
Success: Two times are free. Option 1: tomorrow, twelve noon, startTime 12:00. Option 2: tomorrow, one in the afternoon, startTime 13:00. Offer both in words, never the startTime, and ask which works better. To book, pass the startTime of the option they choose.
```

**G3. Only one time free** → 200
```
Success: One time is free. The one free time is tomorrow, ten in the morning, startTime 10:00. Offer it in words, never the startTime, and ask if it works. To book, pass this startTime.
```

**G4. Exact time asked for, and it's free ("16:00")** → 200
```
Success: That time is free: tomorrow, four in the evening, startTime 16:00. Say it in words, never the startTime, and ask if they want it. On a yes, book this startTime.
```

**G5. Exact time asked for, but it's taken** → 200 (the two nearest free times; a tie goes to the earlier one)
```
Failure: That time is not available. Option 1: tomorrow, three forty-five in the afternoon, startTime 15:45. Option 2: tomorrow, four fifteen in the evening, startTime 16:15. Offer both in words, never the startTime, and ask which works better. To book, pass the startTime of the option they choose.
```

**G6. Nothing free for that request** → 200
```
Failure: No time is free for that request. Ask which other day suits them.
```

**G7. Weekend ("Saturday")** → 200
```
Failure: Calls are Monday to Friday only. Ask which weekday suits them.
```

**G8. More than 15 days away ("in 20 days")** → 200
```
Failure: That day is more than 15 days away. Ask for a day in the next 15 days.
```

**G9. Day has passed ("yesterday")** → 200
```
Failure: That day has passed. Ask which day suits them.
```

**G10. Day not understood ("next week")** → 200
```
Failure: That day was not understood. Ask which day suits them.
```

**G11. No email sent** → 200, a normal Success with options, but nothing is remembered, so the booking that follows
fails as `not_offered` (B6). The platform must always send the email.

**G12. Calendar can't be reached** → 500
```
Failure: The calendar could not be checked. Tell the prospect our team will send them the details on email and WhatsApp.
```

**G13. Invalid timezone** → 500, no toolResponse
```json
{ "returnCode": 500, "error": "timezone must be an IANA name such as Asia/Kolkata" }
```

**G14. Wrong API key** (reference service only) → 500, no toolResponse
```json
{ "returnCode": 500, "error": "unauthorized" }
```

---

## bookAppointment

Every reply has the same 8 fields, in this order: `returnCode`, `booked`, `reason`, `toolResponse`, `prospectTime`,
`salesTime`, `meetLink`, `eventId`. When nothing is booked, `booked` is false and the last four are "Not Available".

**B1. Offered time booked** → 200, `booked`
```json
{ "returnCode": 200, "booked": true, "reason": "booked",
  "toolResponse": "Success: The call is booked for tomorrow, one in the afternoon. Tell the prospect the invite is in their email and they can accept it whenever it suits them. Do not push them to accept it now.",
  "prospectTime": "Thursday, 10 December 2026, 1:00 PM (Asia/Kolkata)",
  "salesTime": "Thursday, 10 December 2026, 1:00 PM (Asia/Kolkata)",
  "meetLink": "https://meet.google.com/abc-defg-hij",
  "eventId": "ca46f678a9fae09a0e6ce5016330383d0f51643d" }
```

**B2. Same booking sent again (retry)** → 200, `booked`. Same reply as B1 with the same eventId, and no second event.

**B3. Slot taken since it was offered, other times free** → 200, `slot_taken`
```
Failure: That time was just taken. Option 1: tomorrow, eleven forty-five in the morning, startTime 11:45. Option 2: tomorrow, twelve fifteen in the afternoon, startTime 12:15. Offer both in words, never the startTime, and ask which works better. To book, pass the startTime of the option they choose.
```

**B4. Slot taken, nothing else free** → 200, `slot_taken`
```
Failure: That time was just taken. No other time is free nearby. Ask which other day suits them.
```

**B5. Valid HH:MM that wasn't offered ("15:00")** → 200, `not_offered` (the offered times that are still free)
```
Failure: That time is not one of the times offered. Option 1: tomorrow, twelve noon, startTime 12:00. Option 2: tomorrow, one in the afternoon, startTime 13:00. Offer both in words, never the startTime, and ask which works better. To book, pass the startTime of the option they choose.
```

**B6. Nothing remembered for this email (no email on the slots call, a restart, or more than 60 minutes)** → 200,
`not_offered` (the earliest free times)
```
Failure: That time is not one of the times offered. Option 1: today, ten fifteen in the morning, startTime 10:15. Option 2: today, ten thirty in the morning, startTime 10:30. Offer both in words, never the startTime, and ask which works better. To book, pass the startTime of the option they choose.
```

**B7. Not offered, and nothing free** → 200, `not_offered`
```
Failure: That time is not one of the times offered. Ask which other day suits them.
```

**B8. Not in HH:MM form ("1 PM", "9:00", "13:00:00", a full date-time)** → 200, `bad_format`
```
Failure: startTime was not HH:MM (two-digit hour on a twenty-four-hour clock, a colon, two-digit minutes), so nothing was booked. Option 1: tomorrow, twelve noon, startTime 12:00. Option 2: tomorrow, one in the afternoon, startTime 13:00. Offer both in words, never the startTime, and ask which works better. To book, pass the startTime of the option they choose.
```

**B9. startTime empty or "not available"** → 200, `no_start_time`
```
Failure: No startTime was passed, so nothing was booked. Option 1: tomorrow, twelve noon, startTime 12:00. Option 2: tomorrow, one in the afternoon, startTime 13:00. Offer both in words, never the startTime, and ask which works better. To book, pass the startTime of the option they choose.
```

**B10. Google rejects the event, the calendar can't be reached, or the email is invalid** → 500, `error`
```
Failure: The booking did not go through. Tell the prospect our team will send them the details on email and WhatsApp. Do not try to book again.
```

**B11. Invalid timezone** → 500, no toolResponse and none of the other fields
```json
{ "returnCode": 500, "error": "timezone must be an IANA name such as Asia/Kolkata" }
```

---

## Rules for both tools

- `returnCode` is 200 for any Success or Failure the model should read, and 500 only for the errors above.
- Every set of times offered (getAvailableSlots, and the options in `slot_taken`, `not_offered`, `bad_format` and
  `no_start_time`) is remembered under the prospect's email (trimmed, lowercased) for 60 minutes. A newer set
  replaces the older one.
- "not available", "null", "undefined", "n/a" and empty count as no value for `preferredDay`, `preferredTime` and
  `startTime`, in any letter case.
- `email`, `timezone` (an IANA name), `fname`, `lname` and `company` are filled by the platform from the lead.
  Only `preferredDay`, `preferredTime`, `startTime` and `appointmentNotes` come from the model.

## Platform differences (voice-tools, 2026-12-10)

- G14 does not apply: voice-tools runs the tools through /tools/run-tool, which authenticates before the tool runs.
- The old `google_calendar_*` tools keep their own v2 replies, with the full local date-time. Only the new
  getAvailableSlots and bookAppointment follow this file.
- When `CALENDAR_QUEUE_NAME` is set, bookings go through the queue (kept because of Google Calendar rate limits).
  Decided 2026-12-10: the queued booked reply uses B1's wording word for word ("the invite is in their email"),
  even though the invite may arrive a few seconds later, and fills `prospectTime` and `salesTime` like B1.
