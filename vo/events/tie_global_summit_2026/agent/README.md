# Ruchika AI Avatar: TiE Global Summit 2026 booth agent (v1)

Visitors at the VoiceOwl booth (TiE Global Summit 2026, Indore, 14 and 15 Dec) talk to Ruchika AI Avatar on the phone. She learns what their business does, shows how a VoiceOwl agent would help, answers questions, and makes sure we have their first name, company and industry. After the call, the PCA runs and the platform sends one WhatsApp message to the number they were on, with the calendar link to book a 15-minute demo with Ruchika.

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

- Agent tools: **none**. The agent cannot end the call: she says her closing words as her last turn, and the visitor hangs up.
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
- Questions about prices, the summit agenda, Indore, and "are you Ruchika?".
- Asking which clients VoiceOwl has → industries only, no names.
- The close is heard once (no double goodbye).
