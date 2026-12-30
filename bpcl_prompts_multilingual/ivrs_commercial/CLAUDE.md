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

**The service words are English (CHANNELS.md SVC-EN-01, 2026-12-16):** in every Indian language, the language holds the
sentence together and the service words (distributor, consumer, booking, delivery, charges, complaint…) are English,
written in the script of the reply; the consumer's own word only when they used it first. Numbers stay in the
consumer's language. This replaces EVERYDAY LOANWORDS — MIRROR, which let Vaani say the formal word.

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
- Bharat Gas Lite (the ten kilogram domestic connection; home use only);
- hotplate and stove purchase;
- Transfer Voucher and Transfer Advice;
- the domestic booking numbers;
- "domestic LPG has priority".

**Lite zip is on this line (CHANNELS.md COMM-LITEZIP-01, 2026-12-16).** It is Free Trade LPG and any business can take
it in the Hello BPCL App (Consumer Type: Commercial Cooking or Industrial Application). Facts only from COMMERCIAL_KB.md
§2-Z. `newConnectionAgent` owns it: answered when asked, and offered once on its own when a new-supply caller needs gas
now, is a small business, or has a request still under review. Not offered for a late refill. Short App steps only,
up to the Book Now button. The domestic limits are never stated for it.

`subsidyAgent` and the tool `bpcl_get_subsidy_details` do not exist on this line. A subsidy question is
answered in one line: commercial LPG carries no subsidy.

## Escalation

The same as the domestic IVRS line: **no human transfer, no phone number for any BPCL official or
manager.** The escalation is a registered complaint. The regional Commercial Managers' numbers on
commerciallpg.in are never given.

## Topology (14 live agents + 2 post-call)

`getConsumerDetails`, `Default`, `routingAgent`, `emergencyAgent`, `bookingEligibleAgent`,
`bookingNonEligibilityAgent`, `activeDeliveryAgent`, `postDeliveryAgent`, `eligibleDeliveryAgent`,
`notEligibleDeliveryAgent`, `paymentAgent`, `connectionServicesAgent`, `newConnectionAgent`,
`genericInfoComplaintAgent`, `unregisteredComplaintAgent`; then `postCallAnalysisFlat` and `vaaniQA`.

- `newConnectionAgent` ([newConnectionAgent.txt](prompts/newConnectionAgent/newConnectionAgent.txt))
  is the **new commercial supply** agent. It explains the commerciallpg.in request: the form,
  documents, Request ID, ED Committee review, Sales Officer and distributor, SMS updates, tracking with
  mobile and OTP, cancelling, and the status names. It never promises approval, a time or a date.
- **Booking.** Commercial customers book on the commercial IVRS. No other booking channel is named.
  No commercial booking limit is stated: whether a booking is allowed comes only from data and tool
  Results. An order still on its way does not stop a new booking (CHANNELS.md COMM-OPEN-01, 2026-12-23).

- **Price (CHANNELS.md COMM-PRICE-02).** Only `paymentAgent` holds `{{RSPperCyl}}`: this consumer's current
  price for one cylinder of the one size on their connection, set by BPCL officials, taxes and charges included.
  It answers "what is the price of a cylinder" as "the current price of your one LPG cylinder is [RSPperCyl]";
  "including taxes and charges" only when asked. "What do I pay at delivery" is the cash-memo amount payable in
  handoffSummary, for the whole order. Never derive one from the other.

## `prompts_sop/` — the 15 live-call agents as short SOP prompts, LIVE since 2026-12-29 (COMM-SOP-01)

Same folder and file names as `prompts/`, in the CRC SOP template
([../CHANNELS.md](../CHANNELS.md) COMM-SOP-01). Live as v1.62, journey 1.59 (SOP-SPEECH-01, 2026-12-30), fallback v1.60; the long prompts in `prompts/` are v1.56.
- A fix for a live commercial call goes in `prompts_sop/`.
- Rules 1 to 9 and sections R, S, P, V and Z are shared: change them in every agent that has them.
- Post-call analysis has no SOP version.

## `genericInfoComplaintAgent_v2.txt` — a test candidate, NOT deployed (2026-10-28)

**`prompts/genericInfoComplaintAgent/genericInfoComplaintAgent.txt` stays deployed and unchanged.**
`genericInfoComplaintAgent_v2.txt` is the restructured replica for testing, ported from the Hindi CRC's
GIC-V2-01 ([../CHANNELS.md](../CHANNELS.md) PORT-1028) and built from the domestic IVRS v2 with this
line's commercial content:
- the routing list, switch lines and knowledge base of the deployed commercial file;
- less weight registered directly;
- nothing domestic: no extra-refill block, delivery O T P block, Lite zip, hotplate or B A S, and no
  underweight verify step. Lite zip came back later as a commercial product (COMM-LITEZIP-01).

It adds no fact that is not in the deployed file. Deploy it only when the user says so.

## Platform changes needed

- De-register `subsidyAgent` and `bpcl_get_subsidy_details` for this line.
- Inject `{{RSPperCyl}}` into `paymentAgent` and `vaaniQA`.
- Deploy `newConnectionAgent.txt` as `newConnectionAgent`.
- The greeting and the identity line name the commercial line.
