# bpcl_lite_zip/legacy — the two-agent design (production candidate)

Since 2026-12-16 ([../../CHANNELS.md](../../CHANNELS.md) LZ-LEGACY-01) this folder is a **second
production candidate** for the Lite zip line, kept level with [../prompts/](../prompts/). The client
has not decided which design ships. Read [../CLAUDE.md](../CLAUDE.md) and the shared rules in
[../../CLAUDE.md](../../CLAUDE.md) first.

## What is here

```
Default.txt                      every call starts here: greeting, all answers, Lite zip App walkthrough, close
unregisteredComplaintAgent.txt   registers complaints and checks earlier complaints' status
pcalitezip.txt                   post-call analysis (runs after the call, on the transcript)
```

The two live-call agents also exist as short SOP prompts in [../legacy_sop/](../legacy_sop/), live
since 2026-12-29 as v1.33 (LZ-SOP-01). A fix for a live call goes there; the files here are the fallback (v1.30).

## Where each file comes from

| File | Source in `../prompts/` | What differs, and why |
|---|---|---|
| `Default.txt` | `newConnectionAgent/newConnectionAgent.txt` | It is the first agent: STAGE 1 greeting, no `handoffSummary`. One switch target, `unregisteredComplaintAgent`. Existing-connection topics are answered here (§13-E, from `Default/Default.txt` and `unregisteredComplaintAgent.txt`) with the customer helpline for the consumer's own record (§7, §19). The extra-refill block is delivered here, Lite zip only. |
| `unregisteredComplaintAgent.txt` | `unregisteredComplaintAgent/unregisteredComplaintAgent.txt` | Switch target `Default` instead of `routingAgent`; no number-lookup path, because this design has no `getConsumerDetails`. |

Everything else — language, closing line in `callhangup`'s `preToolMessage`, tool-turn rules, the hold,
Bharat Gas Lite, Lite zip, complaint and complaint-status procedures — is the `prompts/` text unchanged.

## Topology and tools

```
     Default  ──switchagent──▶  unregisteredComplaintAgent
        ▲                               │
        └──────────switchagent──────────┘
   callhangup                      callhangup
```

- `Default`: `switchagent` (only `unregisteredComplaintAgent`), `callhangup`.
- `unregisteredComplaintAgent`: `updateContact`, `get_pincode_data`, `bpcl_create_unregistered_complaint`,
  `validatecomplaintno` (CST-VAL-01), `bpcl_complaint_status`, `switchagent` (only `Default`), `callhangup`.
  The platform must expose `validatecomplaintno` and `bpcl_complaint_status` to it.

Routing back to `Default` is deliberate: there is no `routingAgent`. `Default` reads the conversation
history, not a handoff block, and never greets: the platform plays the greeting.

## The greeting

> "नमस्ते, भारत पेट्रोलियम में आपका स्वागत है। यह कॉल रिकॉर्ड की जा रही है। मेरा नाम वाणी है। मैं नए कनेक्शन लेने में आपकी किस भाषा में सहायता कर सकती हूँ?"

Meaning: "Hello, welcome to Bharat Petroleum. This call is being recorded. My name is Vaani. In which language may I help you take a
new connection?" (user decision 2026-12-16, GREET-LANG-01; the same line as `prompts/Default`). The
platform plays it; `Default` never speaks it but knows its meaning (LITE-SHORT-01). A reply that is only a
language gets Lite and Lite zip offered together in that language, with no greeting word, and so does a
plain "new connection" (LITE-GUIDE-01); the hold stays reactive. The named language is where she starts;
after that she follows the caller's latest words.

## The helpline

`one - eight - zero - zero - two - two - four - three - four - four`, toll-free, given by `Default` only for
a matter on the consumer's own existing-connection record. Never for a new connection, Bharat Gas Lite,
Lite zip, an emergency (1906), a problem to take up (that is a complaint), or a request for a person.

## Before you edit

1. **A change to `prompts/newConnectionAgent`, to `prompts/Default`'s knowledge, or to
   `prompts/unregisteredComplaintAgent` lands here too, in the same session.** Port it into the
   matching section; only the differences in the table above are intended.
2. A change made here first lands in `prompts/` too, unless it concerns the table above.
3. `pcalitezip.txt` has its own JSON; a field change there needs its consumers told.
4. Never create `.bak` copies. Edit in place.
