# Ruchika AI: link-only version (no calendar integration)

This is a temporary version, used while the team builds the calendar integration (getAvailableSlots and
bookAppointment). The calendar version in `../default/` and `../pca/` stays as it is, ready for when that work
is done.

## The call

- Ruchika AI talks about voice AI and how it helps their business, asks about their problem, and asks whether they
  would like fifteen minutes with the real Ruchika.
- On a yes, she says a calendar link is coming on WhatsApp and email right after the call, where they book a time.
- For "busy", "call me later" or "send me an email", she offers the same link.
- The prospect books on https://calendar.app.google/QPAsAjq8fW6FPv9o6, and Google sends them the invite with the Meet link.

## Files

| File | What it is |
|---|---|
| `default/default.txt` | Voice agent prompt with `{{placeholders}}`. This is the file that ships. |
| `default/default_test.txt` | The same prompt filled with test values (Vijay, Brightloans Financial Services, Lending). Edit default.txt, then refill this copy. |
| `pca/pca.txt` | Post-call analysis. |
| `email_gen/email_gen.txt` | Email writer for every call that goes through the PCA (call → PCA → condition node → email). Copies one of three fixed emails by callResult (A booked, B notInterested and anything unexpected, C callbackLater: "we'll call you back soon" plus the link), filling only fname and, in A and C, the PCA's personalline, so the email matches the WhatsApp text. Saves `emailSubject` and `emailMessage` (`none` for doNotCall and wrongNumber). gatekeeper, voicemail and disconnected go to email_gen_missed.txt instead. Inputs: fname, callResult, personalline. |
| `email_gen/email_gen_missed.txt` | Email writer for busy calls, which skip the PCA: always the fixed "Sorry we missed you" email, word for word the WhatsApp missed-call template, with only fname filled in. Saves the same two fields. |

These are used unchanged from the parent folder: `whatsapp/`, `email/`, `text_pca/`, `prior_context/`, `filler/`,
`industry_pitch.json`.

## Platform setup

- Agent tools: **callhangup only**. Remove getAvailableSlots and bookAppointment.
- Agent variables: `fname`, `company`, `industry`, `industryPitch`, `priorContext`.
- PCA inputs: transcript, `fname`, `company`, `priorContext`. `bookedTime` and `meetLink` are not used.

### PCA output

| Field | Values |
|---|---|
| callResult | `booked` (said yes to the call with Ruchika; the link is sent, the booking itself happens on the link), `callbackLater`, `notInterested`, `doNotCall`, `gatekeeper`, `wrongNumber`, `voicemail`, `disconnected`. `bookingFailed` is not used. |
| painPoint, painDetail, mainObjection, colleagueToInvite, callbackTime, interestLevel, noAICalls, doNotCall, summary | as before |
| personalline | One English sentence for the messages, always filled for `booked` and `callbackLater`; `none` otherwise. Replaces whatsappMessage, emailSubject and emailMessage. |

### Which message goes out

WhatsApp uses the three Meta-approved templates (approved 2026-12-10), each with a "Book your slot" URL button to
https://calendar.app.google/QPAsAjq8fW6FPv9o6. The email is the same text in plain text (no HTML), with the button
written as one line: `Book your slot: <link>`. The email texts live in `email_gen/`.

| callResult | WhatsApp template | Email subject |
|---|---|---|
| `booked` | Calendar link (fname, personalline) | Your link to book a call with Ruchika - VoiceOwl |
| `callbackLater` | No approved template yet; the email says "we'll call you back soon" | We'll call you back - VoiceOwl |
| `notInterested` | Thank you (fname) | Thanks for your time - VoiceOwl |
| `gatekeeper`, `voicemail`, `disconnected`, busy | Missed call (fname) | Sorry we missed you - VoiceOwl |
| `doNotCall`, `wrongNumber` | none | none |

When fname is absent, send `there` (a WhatsApp variable can never be empty). personalline is one sentence with no
line breaks, as WhatsApp variables require.
