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
| `email_gen/email_gen_booked.txt` | Email writer for `booked` and `callbackLater` (call → PCA → condition node → email): the fixed calendar-link email, word for word the wa_booked template, with fname and the PCA's personalline filled in. Subject by callResult. Inputs: fname, callResult, personalline. |
| `email_gen/email_gen_thanks.txt` | Email writer for `notInterested` and `doNotCall`: the fixed thank-you email, word for word the wa_not_interested template, with only fname filled in. Input: fname. |
| `email_gen/email_gen_missed.txt` | Email writer for `gatekeeper`, `voicemail`, `disconnected` and busy calls: the fixed "Sorry we missed you" email, word for word the wa_missed_call template, with only fname filled in. Input: fname. |

These are used unchanged from the parent folder: `whatsapp/`, `email/`, `text_pca/`, `prior_context/`, `filler/`,
`industry_pitch.json`.

## Platform setup

- Agent tools: **callhangup only**. Remove getAvailableSlots and bookAppointment.
- Agent variables: `fname`, `company`, `industry`, `industryPitch`, `priorContext`.
- `priorContext` always starts with where the prospect stands: `First call to them.` or `Earlier contact with them.`
  (`../prior_context/` writes it that way). The agent never mentions an earlier conversation on a first call.
- PCA inputs: transcript, `fname`, `company`, `priorContext`. `bookedTime` and `meetLink` are not used.

### Writing priorContext (manual team)

For now the team writes `priorContext` by hand, one line per lead. The agent reads its first sentence to know
where the lead stands, so it is never left out.

1. One line, English, at most about 40 words, third person ("they", "their").
2. Always start with `First call to them.` or `Earlier contact with them.` A line like "Interested in voice AI for
   EMI reminders" on its own makes the agent think we spoke before.
3. Facts only, never instructions to the agent ("They asked about CRM", not "Ask them about CRM").
4. No opinions ("hot lead", "budget is tight", "seems keen").
5. Where the lead came from, when known (website form, event, LinkedIn, referral): the agent uses it when asked how
   we got their number.
6. For earlier contact: with whom (Ruchika AI on a call, or Ruchika or someone from the team), the date as day and
   month, what happened last and what is still open. Never "yesterday" or "last week": the agent does not know
   today's date.
7. No links, prices, other customers' names or promises.

| Scenario | priorContext |
|---|---|
| Cold lead, nothing known | `First call to them.` |
| Filled a website form | `First call to them. They filled in a VoiceOwl website form showing interest in voice AI for EMI reminders and loan pre-qualification.` |
| Event or LinkedIn lead, with role | `First call to them. Lead from LinkedIn; they head customer support, and their team handles collection calls in Hindi and Marathi.` |
| Ruchika AI called, link sent, no booking | `Earlier contact with them. Ruchika AI called them on 8 December; they want EMI reminder calls automated, and we sent the booking link but they have not booked yet.` |
| Asked for a callback | `Earlier contact with them. Ruchika AI called them on 5 December; they were busy and asked to be called back after four PM.` |
| Met the real Ruchika | `Earlier contact with them. Ruchika met them at a fintech event on 2 December, where they talked about automating loan lead calls.` |
| Open question by email | `Earlier contact with them. On 6 December they replied to our email asking whether the agents work with their CRM; we have not answered yet.` |
| Said "not now" before | `Earlier contact with them. Ruchika AI called them on 1 December; they said the timing was off and to try again in the new year.` |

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
| `callbackLater` | Calendar link (fname, personalline) | Thanks for your time - VoiceOwl |
| `notInterested`, `doNotCall` | Thank you (fname) | Thanks for your time - VoiceOwl |
| `gatekeeper`, `voicemail`, `disconnected`, busy | Missed call (fname) | Sorry we missed you - VoiceOwl |
| `wrongNumber` | none, no email node | none |

When fname is absent, send `there` (a WhatsApp variable can never be empty). personalline is one sentence with no
line breaks, as WhatsApp variables require.
