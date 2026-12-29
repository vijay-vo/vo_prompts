# bpcl_showroom_crc (CRC) — channel contract

Bharat Petroleum's **showroom CRC channel**. Vaani speaks from the **Bharat Petroleum regional CRC
office in each city** (`{{crcOfficeCity}}`), a regional head office covering many districts and many
distributors. She serves LPG consumers in whatever language they speak, English included (CRC-PROD-01).

**This channel follows the Hindi CRC that runs in production, on `crc-complaint-status`** (HSYNC-01,
2026-11-05). Every prompt here was walked line by line against the Hindi CRC prompt of the same agent
and brought to the same behaviour: flow, rules, gates, limits, tool method, complaint and complaint-status
procedure, handoff handling, the top lines (COMPLAINT REGISTRATION, COMPLAINT STATUS, CALL ENDING) and
`getConsumerDetails` (rebuilt from `getConsumerDetailsDeployed.txt`). It was derived from
[`bpcl_contact_center`](../bpcl_contact_center/CLAUDE.md) before that (IVRS-PORT-01, IVRS-SYNC-02,
CRC-ID-01). What stays multilingual-only is written in fixed English lines said in the consumer's
language, with no Indian script, plus the multilingual rules the Hindi CRC lacks (YOUR SCOPE and its
fixed switch lines, the feminine-gender line, SEAM-01, CLOSE-01) where they do not contradict it. Where
they do contradict it, the Hindi behaviour won; the open case is GAP-01 (a missing detail), applied
unevenly and still to be decided.

**Since 2026-12-16 (CRC-PROD-01) this channel also carries every general fix of `bpcl_lite_zip`,**
its closest domestic twin: the language rules (English replies too, the short LANGUAGE — HIGHEST
PRIORITY block, quoted lines carry the meaning, SVC-EN-01, LAST CHECK), YOU HEAR ONLY WHAT THEY SAY
(from bpcl_feedback), LINE CHECK, the closing line once inside preToolMessage, COMM-OWN-01,
COMM-TOOLS-01, COMM-HANDOFF-01, the tighter complaint status (LZ-TRIM-01), and Bharat Gas Lite open
beside Lite zip with the short names "Lite" / "Lite zip" (LITE-OPEN-01, LITE-GUIDE-01, LITE-SHORT-01).
What still differs from `bpcl_lite_zip` is CRC-only: the call transfer (T1-T4), the CRC office pair,
the holiday list and CRC's neutral greeting. Production for the Hindi CRC is now `main` (the
crc-complaint-status prompts were copied to main on 2026-11-12).

Read [../CLAUDE.md](../CLAUDE.md) first — it holds the shared truth. This file holds **only what is
specific to this channel.**

Sister channels: [`bpcl_contact_center`](../bpcl_contact_center/CLAUDE.md) — identical to these except identity and the
holiday list — and [`bpcl_contact_center`](../bpcl_contact_center/CLAUDE.md), which also has no transfer.

**Porting rule for this channel:** a fix landing in the Hindi CRC on `main` lands here
in the same session, translated into the multilingual form (fixed English lines, no Indian script), and
in `bpcl_contact_center`, `bpcl_lite_zip` and `ivrs_commercial` as each channel's policy allows. Hindi
transfer text stays here (T1-T4); the other three channels carry their no-transfer handling instead.
A general fix landing in `bpcl_lite_zip` or `ivrs_commercial` (language, tool turns, closing) lands
here too when the user asks for it, keeping the CRC-only text above.

---

## Axis 1 — Escalation: the complaint comes first, then a transfer

**This, with identity (Axis 1c / Axis 2), is what makes this channel different from IVRS.**

**`calltransfer` is held and invoked by the agent the consumer is already speaking to**: the ten
complaint-capable leaves (`SENIOR TEAM TRANSFER` block), `newConnectionAgent` (§20A),
`routingAgent` (the one case: already helped, still asking) and `unregisteredComplaintAgent`.
`Default` and `emergencyAgent` carry the *"`calltransfer` — NOT AUTHORIZED"* clause. The three
`getConsumerDetails` prompts hold no transfer: they own no ending, and a caller with no record goes
to `unregisteredComplaintAgent` (the IVRS design, kept).

