# Ruchika AI: link-only version (no calendar integration)

This is a temporary version, used while the team builds the calendar integration (getAvailableSlots and
bookAppointment). The calendar version in `../default/` and `../pca/` stays as it is, ready for when that work
is done.

## What changes on the call

- Ruchika AI holds the same conversation: opener, value line, their problem, then THE ASK (fifteen minutes with the real Ruchika).
- On a clear yes she says that, right after the call, she is sending a link on WhatsApp and email where they can
  pick a time that suits them, and asks whether there is anything Ruchika should cover.
- She never offers, checks or confirms a day or time, and never says the demo is booked. If they name a time, she
  says they can pick it on the link if it is free.
- For "busy" or "call me later", she can offer the same link instead of a callback.
- The prospect books on the link (https://calendar.app.google/QPAsAjq8fW6FPv9o6), and Google sends them the invite with the Meet link.

## Files

| File | What it is |
|---|---|
| `default/default.txt` | Voice agent prompt with `{{placeholders}}`. This is the file that ships. |
| `default/default_test.txt` | The same prompt filled with test values (Vijay, Brightloans Financial Services, Lending). Edit default.txt, then refill this copy. |
| `pca/pca.txt` | Post-call analysis: writes the WhatsApp and email messages with the booking link. |

These are used unchanged from the parent folder: `whatsapp/`, `email/`, `text_pca/`, `prior_context/`, `filler/`,
`industry_pitch.json`. Those prompts were already link-only.

## Platform setup, compared with the calendar version

- Agent tools: **callhangup only**. Remove getAvailableSlots and bookAppointment from this agent.
- Variables for the agent: unchanged (`fname`, `company`, `industry`, `industryPitch`, `priorContext`).
- PCA: `bookedTime` and `meetLink` are no longer used.
- PCA `callResult` values: **`booked` and `bookingFailed` are replaced by `linkSent`**. Any dashboard, filter or
  message rule that looks for `booked` needs to look for `linkSent`.
- Messages: the PCA writes whatsappMessage and emailSubject/emailMessage for `linkSent` and `callbackLater`, each
  with the booking link. Everything else gets `none`, as before.
