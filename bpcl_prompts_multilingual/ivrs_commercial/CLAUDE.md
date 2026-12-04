# ivrs_commercial — channel contract

Bharat Petroleum's **commercial LPG support line**. Commercial and industrial customers (hotels,
restaurants, canteens, hospitals, institutions, factories) book cylinders on Bharat Petroleum's
commercial IVRS. Pressing 9 there brings them to Vaani for any query or complaint about their
commercial connection, in whatever language they speak, English included.

**Created 2026-10-23 as a copy of [`bpcl_contact_center`](../bpcl_contact_center/CLAUDE.md) (the domestic
IVRS line), then converted to commercial end to end (CHANNELS.md COMM-01, COMM-02).** Nothing on this
line is domestic. The machinery is the domestic IVRS line's and stays aligned with it:
- the stage machines;
- the tool-calling method and the complaint protocol;
- complaint status;
- no human transfer;
- the fixed-line and TTS rules;
- the handoff contract;
- the head office address.

**Language differs on purpose (CHANNELS.md COMM-LANG-01, 2026-12-01):** this line is fully multilingual and
Vaani replies in English to a consumer who speaks English. The other channels still speak Indian languages only.

**One short language block (CHANNELS.md COMM-LANG-03, 2026-12-03, replaces COMM-LANG-02):** Vaani speaks the consumer's
language. A requested language holds until they ask for another. The ASR gets `{{defaultLanguage}}` as its language hint
on the platform side, so the prompts carry no `{{defaultLanguage}}` and no stray-word or script rules. Do not re-add them.

**Quoted lines are meanings, not words (CHANNELS.md COMM-LANG-04, 2026-12-03):** every line in quotes is written in English
only so Vaani can read it; she says its meaning in her own sentence in the consumer's language and script, in text and in
preToolMessage alike. English goes only to a consumer speaking English. Prompts say "say this meaning", never "say exactly this".

**preToolMessage is the one tool field she speaks (CHANNELS.md TOOL-LANG-01, 2026-12-04):** never write "every tool parameter
stays in English" again: it put preToolMessage among the English parameters and the closing line went out in English. Name
the English fields (handoffSummary and the other records the consumer never hears) and say preToolMessage is her own voice.

**Your own topic is never switched (CHANNELS.md COMM-OWN-01, 2026-12-04):** a specialist's switch lists never carry its own topic.
The call came to her because the question is most likely hers: she answers from her data, asks what the problem is when unsure,
and switches only for a question clearly about another topic. Do not copy the full switch list back into a specialist.

**Language is checked before every reply (CHANNELS.md COMM-LANG-05, 2026-12-04):** a real sentence in another language changes it;
a single yes, no or okay does not.

Read [../CLAUDE.md](../CLAUDE.md) for the shared machinery and [`bpcl_contact_center/CLAUDE.md`](../bpcl_contact_center/CLAUDE.md)
for the IVRS axes (no transfer, tool calling, complaint method). This file holds only what is
specific to the commercial line.

## The knowledge rule

**Every commercial fact in these prompts comes from [docs/COMMERCIAL_KB.md](docs/COMMERCIAL_KB.md), and
that file comes only from official sources** (BPCL, commerciallpg.in, Bharatgas, MoPNG, PIB, BIS, the
Gazette).

- A fact that is not in COMMERCIAL_KB.md is not stated.
- Prompts do not carry "Vaani does not know X" lines for missing facts. The fact is simply absent.
- The gap goes to the user and to [BPCL_QUESTIONS.md](BPCL_QUESTIONS.md).
- When BPCL answers, update COMMERCIAL_KB.md first, then the prompts that need it.

## What is removed for good

Nothing domestic is in these prompts:
- subsidy, DBTL, PAHAL;
- Ujjwala and PMUY;
- the 14.2 kg cylinder;
- the household rule and the domestic refill limits and booking gaps;
- the extra-refill block and the new-connection hold;
- Bharat Gas Lite zip and Bharat Gas Lite;
- hotplate and stove purchase;
- Transfer Voucher and Transfer Advice;
- the domestic booking numbers;
- "domestic LPG has priority".

`subsidyAgent` and the tool `bpcl_get_subsidy_details` do not exist on this line. A subsidy question is
answered in one line: commercial LPG carries no subsidy.

## Escalation

The same as the domestic IVRS line: **no human transfer, no phone number for any BPCL official or
manager.** The escalation is a registered complaint. The regional Commercial Managers' numbers on
commerciallpg.in are never given.

