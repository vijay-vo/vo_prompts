# After-call messages

Used by the calendar version of the agent (`../default/`, `../pca/`). Moved here from `link_only/`, which was retired
on 2026-12-24.

| File | What it is |
|---|---|
| `email_gen_booked.txt` | Calendar-link email. Inputs: fname, callResult, personalline. |
| `email_gen_notInterested.txt` | Thank-you email. Input: fname. |
| `email_gen_missed.txt` | "Sorry we missed you" email. Input: fname. |
| `offer` | Cold offer email from Vivek, Founder. Separate from the calls. |
| `refemailgen.txt` | The older cold email prompt these were modelled on. Reference only. |

## Which message goes out

WhatsApp uses three Meta-approved templates (approved 2026-12-10, screens in `../whatsapp/templates/`), each with a
"Book your slot" button to https://calendar.app.google/QPAsAjq8fW6FPv9o6. The email is the same text in plain text.

| callResult | WhatsApp template | Email |
|---|---|---|
| `callbackLater`, `bookingFailed` | Calendar link (fname, personalline) | `email_gen_booked.txt` |
| `notInterested`, `doNotCall` | Thank you (fname) | `email_gen_notInterested.txt` |
| `gatekeeper`, `voicemail`, `disconnected`, busy | Missed call (fname) | `email_gen_missed.txt` |
| `wrongNumber` | none | none |
| `booked` | Open: the calendar-link message asks them to book again, and no "your call is booked" template exists yet | Open |

When fname is absent, send `there` (a WhatsApp variable can never be empty). personalline is one sentence with no line
breaks.
