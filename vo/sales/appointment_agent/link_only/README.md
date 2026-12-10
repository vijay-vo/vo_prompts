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

All messages are in English. Email and WhatsApp carry the same text.

| callResult | Message | Filled by |
|---|---|---|
| `booked` | Calendar-link template, subject A | platform, with `personalline` from the PCA |
| `callbackLater` | Calendar-link template, subject B | platform, with `personalline` from the PCA |
| `notInterested` | Thank-you template (unchanged, ../docs/PLATFORM_SETUP.md) | platform |
| `gatekeeper`, `voicemail`, `disconnected`, no answer, busy | Missed-call template (unchanged, ../docs/PLATFORM_SETUP.md) | platform |
| `doNotCall`, `wrongNumber` | none | |

No message for doNotCall: someone who asked not to be called gets nothing, not even the thank-you (decided 2026-12-10).

### Calendar-link template

Email subject A (`booked`): `Your link to book a call with Ruchika - VoiceOwl`
Email subject B (`callbackLater`): `Thanks for your time - VoiceOwl`

Email body:
```
Hi {{fname}},

This is Ruchika AI from VoiceOwl. Thank you for your time today.

{{personalline}} You can book your 15-minute call with Ruchika here: https://calendar.app.google/QPAsAjq8fW6FPv9o6

Ruchika AI, VoiceOwl
```

WhatsApp template (to submit to Meta, language English):
```
Hi {{1}}, this is Ruchika AI from VoiceOwl. Thank you for your time today.

{{2}} You can book your 15-minute call with Ruchika here: https://calendar.app.google/QPAsAjq8fW6FPv9o6

Ruchika AI, VoiceOwl
```
- `{{1}}` = fname, `{{2}}` = personalline. Sample for approval: `{{1}}` Vijay, `{{2}}` "Ruchika will show you how
  VoiceOwl can answer your customers in their own language at any hour."
- When fname is absent, send `there` as `{{1}}` (a variable can never be empty).
- personalline is always filled with one sentence and has no line breaks, as WhatsApp variables require.
- The link can instead be a static URL button ("Book a call") with the same URL; then drop it from the body.
- Category: Meta will most likely class this as Marketing. Check delivery to US numbers before relying on it.