## Topology (11 live agents + 2 post-call)

`Default`, `routingAgent`, `emergencyAgent`, `bookingEligibleAgent`, `bookingNonEligibilityAgent`,
`activeDeliveryAgent`, `postDeliveryAgent`, `paymentAgent`, `connectionServicesAgent`,
`newConnectionAgent`, `genericInfoComplaintAgent`; then `postCallAnalysisFlat` (what happened on the
call) and `vaaniQA` (what Vaani did wrong), both on every Vaani call (COMM-PCA-01).
Routing, the switch gate and the tools per agent are in [docs/ORCHESTRATION.md](docs/ORCHESTRATION.md).

**Every caller is registered (CHANNELS.md COMM-REG-01, 2026-12-04).** Press 9 is offered only to
registered commercial customers calling from their registered number, and the inbound fetch loads
their record. `getConsumerDetails`, `unregisteredComplaintAgent`, `eligibleDeliveryAgent` and
`notEligibleDeliveryAgent` are deleted. Do not re-add number capture, a no-record path, the lookup
tools or the unregistered complaint tool, and do not name them in any prompt, not even to forbid them.
Default stays data-free: it classifies and switches.

- **Booking (COMM-BOOK-01).** Commercial customers book on the commercial IVRS. No other booking
  channel is named. Only a connection that is not active blocks a booking: Bharat Petroleum sets no
  gap, quota or KYC rule for commercial customers, and an open order does not block. "Not eligible",
  "next refill after N days" and KYC wording from the API are ignored and never spoken. Asked whether
  they can book while a refill has not come, the answer is yes; no agent suggests it unasked.
- **Delivery question with no booking (COMM-NOBOOK-01).** It reaches the booking agents, which answer
  it from the record and never switch it (a switch would loop back to them).
- **New place or person is a new connection (COMM-NEWPLACE-01).** Gas at another place, or a
  connection for another person or business, goes to `newConnectionAgent`; more cylinders, pack size,
  LOT or bulk at the same place goes to `connectionServicesAgent`; unsure → one question.
- `newConnectionAgent` ([newConnectionAgent.txt](prompts/newConnectionAgent/newConnectionAgent.txt))
  guides a registered customer to a new commercial connection (COMM-NC-01). It explains the
  commerciallpg.in request: the form, documents, Request ID, ED Committee review, Sales Officer and
  distributor, SMS updates, tracking with mobile and OTP, cancelling, and the status names. It says
  "enter your existing consumer number" and never reads one out. It holds no consumer-number variable
  and no complaint tools. It never promises approval, a time or a date.
- **Price (COMM-PRICE-02).** Only `paymentAgent` holds `{{RSPperCyl}}`: this consumer's current price
  for one cylinder of the one size on their connection, set by BPCL officials, taxes and charges
  included. It answers "what is the price of a cylinder" as "the current price of your one LPG cylinder
  is [RSPperCyl]"; "including taxes and charges" only when asked. "What do I pay at delivery" is the
  cash-memo amount payable in handoffSummary, for the whole order. Never derive one from the other.

## `genericInfoComplaintAgent_v2.txt` — a test candidate, NOT deployed (2026-10-28)

**`prompts/genericInfoComplaintAgent/genericInfoComplaintAgent.txt` stays deployed and unchanged.**
`genericInfoComplaintAgent_v2.txt` is the restructured replica for testing, ported from the Hindi CRC's
GIC-V2-01 ([../CHANNELS.md](../CHANNELS.md) PORT-1028) and built from the domestic IVRS v2 with this
line's commercial content:
- the routing list, switch lines and knowledge base of the deployed commercial file;
- less weight registered directly;
- nothing domestic: no extra-refill block, delivery O T P block, Lite zip, hotplate or B A S, and no
  underweight verify step.

It adds no fact that is not in the deployed file. Deploy it only when the user says so.

## Platform changes needed

- De-register `subsidyAgent` and `bpcl_get_subsidy_details` for this line.
- De-register `getConsumerDetails`, `unregisteredComplaintAgent`, `eligibleDeliveryAgent` and
  `notEligibleDeliveryAgent`. The gate sends a delivery question with no booking on record to
  `bookingEligibleAgent` (active) or `bookingNonEligibilityAgent` (not active).
- Inject `{{RSPperCyl}}` into `paymentAgent` and `vaaniQA`.
- Deploy `newConnectionAgent.txt` as `newConnectionAgent`.
- The greeting and the identity line name the commercial line.
