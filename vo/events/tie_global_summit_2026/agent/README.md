# Ruchika AI Avatar: TiE Global Summit 2026 booth agent (v1)

Visitors at the VoiceOwl booth (TiE Global Summit 2026, Indore, 14 and 15 Dec) talk to Ruchika AI Avatar on the phone. She learns what their business does, shows how a VoiceOwl agent would help, answers questions, and makes sure we have their first name, company and industry. After the call, the PCA runs and the platform sends one WhatsApp message to the number they were on, with the calendar link to book a 15-minute demo with Ruchika.

Plan and background: [../PLAN.md](../PLAN.md).

## Decided for v1 (2026-12-11)

- Persona: **Ruchika AI Avatar**, in Ruchika's voice. This applies to this agent only; the sales agent stays Ruchika AI.
- The agent **never asks for a phone number**. The WhatsApp message goes to the number the visitor is on (inbound caller number or outbound dialled number).
- Two platform agents with the same prompt: **inbound** (visitor calls our number) and **outbound** (visitor asks for a call at the booth).
- **No live role-play demo** (idea #1) in v1: added later after discussion.
- The agent **never offers or asks about a follow-up call**. The WhatsApp link and the booth are the only next steps.
- PCA has **no lead score** and **no follow-up consent** field.
- Clients are never named: the agent talks about industries only.

## Files

| File | What it is |
|---|---|
| `default/default.txt` | Voice agent prompt with `{{placeholders}}`. This is the file that ships. |
| `default/default_test.txt` | The same prompt filled with test values (outbound, Vijay). Edit default.txt, then refill this copy. |
| `pca/pca.txt` | Post-call analysis: lead details, sendWhatsapp, personalline. |
| `whatsapp_template.txt` | The final WhatsApp template for Meta (Utility, named variables fname and personalline, "Book a demo" button). |

## Platform setup

- Agent tools: **callhangup only**.
- Agent variables:
  - `callType`: `inbound` on the inbound agent, `outbound` on the outbound agent.
  - `fname`: empty on inbound; the name typed on the booth tablet on outbound.
- Suggested greetings (English; the agent follows the visitor's language from the first reply):
  - Inbound: "Hi, this is Ruchika AI Avatar from VoiceOwl, on a recorded line. Welcome to VoiceOwl at the TiE Global Summit! What should I call you?"
  - Outbound: "Hi {{fname}}, this is Ruchika AI Avatar from VoiceOwl, on a recorded line, calling as you asked at our booth at the TiE Global Summit. What does your business do?"
- PCA inputs: transcript, `callType`, `fname`.
- After the PCA: when `sendWhatsapp` is `yes`, send the approved template to the call's phone number with `fname` (or "there" when it is `none`) and `personalline`.
- Save every PCA result, with the phone number and call time, to the shared lead sheet. The live screen (plan idea #8) can count `sector` and calls.

## PCA output

`callResult`, `sendWhatsapp`, `fname`, `company`, `industry`, `sector`, `role`, `visitorType`, `painPoint`, `painDetail`, `doNotContact`, `summary`, `personalline`. The phone number is not in the PCA: the platform already has it.

## Test before the summit

- Hindi, Hinglish and English callers, and a language switch mid-call.
- A visitor who gives name, company and industry in one breath (the agent must not ask again).
- A student, an investor, a "just curious" visitor.
- "Don't send me anything" → no WhatsApp (sendWhatsapp no).
- Questions about prices, the summit agenda, Indore, and "are you Ruchika?".
- Asking which clients VoiceOwl has → industries only, no names.
- The close is heard once (no double goodbye).
