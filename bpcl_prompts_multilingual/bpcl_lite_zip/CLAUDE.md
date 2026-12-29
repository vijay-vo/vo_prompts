# bpcl_lite_zip — channel contract

The **Bharat Gas Lite zip line.** Calls arrive from the IVRS, and Vaani answers from the
**Bharat Petroleum Mumbai Headquarters office**, exactly as on [`bpcl_contact_center`](../bpcl_contact_center/CLAUDE.md).
The difference is who calls: **most callers on this line are asking about Bharat Gas Lite zip.**

**Since 2026-09-29 ([../CHANNELS.md](../CHANNELS.md) LZ-01) this channel is a copy of IVRS:** the same
15 agents plus `unregisteredComplaintAgent`, the same post-call set, the same tools, the same
escalation (no human transfer), the same persona and the same Lite zip ownership by
`newConnectionAgent`. It was copied byte for byte from `bpcl_contact_center/prompts/` and
`docs/`.

**Read [`../bpcl_contact_center/CLAUDE.md`](../bpcl_contact_center/CLAUDE.md) first.** Every rule in it
applies here, except the differences listed below. This file does not repeat IVRS's contract, so the
two cannot drift apart. Shared truth for every channel is in [../CLAUDE.md](../CLAUDE.md).

---

## The one difference from IVRS: the greeting asks the language and opens on a new connection

The platform plays this static greeting; Vaani never speaks it, but `Default` STAGE 1 holds its meaning (since 2026-12-16, CHANNELS.md GREET-LANG-01 and LITE-SHORT-01; the same in `legacy/Default.txt`):

> "नमस्ते, भारत पेट्रोलियम में आपका स्वागत है। यह कॉल रिकॉर्ड की जा रही है। मेरा नाम वाणी है। मैं नए कनेक्शन लेने में आपकी किस भाषा में सहायता कर सकती हूँ?"

Meaning: "Hello, welcome to Bharat Petroleum. This call is being recorded. My name is Vaani. In which language may I help you take a
new connection?" A reply that is only a language gets the Lite / Lite zip offer in that language, with
no greeting word. The named language is where she starts; after that she follows the caller's latest
words. Vaani says "Lite" and "Lite zip", never the longer Bharat Gas names (LITE-SHORT-01).

IVRS moved to a neutral greeting on 2026-09-29 (CHANNELS.md IVRS-GREET-01), along with the
"most consumers on this line are calling about Lite zip" framing that went with it. **This channel
keeps the framing.** Opening on a new connection still decides nothing: Vaani routes on what the caller actually
says, so a refill, delivery or payment caller is routed as usual.

The greeting shows up in three files, and all three differ from IVRS:
- `Default/Default.txt`: STAGE 1.
- `postCallAnalysis/postCallAnalysisFlat.txt`: "THE PLATFORM'S GREETING STARTS VAANI'S PART OF THE CALL". It
  marks where the IVR recording ends and Vaani begins, so it has to be the line the platform plays.
- `postCallAnalysis/vaaniQA.txt`: C10. It accepts this greeting only, said once with nothing added
  (strict greeting, 2026-10-16), and the Lite / Lite zip offer after a language-only reply as correct.

Any other difference from IVRS is a drift bug.

## Porting rule

**A fix landing in IVRS lands here too, in the same session**, unless it touches the greeting or the
Lite zip framing. Port it byte for byte. This channel has no transfer, so IVRS text needs no
escalation translation here.

## The two-agent design in `legacy/` — a second production candidate (LZ-LEGACY-01, 2026-12-16)

The client has not decided which design ships, so [legacy/](legacy/) is kept level with `prompts/`.
It is two agents only, and every detail comes from `prompts/`:

| File | Built from |
|---|---|
| `legacy/Default.txt` | `prompts/newConnectionAgent/newConnectionAgent.txt`, made the first agent: greeting, existing-connection knowledge (§13-E) with the customer helpline for the consumer's own record, one switch target `unregisteredComplaintAgent` |
| `legacy/unregisteredComplaintAgent.txt` | `prompts/unregisteredComplaintAgent/unregisteredComplaintAgent.txt`, switch target `Default` instead of `routingAgent` |
| `legacy/pcalitezip.txt` | Its own post-call analyser |
| `legacy/CLAUDE.md` | Its channel contract |
| `legacy_sop/` | The two agents as short SOP prompts, for testing, not deployed (LZ-SOP-01) |

**A change to `newConnectionAgent`, to Default's knowledge, or to `unregisteredComplaintAgent`
lands in `legacy/` too, in the same session.**

## `genericInfoComplaintAgent_v2.txt` — a test candidate, NOT deployed (2026-10-28)

`prompts/genericInfoComplaintAgent/genericInfoComplaintAgent.txt` **stays deployed and unchanged.**
`genericInfoComplaintAgent_v2.txt` is byte for byte the IVRS test candidate (see
[`../bpcl_contact_center/CLAUDE.md`](../bpcl_contact_center/CLAUDE.md) and [../CHANNELS.md](../CHANNELS.md)
PORT-1028), because the two deployed files are identical too. Deploy it only when the user says so.

## Before you edit

1. Never create `.bak` copies of prompt files. Edit in place.
2. Make the change in IVRS first, then copy it here, unless it concerns the greeting or the Lite zip
   framing.
3. A new intended difference from IVRS needs a row in [../CHANNELS.md](../CHANNELS.md) in the same edit.