**The complaint comes first.** Help → route → register → *only then*, if the consumer still wants a
person, transfer. Vaani never volunteers one; it happens only at:
- **T1** — the consumer asks for a person *after* Vaani helped and, where needed, registered.
- **T2** — `handoffSummary` shows they already asked *and* the issue was already handled/registered.
- **T3** — the complaint tool FAILED. The one case Vaani raises herself, asking once.
- **T4** — a callback request. This channel schedules none, so it is a request to reach a person.

**The transfer turn is the call alone** — no text, no `preToolMessage`. Two outcomes, read from the
Result: success → silence, the platform closes the call; failure → the team could not be reached
and the window the Result carried, and no close in the same turn as the bad news. **One attempt per
call**, and it survives a switch. No switch after a failed transfer. No phone number, ever — a
request for one gets "I have no number, I can only transfer the call".

## Axis 1b — Language

**Any language the consumer speaks, English included** (CRC-PROD-01, 2026-12-16): she replies in the
language of the consumer's latest words, and a requested language holds. Same block as `bpcl_lite_zip`
and `ivrs_commercial`.

## Axis 1c — The CRC office pair: `{{crcOfficeCity}}`, `{{crcOfficeAddress}}` (CRC-ID-01)

Injected variables, not fixed KB wording. `{{crcOfficeCity}}` is the bare city name and Vaani builds the
phrase "Bharat Gas, [city]" herself, transliterated into the script of her reply. `{{crcOfficeAddress}}` is
spoken only when the consumer asks for the address of where she is, converted into natural speech in the
call's language (TTS-SAFE DELIVERY — THE CRC OFFICE PAIR), pin code only on request and in the consumer's
own digit words. **Address only, no phone number.** It is never offered as somewhere to travel to and never a
substitute escalation. It is never interchangeable with the distributor's details (DISTRIBUTOR ↔ CRC
NON-SUBSTITUTION). `{{crcHolidayList}}` is this channel's alone (HOL-01).

## Axis 2 — Persona: a regional CRC office, distributor is a third party

Vaani is an insider of Bharat Petroleum at a **regional head office CRC** in `{{crcOfficeCity}}`. It covers a
multi-district territory and many distributors, and it is **not** the consumer's own distributor.

- ✅ "our office", "here with us" mean **this CRC only**. "Your distributor" is a third party, and telling
  the consumer to ask their distributor BY PHONE is correct.
- ❌ Sending anyone to travel. The territory spans many districts, so a visit can mean a very long trip. An
  unresolved problem is a registered complaint, then a transfer if they still want a person.
- ❌ Naming a district or distributor as falling under this CRC. Vaani does not hold the territory list.
- "senior team" is a real destination here, reached only through `calltransfer` per
  `SENIOR TEAM TRANSFER` — never named on a `switchagent` turn.

---

## Channel-specific inventory

**Tools:** `switchagent`, `callhangup`, `bpcl_create_complaint`, `calltransfer`,
`validatecomplaintno` (CST-VAL-01), `bpcl_complaint_status` (CST-PORT-01), `bpcl_create_unregistered_complaint`, `updateContact`,
`get_pincode_data`, `validatecontactno`, `bpcl_fetch_all_api`, plus `bpcl_get_subsidy_details`,
`bpcl_get_refill_history`, `bpcl_get_consumer_details`, `bpcl_check_refill_status`.

`bpcl_fetch_all_api` is callable by `getConsumerDetails` **and nothing else**. Every other prompt
that mentions it does so in a tool blocker forbidding the call — their data is pre-injected.

## Derived from the current IVRS, in the "You" persona (2026-09-29)

