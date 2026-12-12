# Ruchika AI Avatar: TiE Global Summit 2026 booth agent (v1)

Visitors at the VoiceOwl booth (TiE Global Summit 2026, Indore, 14 and 15 Dec) talk to Ruchika AI Avatar on the phone. She has a short conversation: the visitor leads, she answers and brings in the one VoiceOwl fact that fits, asks as few questions as she can (name, what they do, what brings a non-business visitor to the booth, anything else), and never pushes the demo. Near the end, only visitors with a business (or anyone who asks for a demo or follow-up) hear that the details are coming on WhatsApp; she does not ask. After the call, the PCA runs and, when whatsappMessage is yes, the platform sends one WhatsApp message to the number they were on, with the calendar link to book a 15-minute demo with Ruchika.

Plan and background: [../PLAN.md](../PLAN.md).

## Decided for v1 (2026-12-11)

- Persona: **Ruchika AI Avatar**, in Ruchika's voice. This applies to this agent only; the sales agent stays Ruchika AI.
- **Inbound only**: the visitor calls our number (QR code at the booth). The prompt and PCA are written for inbound calls only.
- The agent **never asks for a phone number**. The WhatsApp message goes to the caller's number.
- **No live role-play demo** (idea #1) in v1: added later after discussion.
- The agent **never offers or asks about a follow-up call**. The WhatsApp link and the booth are the only next steps.
- PCA has **no lead score** and **no follow-up consent** field.
- Clients are never named: the agent talks about industries only.

## Files

| File | What it is |
|---|---|
| `default/default.txt` | Voice agent prompt, no variables. This is the file that ships, on the inbound agent. |
| `pca/pca.txt` | Post-call analysis: lead details, whatsappMessage, personalline. |
| `whatsapp_template.txt` | The final WhatsApp template for Meta (Utility, named variables fname and personalline, "Book a demo" button). |

## Platform setup

- Agent tools: **callhangup**, set up as in the sales appointment agent. On the closing turn her text is empty and preToolMessage holds only the closing line, at most six words (e.g. "Thanks Heisenberg, have a great summit"), so nothing is heard twice. Re-added 2026-12-12: in testing, visitors did not hang up and the goodbye repeated.
- Agent variables: **none**. The agent asks the visitor's name at the start, and the PCA returns it as `fname`.
- Greeting (English; the agent follows the visitor's language from the first reply): "Hi, I'm Ruchika AI Avatar. Welcome to the VoiceOwl booth! What should I call you?" (decided 2026-12-11; no recorded-line notice in the greeting, it is on the standee instead)
- PCA input: the transcript only.
- After the PCA: when `whatsappMessage` is `yes`, send the approved template to the call's phone number with `fname` (or "there" when it is `none`) and `personalline`.
- Save every PCA result, with the phone number and call time, to the shared lead sheet. The live screen (plan idea #8) can use `industry` and `defaultLanguage`; the summary also names the visitor's sector.

## PCA output

`callResult`, `whatsappMessage`, `fname`, `company`, `industry`, `role`, `defaultLanguage` (for the languages board, idea #6), `category`, `painPoint`, `painDetail`, `doNotCall`, `summary`, `personalline`. The phone number is not in the PCA: the platform already has it.

## Test before the summit

- Hindi, Hinglish and English callers, and a language switch mid-call.
- A visitor who gives name, company and industry in one breath (the agent must not ask again).
- A student, an investor, a "just curious" visitor.
- "Don't send me anything" → no WhatsApp (whatsappMessage no).
- A student, investor or curious visitor hears no WhatsApp line and gets no message, unless they ask for a demo or to stay in touch.
- Questions about prices, the summit agenda, Indore, and "are you Ruchika?".
- Asking which clients VoiceOwl has → industries only, no names.
- The close is heard once (no double goodbye), the preToolMessage is six words or fewer, and the call actually hangs up.
- Turns stay at two short sentences; no stacked questions; second question is "what do you do" for everyone (industry follow-up only when unclear; "what brings you to the VoiceOwl booth" only as the fallback for a non-business visitor who gives nothing to follow), never the company name on its own; the demo comes up only once, at the end.
- "Everyone does voice AI, how are you different?" and a visitor who builds voice bots themselves.
- She never says the WhatsApp message has already been sent.