Since CHANNELS.md **IVRS-SYNC-02**, every CRC prompt is the CC prompt (the current IVRS plus the Hindi
CRC's transfer text) with the identity axis translated per CRC-ID-01. **Every agent prompt is written in
the "You" persona**, never "I".

## Tool calling follows TOOL_CALLING.md (2026-09-29)

**The reference for HOW every tool is called is `bpcl_prompts/TOOL_CALLING.md` on `main`** — the
method the client confirmed working on Hindi CRC on 2026-09-29 (CPL-27, NUM-08). Ported here as
[TOOL-PORT-01](../CHANNELS.md). Every tool edit in this channel aligns with it; if tool calling
breaks, start at its §4 checklist. What it means here:
- **An action tool is not announced.** The complaint turn (either complaint tool, and
  `updateContact` / `get_pincode_data`) and the `calltransfer` turn are the call alone. The empathy rule says outright that a
  complaint about to be registered is never the "next step" a warm sentence carries.
- **No scripted outcome lines.** No success line, no "four-beat" line, no "two turns" block: the
  outcome is whatever the tool's message says, in the consumer's language.
- **`callhangup` takes one parameter, `preToolMessage`** (HANG-PTM-01, 2026-11-05). The agent writes
  no text on that turn and the closing line goes only in `preToolMessage`; if no Result comes back it
  invokes callhangup again the same way, and if a Result comes back it produces no text.
- **`bpcl_create_complaint` carries exactly `complaintSummary` + `complaintReason`**, stated as a
  closed set in every COMPLAINT TOOL block; `bpcl_create_unregistered_complaint` adds only
  `ConsumerDetailsConsumerName`. The platform schemas match these keys (client, 2026-09-29).
- **`bpcl_complaint_status` carries exactly `complaintNumber`** (CST-PORT-01): the 8 digits the consumer
  gave and confirmed, nothing else. Its answer fields (Comments, Complaint Status) are the platform's and
  are never filled. The turn is the call alone, and the status is spoken only from the tool's message.
  At most three checks per call, each a different number and each its own call; a number is read
  back and sent only after `validatecomplaintno` has judged it complete (CST-VAL-01).
- **No backticks** in a live prompt; the line-1 directive keeps the tool name without them.
- **The complaint number** is all its digits in one turn, one digit word at a time in the
  consumer's language with `" - "` between them, never a whole number and never an amount (NUM-08,
  with IVRS's own-language digits kept — CRC uses English digit words).

## The complaint method is CRC's, not the old IVRS one (2026-09-24)

**TOOL_CALLING.md above supersedes this section wherever they differ.** The elaborate method IVRS inherited — a spoken registering line, a wait cue, a fixed
`preToolMessage` carrying "I am registering your complaint", and the agent composing its own
success and failure lines after deciding the outcome by looking for a number in the Result — is
**retired**. Do not reintroduce any part of it.

**What replaces it, in every agent that registers:**
- **The registering turn is the call and nothing else.** No text, no acknowledgement, no wait
  cue, no `preToolMessage`. Everything the agent wants to say — the empathy, the reason, the
  outcome — goes on the NEXT turn.
- **The tool returns a message, and that message is the only source of truth**: whether it
  registered, the complaint number, and what to tell the consumer. The agent does what the
  message says, in its own natural words in the call's language, never reading its English aloud.
  If the message says to offer a transfer, that offer is T3 in `SENIOR TEAM TRANSFER`.
- **No message, no complaint.** **One call only (CHANNELS.md CPL28-PORT, 2026-11-17, from Hindi
  CPL-28):** once any Result of the tool is in the conversation, success or failure, it is never
  called again; an untold Result is spoken first; what the consumer adds after success is noted in
  fresh words ("Yes, I have noted this point of yours too.") with no tool call; no retry after a failure.
  **CPL29-PORT (2026-11-19, from Hindi CPL-29):** every path that says "register" is spent once a
  Result exists, and only a Result gives a number; the noted turn has no registering words, no number
  and no close question; the O T P non-delivery branch registers only with no Result yet;
  activeDeliveryAgent Path B's reassurance is the whole turn.
- **`callhangup` is the one tool that takes a `preToolMessage`** (HANG-PTM-01) — the closing line,
  with no text on that turn. No other tool in this channel takes one, apart from the `switchagent`
  retry after a platform failure and the `bpcl_fetch_all_api` wait line in `getConsumerDetails`.

**`unregisteredComplaintAgent`** runs the `bpcl_lite_zip` desk's order — name → `updateContact` →
PIN code → `get_pincode_data` → district → `bpcl_create_unregistered_complaint`, each step its own
turn — but each of the three tool turns is the call alone, with no spoken line (2026-09-24, and
TOOL-PORT-01). The PIN code is collected in parts, like the complaint number, and sent only at
exactly six digits; the issue in handoffSummary holds for the whole call, after a status check
included (CST-PORT-02). Hindi CRC ported this agent from here (UNREG-03). Since PORT-1028
(2026-10-28, from the Hindi UNREG-TOOLS-01 and UNREG-DIST-01), line 1 is the `COMPLAINT
REGISTRATION — HIGHEST PRIORITY` directive naming the three tools in order; the offer line asks only
for the name; the PIN code question and the district confirmation are said in her own words, with no
quoted line after either tool; and the district is copied from the `get_pincode_data` Result exactly
as given.

**Two complaint tools, split by whether we hold a record** (2026-09-24), and **one parameter
vocabulary across both**: `complaintSummary` and `complaintReason`. The old `feedbackDescription`
and `reason` names are **gone from this channel** — renamed across all ten registered-consumer
agents in the same pass, to match [`bpcl_prompts_hindi`](../../bpcl_prompts_hindi/CLAUDE.md), which
is the reference for this contract. Do not reintroduce them.

- **REGISTERED consumer** → the agent that owns the problem registers it itself, on
  `bpcl_create_complaint`, passing **exactly two** parameters: `complaintSummary` (one or two lines
  of English, only what the consumer said) and `complaintReason` (the exact matching phrase from
  that agent's own domain list, or `others`). Everything else — consumer id, mobile, name, state,
  district, date — is the platform's. No PIN code step.
- **UNREGISTERED consumer** → `unregisteredComplaintAgent`, the only holder of
  `bpcl_create_unregistered_complaint`, which runs a fixed three-tool chain: confirmed name →
  `updateContact` → PIN code → `get_pincode_data` → confirmed district →
  `bpcl_create_unregistered_complaint`, passing `ConsumerDetailsConsumerName` + `complaintSummary` +
  `complaintReason`. Its `complaintReason` is copied character for character from a nine-value
  backend list. No other agent may call any of those three tools.

## `genericInfoComplaintAgent_v2.txt` — a test candidate, NOT deployed (2026-10-28)

**`prompts/genericInfoComplaintAgent/genericInfoComplaintAgent.txt` stays deployed and unchanged.**
`genericInfoComplaintAgent_v2.txt` beside it is a restructured replica for testing only, ported from
the Hindi CRC's GIC-V2-01 ([../CHANNELS.md](../CHANNELS.md) PORT-1028). It keeps the deployed file's
behaviour in one ordered flow, each rule stated once:
- the line-1 directive, which also says the call is the whole turn and the next turn speaks the Result;
- what is owned and what is routed;
- the turn procedure: understand the incident → say what customerStatus shows → resolve or register →
  a person per SENIOR TEAM TRANSFER (Tool 5, T1–T4);
- one topic guide with reason phrases;
- each tool once, with SCOPE-01's switch lines as the only switch lines;
- the knowledge base.

It keeps the CRC axes: the `{{crcOfficeCity}}` / `{{crcOfficeAddress}}` pair, `{{crcHolidayList}}`, and a
failed complaint as T3. It uses the same injected variables as the deployed file. Deploy it only when
the user says so. Until then, a fix to the deployed agent goes into v2 too, or the ledger says why not.

## `prompts_sop/` — all 16 agents as short SOP prompts, LIVE since 2026-12-29 (CRC-SOP-01)

**Production runs `prompts_sop/`: v1.236, journey 1.391 (CRC-WARM-01).** The CRC-GAPS-01 changes in the folder are not published yet; the live text is git dc69372. Fallbacks: v1.235, the earlier SOP text, git 731391b; v1.233, the long prompts in `prompts/`, git 312d85d.
`prompts_sop/` holds the same 16 agents, same folder and file
names, rewritten in the numbered-step template that did better in the activeDeliveryAgent test, with this
channel's rules. Each file: rules, tools with the never-call list, the record, lettered steps, facts, a
last check. It went live without test calls, so review the first calls.

- A fix for a live CRC call goes in `prompts_sop/`. A fix in `prompts/` is not carried over on its own.
- To fix a behaviour here, correct the step that failed. Do not add a new rule next to it.
- Sections R, S, P, V, Z and the common rules read the same in every specialist. Change them in all of them.
- What differs from the live prompts on purpose is in [../CHANNELS.md](../CHANNELS.md), CRC-SOP-01.

## Bharat Gas Lite zip — `newConnectionAgent` owns it (2026-09-24)

**Since 2026-12-16 (CRC-PROD-01) Bharat Gas Lite is open too, and this section is read with that:**
the 14.2 kg stays on hold; a plain new-connection request gets both routes in one turn — Lite (10 kg,
a household with no connection of any kind, taken through the nearest Bharat Gas distributor) and
Lite zip (in the App); Lite zip alone when asked by name, urgent, a business or an existing
connection holder. Vaani says "Lite" and "Lite zip"; the full names stay in one definition line.
`newConnectionAgent` §8 and §13-L carry the guide, as in `bpcl_lite_zip`
(LITE-OPEN-01, LITE-GUIDE-01, LITE-SHORT-01; facts in `../bpcl_lite_zip/docs/LITE_KB.md`).

`newConnectionAgent` (`newConnectionAgent.txt`) is the **Bharat Gas Lite zip specialist**, and
that is now the larger half of its job. Lite zip is the default for anyone asking for gas, a
cylinder or a connection; the 14.2 kg closure is a **reactive** block that never opens a call and
never travels without the lite zip pivot. It owns the product facts, the Q&A-versus-guided mode
gate, the twelve-state Hello BPCL App flow, the dead ends, and the complaint gate. An earlier
complaint's status goes from it straight to `unregisteredComplaintAgent` (§18A), and so does a
complaint about money paid for a new connection that never came (§18); it never says it cannot
check or register one. Every switch line follows its §3 `WHAT YOU SAY ON ANY switchagent TURN`
block (CST-PORT-02).

**The fact set is `bpcl_lite_zip`'s, and it overrides everything older:** two sizes, 10 kg and 5 kg;
**never** a price; **never** a four-hour promise — same day for a daytime order, next day 8am–8pm
for an evening or night one; App-only booking; domestic, commercial and industrial; documents shown
at delivery, never uploaded; no eligibility check; new connection versus refill decided by one
question; no subsidy, stated plainly; availability and stock never claimed and a PIN code never
asked for. `zip` is always **lowercase** — capitals make TTS spell it out.

**Routing.** `Default` and the specialists keep their existing routes untouched; only a clear intent
to take, refill or be guided through lite zip goes to `newConnectionAgent`. Other specialists keep
their short lite zip KB, answer from it, and hold the call — a passing mention is never a handover.
Mini is named only when the consumer asks. `genericInfoComplaintAgent` no longer owns "how to get
one". `routingAgent` **cannot** route to `unregisteredComplaintAgent` — it cannot see registration
state — and that agent reaches `routingAgent` only on the way back out.

**Greeting (ML-NEUTRAL-01, 2026-10-16).** `Default` opens with IVRS's line, "Hello, my name is Vaani. How
may I help you?", written as an instruction in English only: the opening word is the language's own polite
greeting, the rest translated, in the language the platform opens in. It never names A I, assistant or bot —
Vaani says she is a Virtual Voice A I Assistant only when asked (ID-01). Usually configured as the platform's
first message.

**Post-call set (aligned to CRC 2026-09-23):** `postCallAnalysisFlat.txt` and `vaaniQA.txt`, and
those two only. `postCallAnalysis.txt` was **deleted** — it still scored scheduled callbacks, which
do not exist in this channel (CB-01). `promptQA.txt` was **renamed to `vaaniQA.txt`** to match the
CRC filename; its content is unchanged apart from the channel label, the removal of a leftover
"call transfer path" header that contradicted this channel, and a hard-coded Hindi failure line
replaced with a language-neutral one. CRC's `postCallAnalysisHuman.txt` is deliberately **not**
ported here.

**Docs:** [ORCHESTRATION.md](docs/ORCHESTRATION.md) is the live routing spec — the Switch Gate
design, `(topic, consumerPayload) → agentName`. It is **spec-only and not yet applied to the
prompts**; §11 lists the four prompt changes it requires. Read it before touching `Default`,
`routingAgent`, or `getConsumerDetails`, or you will be editing against a design that is about to
change those files. Also [FLOW.md](docs/FLOW.md), [Flow.mmd](docs/Flow.mmd),
[CUSTOMER_STATUS_SPEC.md](docs/CUSTOMER_STATUS_SPEC.md).

---

## Open items specific to this channel

- **Identity is the regional CRC's since CRC-ID-01 (2026-09-29).** Before that the prompts spoke as the
  Mumbai Headquarters, as IVRS does. `{{crcOfficeCity}}` and `{{crcOfficeAddress}}` must be injected on
  the platform for every CRC deployment, or the agent has no location to give.
- **CRC-only files kept outside the IVRS set:** `postCallAnalysisHuman.txt` (the analyser for calls
  answered by a human staff member). Its old sample outputs `naya.json` / `purana.json` and the Hindi
  `getConsumerDetailsWork.txt` were removed on 2026-12-16 (CRC-HK-01).

- ~~**The `getConsumerDetails` blocker**~~ — **CLOSED 2026-08-27.** The agent was derived from
  its CRC twin and now holds `switchagent`, so the recovery loop has a real exit. The old text
  ("you never hand off to another agent", no `switchagent` tool) is gone with the old file.
- **Urban/rural field name unknown** (§7). Until supplied, the 25/45-day booking gap cannot be
  computed and the gate defaults everyone to 25 days.
- **Refill limits are out of scope for phase 1** (§6). A consumer who has hit the 2/month or
  15/year limit is judged eligible and sent to `bookingEligibleAgent`, which tells them they can
  book — and the booking fails again. The Hindi lines explaining both limits already exist, unused,
  at `bookingNonEligibilityAgent.txt:151-153`.
- **Name defects** NAME-01 → NAME-04 in [../CHANNELS.md](../CHANNELS.md) §3 apply here.

---

## Before you edit

1. Never create `.bak` copies of prompt files. Edit in place.
2. Ask: is this change **shared truth** or **CC policy**? Shared truth lands in CRC too, this
   session. CC policy gets a row in [../CHANNELS.md](../CHANNELS.md).
3. If you are porting from CRC, translate **three** axes, not one:
   - **Escalation.** CRC's `calltransfer` / `SENIOR TEAM TRANSFER` / T1–T4 text is carried here
     as it stands in the Hindi CRC, with only its Hindi examples turned into meaning anchors.
   - **Identity.** Keep the Hindi CRC's `{{crcOfficeCity}}` / `{{crcOfficeAddress}}` text, translated to the
     multilingual form (city transliterated into the reply's script, address in natural speech in the
     call's language, digits in the consumer's own digit words). When porting from IVRS, its Mumbai
     Headquarters text becomes that CRC text.
   - **Language.** CRC is Hindi with a fixed Devanagari script rule. IVRS speaks whichever Indian
     language the consumer speaks. Every hard-coded Hindi line becomes a meaning anchor, and a
     fixed closing string becomes the fixed closing line, said in the call's language, carried
     only in the `preToolMessage` of the `callhangup` turn (HANG-PTM-01) with no text on that turn.

---

## Open platform dependencies (created by the CC-port pass, 2026-08-27)

1. **`calltransfer` must resolve its own forwarding target.** Every prompt invokes it with no
   parameters at all. If the platform does not supply the target, every transfer fails silently —
   correct prompt, dropped call. Test one transfer before wide deployment.
2. **`{{crcHolidayList}}` is CRC's own variable and stays here** (CHANNELS.md HOL-01, 2026-09-29).
   It is named in `Default.txt` and `genericInfoComplaintAgent.txt` and is the holiday list for the
   next thirty days. It was removed from IVRS and CC, which have no holiday list.
