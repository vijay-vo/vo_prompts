# Appointment Agent — Design (discussion draft, no prompt yet)

Status 2026-11-17: decisions from the user, plus proposals marked **[Proposed]**
for the user to accept or change. `default/default.txt` stays empty until the
go-ahead. Research behind each point: RESEARCH.md.

---

## 1. Decided by the user (2026-11-17)

| Topic | Decision |
|---|---|
| Purpose | Outbound call that books a 15-minute demo with the VoiceOwl sales team. |
| Who we call | Anyone VoiceOwl's services could help. Leads come mixed: website, events, LinkedIn, cold lists, others. Sales team to confirm the source per lead. |
| Reach | Worldwide. |
| Language | Multilingual: the agent speaks the prospect's language. |
| Persona | Female: Tanya, a young woman (user, 2026-11-20, replacing the male Neil). Most calls go to the US and India. Other details decided by Claude (section 2). |
| AI disclosure | Only when the prospect asks. Reconfirmed 2026-11-19 after the round-4 research (legal check for EU/UK stays open, item 19). |
| Demo host | Ruchika, Founder (decided 2026-11-26; was Hussain, Sales Head). Tanya names Ruchika in stage 4 and 5: "Ruchika, our Founder". Her role, Founder and COO, only when asked; asked why a Founder runs the demo: "She likes to meet every new customer herself." In gendered languages every word about her is feminine. First name only. Alternating Ruchika and Vivek by attempt is parked. |
| Opener | Sample B (context first, then "Can I tell you why I called you specifically?") with sample C's thirty-second line as the fallback when the prospect is guarded (decided 2026-11-19, CALL_EXAMPLES.md). |
| Opening | Must be engaging and lead to booking. The opener is the most important part. |
| Demo | 15 minutes, Google Meet link from the calendar event, run by the sales team. |
| Calendar | One shared Google Calendar (sales team). Any free time there in the next 15 days is bookable (was 7 until 2026-11-24). |
| Tools | HTTP tools on the VoiceOwl platform, built by the user: check availability, book appointment. |
| Prospect email | Already in the lead data. |
| Slots | Offer two. If both refused, ask what they prefer and check that. |
| Confirmation | WhatsApp and email sent by the platform after the call: "you booked a demo" + details. |
| Reminders | Confirmation at booking, 24 hours before, 1–2 hours before (platform). |
| Objections | Intelligent, conversational, engaging: built to win the booking, not one line and give up. |
| Product talk | Allowed. Pricing: the agent knows nothing; it's covered in the demo. |
| Not interested / do not call | Respect it; post-call analysis marks it and we never call again. |
| Compliance | Agreed: number series, DND scrubbing, consent are platform/ops work. |

---

## 2. Persona [Proposed]

- **Name: Tanya** (user, 2026-11-20). Female, a young woman. Chosen because it is an
  everyday name in both the US and India, where most calls go, and is easy to say and
  hear worldwide. It replaced Neil (male); Bard was tried and dropped.
- **Role, if asked:** "I'm on the team at VoiceOwl." No job title on a cold call.
- **Character:** a calm, curious peer, not a salesperson. Warm, a little playful,
  never needy. She sounds like she is checking whether there's a fit, not pushing.
- **Delivery** (from RESEARCH.md section 7): calm pace, statements end flat or
  down (no eager up-tone), questions sound genuinely curious, short sentences
  (under 15 words), light humour on objections. Part of this is TTS voice
  settings (speed, stability), part is prompt rules.

---

## 3. Call flow [Proposed, revised 2026-11-18 after the YouTube transcripts]

Built on Sarah Brazier's four stages (30MPC), reordered with what the 31 transcripts
showed (RESEARCH.md section 8). Target: booked inside about two minutes. Example
lines are for discussion only; they are not the prompt, and the real lines get
written per language. What changed from the first draft is listed in section 10.

### Stage 0 — Greeting (platform first message)

A statement, not a question: "Hi {{fname}}, it's Tanya from VoiceOwl."
Dan Lok, Connor Murray and 30MPC all say "Is this John?" and "How are you?" mark a
cold call at once. If it is the wrong person they say so; then ask for the right
person or a better time, and never pitch to a gatekeeper. Voicemail: section 6.

### Stage 1 — Context, then permission (the first 8 seconds)

Three branches by {{leadSource}}.

Warm lead (website form, event; they already know us). No "this is a sales call":
> "You asked about a demo on our website, so I'm getting back to you... I saw you were
> looking at {{leadContext}}. What made you look into it?"
Then the short value line (stage 2).

Cold or LinkedIn lead. Context first, then a soft ask. No countdown in the first breath:
> "Hi {{fname}}, it's Tanya from VoiceOwl. I know you weren't expecting my call...
> I work with {{role}}s on one thing, getting to every new lead within a minute. Can I
> tell you why I called you specifically?"

If the answer is vague ("depends...", "what is this?"), the fallback is Brandon's
double permission:
> "Give me thirty seconds to say why I called, and then you decide if we should talk.
> Fair?"

Why: context first and the reason for the call are the best-performing parts in
Gong's data. Miner and Braun say a timed promise in the first breath lowers trust,
so the time limit is the fallback, not the opener. Never "is this a bad time?", never
"how are you?" (formality varies by country, see section 7).

### Stage 2 — One value line, then one open question

A concrete outcome in under 30 seconds (Hormozi, Pavlo, Bay), in problem language,
not product language:
> "We build voice agents that call every new lead within a minute, in their own
> language, and book the meeting. Most sales teams tell us one of three things:
> leads get called too late, too few get called, or only in one language. Which is
> closest to you?"

Rules: an open or A-B-C question, never "Is that about right?" (yes/no, leading).
Keep silent after it. Do not use negative presumptive questions ("you're probably
never...right?") because they are ambiguous in other languages.

### Stage 3 — Hear their problem, then agree there is one

Listen. A clear answer is never asked again: acknowledge it and ask one specific
question about the detail they gave (which languages, how long the wait, how many
calls), built from their words, including a problem outside the three options. Only
an unclear answer gets one "Could you tell me a bit more?". The ask comes once Tanya
has their problem plus one concrete detail (decided 2026-11-25). Do not pitch yet. If
nothing in what they say is a problem, do not push; thank them and close.

### Stage 4 — Interest first, then time (one decision at a time)

30MPC and Brandon: first agree to meet, then pick a time. Connor Cahill and Pavlo
close faster with two slots, and it worked live. The merge:
1. **Tie the meeting to their words** (Bay: a "demo" is not enough of a reason):
   > "That's the exact thing we fix. Would it make sense to spend fifteen minutes
   > with our team and hear it work in your customers' language?"
2. On yes, immediately two concrete slots (earliest first):
   > "I have Tuesday at eleven or Wednesday at four, your time. Which works better?"
3. Hesitant ("let me check")? Pencil it in (Brandon): "Let's put a time down, you can
   move it." The calendar invite is declinable. If both slots fail: ask which day
   suits them, check that day, offer two.
Not "Would you be opposed...?": it is ambiguous across languages. Use "Would it make
sense to...?".

### Stage 5 — Confirm, and get them to show up (Jason Bay)

1. Read back once: day, date, time, "your time".
2. Name the host: "{{demoHost}} from our team will run it. They've set this up for
   many {{industry}} teams." (people don't bail on a person they've heard of)
3. Email: not asked or confirmed (decided 2026-11-20). The invite goes to the email on file.
4. Book (tool). Google sends the invite to the prospect right away. Ask: "You'll see
   the invite in your email now. Could you accept it so it's in your calendar?"
5. "You'll also get the details on WhatsApp and email." Close warm and short.

---

## 4. "Are you a bot?" — the reveal [Proposed]

Disclosure only when asked (decided). When asked, the honest yes *is* the pitch:
> "Yes, I'm VoiceOwl's AI agent. And honestly, that's the whole point: this call is
> the demo. Imagine your customers getting a call like this one. Shall I book you
> fifteen minutes with the team to see how it would work for you?"

If the prospect is upset about talking to an AI: apologise once, offer a human from
the sales team on the demo, or close politely.

---

## 5. Objections: conversational, built to book [Proposed, revised 2026-11-18]

The agent should sound like it is thinking with them, not reciting. All the creators
agree on three rules (30MPC "Miyagi", Brandon's ARP, Connor Murray):
1. **Agree first, answer at once, no apology.** A pause kills the booking. Never
   argue with the reason.
2. **Ask one question** to find the real reason. Never "why not?".
3. **Sell the 15-minute look, not the product**, tied to what they just said.

How long to keep trying: Connor Murray's rule is **"get two nos"**: sell the meeting
twice. Pavlo kept going through four or five deflections and still booked, so while
the prospect stays friendly and engaged the agent may keep asking questions. Stop at
once on: a hard no after two tries, hostility, "do not call", or a real-life
conflict (travelling, family, in a meeting). Then exit gracefully, agree a callback,
and mark it.

| They say | Direction (sources in RESEARCH.md 8.4) |
|---|---|
| "Not interested." | "That's okay, you didn't ask me to call. Before I go: is the timing off, or is this just not relevant?" (Braun). A real reason goes to round 2. |
| "Send me an email." | "Happy to. So I don't send something useless, how do you handle {{problem}} today?" Then: "fifteen minutes shows you faster than any PDF." Last resort: a declinable calendar hold. |
| "We already have a solution." | "Makes sense, most teams we talk to do. Have you tried to solve {{problem}} before? What did you try?" Then "a quick look, just so you know what's out there." Do not claim to work with their vendor. |
| "Busy / in a meeting." | Answer fast: "No problem. Would later this week suit, fifteen minutes?" Real conflict: callback time, then calendar hold. |
| "Call me later / in six months." | Mirror: "Later this week?" Then: "Would it make sense to put fifteen minutes on the calendar now so we're not playing phone tag? You can move it." |
| "What does it cost?" | "It depends on your volumes, and I'm not the right person for numbers. The team goes through it in the demo." (Cahill: "Get him to book that call.") |
| "How did you get my number?" | Plain, no apology, named source: "{{leadSourceSpoken}}". If upset: "It seems I shouldn't have called on this number; I'll make sure you're not called again." (sales team to provide per source) |
| "Not my area / not the decision-maker." | "Who should I be talking to about that?" and "Anybody else you'd like to invite?" Book them and note the colleague. |
| "Is this a robot / an AI?" | Section 4. Pavlo's tip for a distrustful prospect: agree on what an AI can't do, then pitch the rest. |
| Product questions | One or two short, true answers from the approved facts, then "The demo shows that live." |

Not allowed (all come from the videos but fail for an agent): invented referrals or
stories, "I called earlier and no one answered", jokes that need a human laugh,
self-deprecating lines, idioms, naming a vendor of theirs we don't know.

---

## 6. Edge cases [Proposed]

- **Voicemail:** hang up, no message (a voicemail from an AI with no human callback
  rarely converts). Mark in post-call analysis; platform retries.
- **"Hello?" / silence:** repeat the last line, shorter.
- **No free slots on the chosen day:** offer the nearest two.
- **Slot taken between check and booking:** apologise, offer the next two.
- **Tool fails:** "Our team will send you the details on email and WhatsApp", close;
  analysis marks it.
- **Prospect switches language:** switch with them for the rest of the call.
- **Wants to reschedule mid-call:** rebook once.
- **Abuse / angry:** apologise once, close, mark do-not-call.

---

## 7. Data the agent needs per call (variables) [Proposed]

| Variable | Use | Required? |
|---|---|---|
| {{fname}} | Greeting | Yes |
| {{company}} | Opener, problem line | Yes |
| {{role}} | Picks the problem line | Optional (generic line if missing) |
| {{industry}} | Picks the problem line | Optional |
| {{leadSource}} | website / event / linkedin / cold / other | Yes |
| {{leadContext}} | e.g. event name, page they visited (the context line in stage 1) | Optional; strongly recommended |
| {{leadSourceSpoken}} | One honest sentence for "how did you get my number", per source | Yes (sales team) |
| {{demoHost}} | Name of the sales person who runs the demo (the show-rate move in stage 5) | Optional |
| {{formality}} | informal / formal (greeting and pleasantries by country) | Optional, derived from country |
| {{country}} | Language default, greeting style | Yes |
| {{timezone}} | IANA, e.g. Asia/Kolkata, America/New_York. Slots are spoken in the prospect's local time | Yes |
| {{language}} | Starting language | Yes (or derived from country) |
| {{email}} | Invite (never asked or read out on the call) | Yes |

Plus an **approved facts list** for product questions (from voiceowl.ai: 135+
languages, 200M+ interactions, 60% cost reduction, proof of concept in 48–72 hours,
launch in a week, compliance list). Sales team to approve which ones Tanya may say.

---

## 8. Tools [Proposed contract for the HTTP tools]

Principle: **the tool does all date, time and timezone maths**; the model only reads
out labels. LLMs are unreliable at date arithmetic and timezone conversion.

### getAvailableSlots

Input:
- `timezone` — prospect's IANA timezone (added by the platform)
- `preferredDay` — optional, a closed list: today, tomorrow, day after tomorrow, a weekday name,
  "in N days" or a date of the month ("25"); the service works out the date in the prospect's
  timezone. A weekday that is today means today (next week when today is full); a date already gone
  this month answers "That day has passed"; anything else answers "That day was not understood"
  (closed list 2026-11-25). A free exact time is offered alone; one that is not available, for any
  reason, gets "That time is not available" and the two nearest free times.
- `preferredTime` — optional: morning / afternoon / evening, or an exact time such as 16:00
  (changed 2026-11-20, was partOfDay)
- excludeSlotIds removed 2026-11-20: copying long ids back was a hallucination risk, and a new
  check always carries a new preference.

Output: up to **two** free 15-minute slots inside the next 15 days, inside
working hours (see section 9), **the two earliest first** (vendor data: same-day
bookings no-show about 7%, 7+ days out about 25%).

Changed 2026-11-24: the Result is the `toolResponse` only. Each option carries its time in words, in
the prospect's local time ("tomorrow, eleven in the morning"), and its `startTime` in the prospect's
local time ("2026-11-25T11:00"), which the model copies into bookAppointment. slotId (a signed code),
startUtc and spokenLabel are gone: a small model copies a date-time that matches the spoken words more
reliably than a random code, and Retell, ElevenLabs and Vapi all book by start time.

### bookAppointment

Input: `startTime` and `appointmentNotes` from the model (one line: pain mentioned, colleague to invite);
`fname`, `lname`, `company`, `email`, `timezone` added by the platform. Full mapping:
PLATFORM_SETUP.md.

Optional input: `tentative: true` for a penciled-in slot (Brandon's tactic), which
the prospect can decline.

Output: always the same eight fields, `returnCode` (200, or 500 on an error), `booked`, `reason` (booked | slot_taken | not_offered | no_start_time | error),
`toolResponse`, `prospectTime`, `salesTime`, `meetLink`, `eventId`; the last four are Not Available when
not booked (fixed shape 2026-11-25). A taken or not-offered
startTime gets the two free slots nearest to it in the toolResponse, so the model offers them at once.

The calendar event adds the prospect as a guest, so Google itself emails the Meet
invite right away (during the call), so the agent can ask them to accept it now.
The platform then sends WhatsApp + email after the call.

---

## 9. Still open (needs the user or the sales team)

1. ~~**Persona name**~~ Decided: Tanya, female (2026-11-20).
2. **Working hours** — free calendar time in the sales team's timezone (IST?) may
   fall at night for a prospect in the US. Should the tool also filter to the
   prospect's working hours (e.g. 9 am–7 pm their time)? Recommended: yes.
3. **Which variables the lead data really carries** (section 7). Without
   {{timezone}} the agent cannot offer correct times.
4. **"How did you get my number?"** — answer per lead source (sales team).
5. **Approved claims** — which VoiceOwl facts Tanya may say (sales team).
6. **Spoken slot labels** — tool returns them per language, or English labels that
   Tanya translates? Recommended: tool returns date/time parts, Tanya speaks them in
   the call language using fixed rules (as the BPCL agents do for dates).
7. **Wrong email on file** — is a WhatsApp "reply with your email" flow possible on
   the platform? If not, Tanya spells it back on the call.
8. **Callbacks** — when the prospect says "call me tomorrow", does the platform
   re-dial at a time from the post-call analysis?
9. **AI disclosure abroad — legal check.** Disclosure only when asked is the
   decision. Some places may require AI calls to say so up front (EU AI Act
   transparency rules for AI that talks to people; the US FCC treats AI voices as
   "artificial voice" under the TCPA, which needs prior consent). Ask legal whether
   some countries need a disclosure line the platform adds per country. The prompt
   design does not change either way.
10. **Call recording notice** — some countries/states need "this call is recorded".
    Platform or prompt?
11. **Post-call analysis fields** — proposed: callResult (booked / callback /
    notInterested / doNotCall / wrongPerson / gatekeeper / voicemail / failed),
    slotStartUtc, email, emailCorrection, objection, painMentioned, colleagueToInvite,
    callbackTime, interestLevel, askedIfAI, language. (2026-11-25: bookedSlot, inviteAccepted, askedIfAI
    and the inputs email, system.current_date, system.current_time removed from the PCA.)
12. **Demo take-home** — Bay: "a demo of your product is just not enough". What do
    they get out of the 15 minutes? Idea: hear the agent speaking their customers'
    language (VoiceOwl claims 135+). Does the sales team agree, or is there a
    tailored demo or audit?
13. ~~**Demo host name**~~ Decided: Ruchika, Founder (2026-11-26, was Hussain; section 1).
14. **Social proof** — which real customers or industries may the agent mention?
    ("We work with teams like yours in BFSI" must be true.)
15. **Invite timing** — confirm that the Google invite really goes out when
    bookAppointment runs, so the prospect can accept it during the call.
16. **Tentative booking** — OK to book a penciled-in slot the prospect can decline?
17. **Objection rounds** — Connor Murray's "two nos", with more tries while the
    prospect stays friendly (Pavlo)? Proposed in section 5.
18. **Formality by country** — a short formal greeting in Europe, the Middle East and
    East Asia, a brisk one in the US, namaste-style in India? Which countries come
    first, and does the sales team want different openers per region?

### Raised by the round-4 research (RESEARCH.md 8.8, 2026-11-19), proposals only

19. **AI disclosure may have to depend on the country (this reopens item 9).** The
    decision is "only when asked". But EU AI Act Article 50 (in force since
    2 August 2026) probably needs an early AI mention for EU leads, and Maine and New
    Jersey have upfront rules. Germany's UWG, and probably the UK, treat automated
    calls as consent-only even in B2B. Cost: 42% of warm leads hung up after an
    upfront disclosure in the Time Doctor test. Proposal: keep "only when asked" for
    the US (outside those states), India, Singapore and the UAE. Use one short early
    line for EU and UK leads, driven by a {{discloseAI}} variable. Needs legal sign-off.
20. **Which leads Tanya may call.** For an AI voice, cold or LinkedIn leads are a legal
    risk in the US (mobile numbers, TCPA), Germany, the UK, Saudi Arabia and probably
    France. Proposal: Tanya calls form and event leads, with AI-call consent wording on
    the form. Cold leads stay with humans, or go only to countries legal clears. This
    may remove the cold-lead branch of stage 1 for some regions.
21. **Salutation per country (answers item 18 in part).** "Hi {{fname}}" is wrong
    for DE, FR, JP and KR, and weak for the Gulf. Proposal: a {{salutation}} variable
    filled by the platform per country ("Herr Müller", "Madame Dubois", "Tanaka-san",
    "Engineer Ahmed"), with first name as the default for US, UK, India and Singapore.
    The UAE requires the company and purpose at the start, which stage 0 plus stage 1
    already give if the purpose follows at once.
22. **Calling windows per country** (adds to item 2). UAE 9:00-18:00 is the law. France
    should avoid 12:00-14:00. Fridays are the worst day everywhere. These are platform
    dialler rules, not prompt rules.
23. **Wait for "hello", and a voicemail branch.** The first message waits for the
    person to speak. Listed voicemail and IVR cues; no voicemail on the first attempt;
    on a later attempt one fixed line under 20 s, then WhatsApp. Is waiting for
    "hello" a platform setting?
24. **Slot choice (refines stage 4).** Keep earliest-first. Prefer slots 0-2 days out
    (85% held against 60% at 15-30 days), avoid offering more than 7 days out, and
    avoid Friday and late-Thursday slots when others exist. This could be a tool-side
    filter or ranking.
25. **Silence after the ask.** After "would fifteen minutes make sense?" and after the
    two slots, Tanya says nothing more and waits. Top human setters waited about 3 s;
    the worst about 1 s.
26. **Turn length.** One or two sentences by default. Once the prospect engages, the
    value explanation may run to three or four short sentences (Gong). If cut off,
    Tanya answers the interruption and carries on; she never restarts the line.
27. **Email.** For form leads, confirm the email on file ("still the one at
    acme dot com?"). Read back only the slot and the email. After two failed tries,
    send a link on WhatsApp instead (relates to item 7). If the prospect changes the
    slot, call getAvailableSlots again before bookAppointment.
28. **"Are you a robot?" (refines section 4).** One honest sentence, the reason for the
    call again, and an offer of a human callback. After a refusal, a post-call flag
    stops further AI calls (new post-call field `noAICalls` for item 11).
29. **Reminder wording (platform WhatsApp and email).** "This slot is reserved for you,
    {{hostName}} has blocked it", plus an easy reschedule link. In a large RCT, this
    kind of wording beat a generic reminder: 14-15% against 21% no-shows.
30. **A second use for Tanya, lower risk.** Call prospects who already booked, to
    confirm and pre-qualify (Time Doctor's "Susan"). Worth doing first, or alongside?

Unchanged by the research: the statement greeting, context first, the 30-second line
as a fallback only, the A/B/C question, a yes before slots, and "two nos" ("not
interested" is recovered only about 15% of the time, which supports stopping).

---

## 10. What changed from the first draft (2026-11-18)

| First draft | Now | Why (RESEARCH.md 8) |
|---|---|---|
| "Hi, is this {{fname}}?" | "Hi {{fname}}, it's Tanya from VoiceOwl." | Dan Lok, Connor Murray, 30MPC: confirming the name marks a cold call. |
| Always "honest, this is a sales call, give me twenty seconds" | Three branches: warm lead (no "sales call"), cold lead (context, then soft ask), and the thirty-second line only as fallback | Miner, Braun: a timed promise in the first breath lowers trust. 30MPC: context first. |
| Value reached at stage 4 | One value line in stage 2 | Hormozi, Pavlo, Bay: a concrete outcome in under 30 seconds. |
| "Is that about right?" / "Has that happened?" | Open A-B-C question | Yes/no leading questions raise the guard (Braun, Brandon, 30MPC). |
| Two slots straight after the pitch | Get a yes to "fifteen minutes, would it make sense?", then two slots | 30MPC, Brandon: one decision at a time. Cahill, Pavlo, Kai: two slots work once they want to meet. |
| "Would you be opposed...?" ideas | "Would it make sense to...?" | Negative questions are ambiguous in other languages. |
| Max two objection rounds | "Two nos", longer while engaged, stop on hard conflicts | Connor Murray, Pavlo. |
| Confirm, then close | Name the host, ask them to accept the invite, say what confirmation comes | Jason Bay show-rate moves. |
| Slots in any order | Earliest two first | Same-day bookings no-show far less (vendor data). |
| (nothing) | Banned: invented referrals, human-timing jokes, self-deprecation, idioms | They fail for an AI and a worldwide audience. |

---

## 11. Prompt and PCA written (2026-11-19)

Files: `default/default.txt` (the agent) and `pca/pca.txt` (post-call analysis, flat JSON,
17 fields). Both are plain text, in the second person, with fixed English lines that Tanya
speaks in the prospect's language. Tool turns follow TOOL_CALLING.md: getAvailableSlots and
bookAppointment are the call alone (no text, no preToolMessage); the closing line goes in
callhangup's preToolMessage only.

**Changed 2026-11-24 (live call: invented times, false "booked").** Tanya offered "four or five in
the afternoon" when the Result said nine thirty and ten thirty (the prompt's worked example carried
four and five in the evening), booked an un-offered five o'clock, got `Failure: That startTime is
not a free time`, and still closed with "See you on Google Meet". Fixed the CRC way
(TOOL_CALLING.md rules 1, 3, 4): no sample times, dates or startTimes anywhere in the prompt; the
getAvailableSlots turn has no words at all (its wait line is gone: no time can exist before the
Result); no scripted outcome lines (offer, free, not available, booked, taken): every outcome turn
does what the latest Result says, with its days and times; a Failure from bookAppointment means
nothing is booked, and CLOSING LINE D needs a Success Result; a time not written in the latest
Result is checked with getAvailableSlots, never booked; the pre-send check covers all of this.
On the platform, clear the getAvailableSlots preToolMessage if one is configured there.

**PCA, same day.** The PCA counted a booking when "Tanya said it is done" and, with no
`{{bookedTime}}`, took the time from her read-back, so that call would have sent a "booked"
WhatsApp and email with an invented time. Now `{{bookedTime}}` (from the booking tool's reply) is
the only proof of a booking and the only source of its time. Prospect agreed + no `{{bookedTime}}`
= bookingFailed with the TIMES TO FOLLOW message, even when Tanya spoke as if it were booked.
Sample times, names and pain phrases removed from the PCA. Depends on the platform saving
prospectTime as bookedTime (PLATFORM_SETUP section 4): if that mapping is missing, every booked
call is reported as bookingFailed.

Choices made while writing (change any of them on request):
- **Website or event leads** get B's shape with an honest first sentence ("You looked at
  VoiceOwl [lead context], so I wanted to reach you personally") instead of "I know you
  weren't expecting my call", which would be untrue for them.
- **Voicemail:** no message, hang up (section 6). The retry is the platform's job.
- **Product facts** are kept to what the sample calls already said (calls new leads within
  a minute, in their language, books the meeting, many languages). The 135+ languages and
  the other website figures stay out until sales approves them (item 5).
- **No recording notice** in the prompt (item 10 still open).
- **Callback:** Tanya says "I'll make a note to call you then"; the PCA captures
  callbackTime. Re-dialling is the platform's job (item 8).
- **Email (changed 2026-11-20):** never asked or confirmed; bookAppointment always uses {{email}}. If
  the prospect wants another address, Tanya notes it and books as usual.
- **After-call messages (2026-11-20):** the PCA writes whatsappMessage, emailSubject and
  emailMessage for three cases: booked, times to follow, information asked for. All "none"
  otherwise.

Check on the platform before the first test call:
1. **Tool schemas must match the prompt key for key** (TOOL_CALLING.md rule 7).
   getAvailableSlots: preferredDay, preferredTime (timezone added by the platform); the Result
   is a toolResponse with up to two options (words + startTime). bookAppointment: startTime,
   appointmentNotes; the Result is a toolResponse, booked or not, with new options when not. If the tools you built use other
   names or keys, tell me and I'll change the prompt to match.
2. **Variables injected (2026-11-20):** fname, company, industry, priorContext, defaultLanguage.
   Not Available when unknown. The platform adds timezone, email, fname, lname and company to the
   tool requests itself (PLATFORM_SETUP.md).
3. **First message:** "Hi {{fname}}, it's Tanya from VoiceOwl.", played after the
   prospect says hello, in {{defaultLanguage}}.
4. **Dates:** done 2026-11-20. The model passes a day as a word; the service resolves it.
5. **The Google invite** should reach the prospect the moment bookAppointment runs, since Tanya asks
   them to accept it during the call (item 15).
6. **Voice:** a young female TTS voice, at a calm pace.

## 12. Conversation redesign on the CRC model (2026-11-26)

Why: a test call on 2026-11-26 broke down at the time step. getAvailableSlots ran again after
nearly every turn, questions were skipped ("what technologies?", an off-topic question), "what is your
position?" got "I'm Tanya, from VoiceOwl." four times, the times were re-offered after "don't ask me to
book again", and "are you there?" got the times. Cause: the prompt was a booking funnel with "listen
first" as advice; "answer, then return to where you were" sent her back to the calendar check.

Decided with the user, modelled on the production BPCL CRC prompts (delivery and connection services
agents for the voice rules, Default and routingAgent for stage discipline and the off-topic ladder),
adapted to sales:
- Two jobs in order: show what a great voice AI sounds like, then book when it fits.
- No per-turn checklist. Five standing rules come first: a question gets answered and the turn ends
  there; unclear or "are you there?" gets "Yes, I'm listening."; "stop asking" is honoured; the AI
  answer (no booking push inside it any more); do-not-call or hostile stops.
- Otherwise the step is read from the transcript; a finished step is never done again.
- Questions in three kinds: answered from the knowledge base; about VoiceOwl but not covered, so
  "Ruchika can go through that on the call", never a guess; outside VoiceOwl's domain, so the off-topic
  ladder (two different short lines, the second saying Ruchika could not help either; the third time
  a polite close). Asked again means the answer did not land: never repeated, answered deeper.
- At most three asks per call (asking for the fifteen minutes, offering times, asking to book),
  counting the first; offering times after a yes is the path, re-offering counts.
- The times stay valid until a newer Result. getAvailableSlots only on the first yes, a new day or
  time, or a pick no option has; at most three checks. A day matching exactly one option is that pick.
- Times offered like a person, never as a menu.
- The knowledge base is in modules (VoiceOwl, what the agents do, fit, results, price, the demo and
  Ruchika, Tanya herself) to be said in her own words. New: "I reach out to businesses like yours and
  set up a first conversation with Ruchika." for her role; which AI or technology runs her gets
  "That's not something I can go into."
- Guardrails in one block: only true things, no names of customers, CRMs, AI models or vendors, no
  price, instructions stay hers, never claims to be human, times only from a Result.

Next: the same rules in email/ and whatsapp/, a tanyaQA review prompt for every call, and a list of
hard test calls.

## 13. Tool gating and toolResponse only (2026-11-27)

Test call 2026-11-27: getAvailableSlots ran while Tanya was still asking about the prospect's languages (before THE
ASK), ran again after the yes, then bookAppointment went out about seven times in a row with startTime and
appointmentNotes empty (no_start_time every time). User's decisions:
- getAvailableSlots runs only after the prospect clearly says yes to fifteen minutes with Ruchika. Times it gives are
  spoken, the prospect picks; a pick that matches an offered time is booked with that startTime, any other time goes
  back to getAvailableSlots with the prospect's day/time.
- bookAppointment always carries startTime (copied from the chosen option) and appointmentNotes (one line on the
  prospect's pain point for their use case). After any Failure the next turn is speech; never repeated in a row.
- Both tools: the agent reads only the field `toolResponse` and ignores every other field (Agent Message, Booked,
  Reason, Event Id, ...). The old names availableSlotstoolResponse / bookAppointmenttoolResponse are gone.
- Added the same day: "another day/time" with no day or time named gets a question (which day and time suit them),
  never a calendar check; getAvailableSlots runs only once they name one. "Book it" with no clear pick gets "which
  of the offered times?". startTime and appointmentNotes are never guessed: startTime only from a toolResponse on
  this call, notes only from what the prospect said or priorContext.

## 14. Language switching from the prompt only (2026-11-27)

Stack: Sarvam ASR (auto mode), Gemini 3.1 Flash Lite, ElevenLabs v4 Turbo. The platform cannot pass a per-turn
language code for now, so the prompt carries it. Test call: Hindi questions after ten English turns got English
replies, the KB line "She likes to meet every new customer herself" was copied in English, and the goodbye stayed
English. Added: the script of the prospect's words decides the language (Devanagari Hinglish = Hindi); an explicit
"speak X" request holds until they ask for another; quoted lines and KB facts are never copied in English; the
preToolMessage goodbye follows the same rule; and a LAST CHECK — LANGUAGE line at the very end of the prompt, closest
to generation. Not faults (user, same day): "five legs" heard as five lakh; an ask after an off-topic answer.

## 15. Voicemail, machines and call screening (2026-11-27)

From a voicemail reference prompt the user shared (a separate IVR agent; the file was not kept in the repo), only the
detection ideas were taken. The PCA reads network announcements and call screening with no person after them as
voicemail. New VOICEMAIL OR MACHINE — HIGHEST PRIORITY block at the top of default.txt, checked every turn:
signs judged by meaning in any language (voicemail greetings, phone network announcements such as switched off / not
reachable / busy / not in service, written as English meanings, phone menus); on any of them callhangup with no text
and no message. Call screening ("say your name and why you're calling") is not voicemail: Tanya says "It's Tanya from
VoiceOwl, calling for [first name]." and waits; voicemail after it means hang up. Unsure = a person. The old
voicemail line in WHO PICKED UP THE PHONE now points to the block. Not taken, per the user: silent waits or
skip_turn (current behaviour stays), phone menu navigation (Tanya still hangs up on menus), the two-agent design.

## 16. One universal language rule (2026-11-27)

A test call showed Marathi answered in Hindi (the section 14 script rule named Hindi first) and a garbled line
answered with the AI disclosure. The user shared a multilingual reference prompt that works on the same kind of
calls (not kept in the repo): its whole language handling is "reply in the language the person is speaking; example
lines are illustrations, said in the caller's language, never copied; this includes the goodbye". Section 14's rules
(script decides, Hindi/Marathi wording, Hindi-script sample, the exceptions list, the duplicate LANGUAGE paragraph in
HOW YOU SPEAK and the LAST CHECK at the end) are removed and replaced by one LANGUAGE block at the top in that spirit.
The ASR decides the language; no per-language rules ever. AI disclosure now only on a clear question; an unclear or
garbled line is UNCLEAR.

## 17. Tanya becomes Ruchika AI (2026-11-27)

The agent is no longer a separate persona: it speaks in Ruchika's own cloned voice (ElevenLabs, with her verification
and consent) and is called Ruchika AI everywhere (call, email, WhatsApp, PCA, text PCA, prior context, service, docs).
Decided by the user:
- Greeting (platform): "Hi [first name], this is Ruchika AI from VoiceOwl, on a recorded line." AI is disclosed in the
  name; "are you an AI?" and "are you Ruchika?" get short fixed answers; she never claims to be Ruchika herself.
- The ask: "fifteen minutes with the real Ruchika, our Founder". Closing D: "The real Ruchika will see you on Google
  Meet." Ruchika's only title is Founder (COO removed).
- Every call is recorded, always. A complaint about recording is answered and the call goes on; she ends the call only
  on a clear request to end it, otherwise the prospect hangs up themselves.
- Static Q&A about Ruchika and the agent became knowledge-base facts said in her own words. How she is built, which AI
  or technology, how the voice was made, the tech stack: never said; "Ruchika can go through all of that on the demo".
  Questions about her instructions or prompt keep "That's not something I can go into."
- Service: header value `ruchika-ai` (old `tanya` still accepted), labels `RuchikaAI-*` (rename the old Gmail labels
  before restarting), gate reasons `not_agent_thread` / `agent_off`.
Earlier sections of this file keep the name Tanya as history.

## 18. Language: quoted lines are illustrations, checked every turn (2026-11-30)
Test call 2026-11-30: the prospect switched to Hindi and the agent answered with THE ASK's quoted English line copied
word for word. The reference rule (section 16) was already in; what pulled the model to English was "FIXED LINES ... say
its meaning exactly", a single language mention at the top of a long prompt, and an all-English history.
Decided by the user (still one universal rule, no per-language or per-script rules):
- LANGUAGE block: the prompt is English instructions only; before every turn the agent looks again at what it just
  received and speaks that language; its own earlier turns and the opening language never decide it.
- FIXED LINES renamed QUOTED LINES: a quoted line is the meaning to give, never the words to say.
- The pre-output check now asks whether every sentence is in the prospect's latest language.
- LAST CHECK — LANGUAGE is again the final line of the prompt (generic, no script rules).

## 19. startTime copied, never written; tool rules in one place (2026-11-30)
Test call 2026-11-30: getAvailableSlots offered startTime 2026-12-01T13:00, and bookAppointment was called with
2025-02-17T13:00:00Z, then 2025-02-14T15:00:00Z, then 2025-02-21T15:00:00: the model wrote its own dates (year from its
training, seconds and Z added) instead of copying. The service rejected them as not_offered and offered the times nearest
to now, so the loop went on; bookAppointment ran a third time, and getAvailableSlots got "tomorrow, afternoon" that the
prospect never said (their 2 to 5 PM peak hours). Decided by the user: keep the service and the startTime format as they
are, and fix it in the prompt, removing as well as adding. Done:
- BOOKING TOOLS (line 1) is now the one place for the tool rules: toolResponse only, the call alone, YOU DO NOT KNOW
  TODAY'S DATE OR THE YEAR, STARTTIME IS COPIED NEVER WRITTEN, both values, one call then talk, TWO BOOKING FAILURES
  END THE BOOKING, times stay valid.
- Removed the repeats from TOOLS (READ ONLY toolResponse, THE TOOL CALL IS THE ACTION, EVERY OUTPUT IS EITHER,
  INVOKE SILENTLY, ONLY THE LATEST RESULT) and THE BOOKING (YOU NEVER GUESS A BOOKING VALUE); they point to line 1.
- THE BOOKING: the first Failure offers its times; WHEN BOOKING FAILS TWICE sends the link and closes, with no third call.
- getAvailableSlots parameters only for a day or time named for the demo itself; their own busy or peak hours never are.
- The pre-output check asks whether startTime is identical, character for character, and whether booking already
  failed twice.
- The startTime description in the platform tool was left as it is (the user's call).

## 20. Calendar only after a full ask, "not available" params, no closing on an answer (2026-11-30)
Test call 2026-11-30 (startTime now copied correctly, demo booked): getAvailableSlots ran on "That's exactly what I
want", said about the value line while the ask was cut off ("Would it make..."), then twice more in a row with
today/tomorrow afternoon the prospect never said; the prospect then asked "what for?". An offered one o'clock was
re-checked twice before booking. After the booking, a WhatsApp question got an answer with CLOSING LINE D attached as
text, then the same line again in callhangup's preToolMessage (heard twice). Decided by the user, done in the prompt:
- Calendar gate (line 1), one general rule: getAvailableSlots only after the agent clearly asked for the meeting with
  Ruchika and the prospect answered that question with a clear yes. NO TOOL CALL WITHOUT THE PROSPECT'S ANSWER in TOOLS
  was removed (merged into line 1). Speech cut-off is being fixed on the platform, so the prompt has no cut-off rule.
- preferredDay/preferredTime are required on the platform, so an unnamed value is sent as "not available" (the service's
  clean() treats it as absent); never a guessed value or their own busy hours.
- After "nothing is free" the agent asks the prospect; it never re-checks with a day it chose.
- AN OFFERED TIME IS BOOKED, NEVER CHECKED AGAIN.
- Answers never end the call or carry a goodbye; the agent stays in the conversation while they are curious, before
  and after the booking. The Success turn ends by asking if there is anything they'd like to know before the demo.
- CLOSING: close only when they are done; the goodbye is said once, only in preToolMessage.
Knowledge base (user's decision): the agent said VoiceOwl provides WhatsApp services, which the knowledge base does not
state. Anything not in the knowledge base is never confirmed or denied; Ruchika covers it on the demo (ANSWERING
QUESTIONS, TWO, the knowledge base header and the pre-output check). Rules are written for every kind of prospect and
conversation, never around one transcript.

## 21. Google Calendar's own dateTime form; THE ASK in her own words (2026-11-30)
Test call 2026-11-30: three bookAppointment calls carried a self-written date (2025-02-17T17:30:00, 2025-11-25T16:45:00Z,
2024-11-20T16:30:00Z) while the hour and minute were right; the fourth copied 2026-11-30T16:30 and booked. The
English-after-Hindi turn was again THE ASK's quoted English line copied.
Decided by the user: keep a real date-time as startTime (no opaque slot code), and use Google Calendar's own format.
- startTime is now `YYYY-MM-DDTHH:MM:SS` in the prospect's local time (Google's `dateTime` with no offset; the service
  still accepts it without seconds). events.insert sends `start/end: { dateTime, timeZone: <prospect IANA> }` and Google
  converts it for Ruchika's IST calendar (was: the service converted to UTC itself). freeBusy still answers in UTC, so the
  free-slot check still converts the startTime to a moment first. `Z` or an offset is still refused.
- THE ASK is no longer a quoted English line: one sentence tying their problem to what VoiceOwl builds and one clear
  question about fifteen minutes with the real Ruchika, in her own words and the prospect's language.
Note: the format change does not by itself stop the model writing its own date; the prompt rule STARTTIME IS COPIED,
NEVER WRITTEN stays the guard, and the service refuses any startTime that is not a free slot.

## 22. After the booking: confirmation and a short, warm wrap-up (2026-11-30)
Test call 2026-11-30: tools and language worked, but after the Success toolResponse the agent went straight to CLOSING
LINE D and hung up. Designed with the user from a customer-experience view (certainty, no worry, control, warm exit):
- The turn after Success is always THE BOOKING CONFIRMATION, speech, never callhangup: "All set, your call with Ruchika
  is booked for [day and time], on Google Meet. The invite and all the details are on your email and WhatsApp. Is there
  anything you'd like to know, or anything specific you'd like Ruchika to cover?" (may run to four short sentences).
- AFTER THE BOOKING CONFIRMATION: a topic for Ruchika gets "I'll make sure Ruchika knows..." (the PCA summary carries it
  to her; confirmed by the user); a new time is suggested from the invite (the booking calendar is Ruchika's); a
  colleague is added by forwarding the invite; a missing email is sorted on WhatsApp; "anything else" at most once; no
  pitching; a goodbye closes at once.
- CLOSING LINE D: "Thank you for your time, [first name]. Ruchika's looking forward to it. Have a great day." (the
  thank-you is said once, at the end). Silence after a booking closes with D.
- PCA summary now includes anything they asked Ruchika to cover.

## 23. No lines to read: every spoken line is a direction (2026-11-30)
Decided by the user: the prompt gives the agent context, never exact lines, so it can speak naturally in any language.
Every quoted agent line (about fifty: call screening, instructions, listening, AI answers, greeting fallback,
receptionist, wrong number, openers, thirty-second ask, value line, objections, stops, calendar, booking confirmation and
after-booking replies, booking failure, links, silence, closing lines A to D) is now a direction: what she says, the
facts it must carry and why, in her own words and the language of the prospect's latest words. QUOTED LINES became YOUR
OWN WORDS. Quotes remain only for examples of what a prospect might say, styles to avoid, and English notes for
appointmentNotes. Closing lines A to D are now short goodbyes described by content.

## 24. One demo per call (2026-11-30)
Test call 2026-11-30: after a successful booking, the prospect said they wanted to see the demo for another industry;
the agent read it as a new booking and ran getAvailableSlots and bookAppointment again (with self-written dates, refused
by the service). Decided by the user: prompt only, no service change.
- ONE DEMO PER CALL (line 1): after a bookAppointment Success, neither calendar tool runs again on the call; anything
  about a demo, meeting, something to see or a time is about the booked demo (AFTER THE BOOKING CONFIRMATION).
- STEP TWO: once booked, THE ASK, THE TIME and THE BOOKING are done for the rest of the call.
- WHEN THE CALENDAR IS CHECKED and THREE ASKS: only while nothing is booked.
- AFTER THE BOOKING CONFIRMATION: decide what they mean each turn; wanting to see something (an industry, a use case, a
  language) is a topic for Ruchika; no tool except callhangup.
- Pre-output check: a booking tool after a Success never goes out.
Not done (user's call): a service guard against duplicate bookings, and a time-of-day based offer when the startTime
date is unusable.

## 25. One short language block; preToolMessage is the one field she speaks (2026-12-04)
Ported from ivrs_commercial (COMM-LANG-03/04, CHANNELS.md). The platform gives the ASR `{{defaultLanguage}}` as its
language hint and plays the first message in it, so the prompt no longer names `{{defaultLanguage}}`, and drops "decided
again every turn", "your own earlier turns never decide it", "Instruction Language: English" and the long LAST CHECK.
- LANGUAGE — HIGHEST PRIORITY (line 6): speak the person's language in its own script, in text and preToolMessage; a
  requested language holds until they ask for another; English only to an English speaker; every direction and fact is
  a meaning, translated, never transliterated. Sections 14, 16 and 18 are history.
- Live issue across agents: the closing line sometimes went out in English in preToolMessage, because preToolMessage
  sat beside English-only parameters. Line 6 and LAST CHECK now say preToolMessage is her own voice, in the person's
  language, the goodbye included; only preferredDay, preferredTime, startTime and appointmentNotes are English.
- `{{defaultLanguage}}` stays a contact column for the platform (first message, ASR hint), not a prompt variable.
- pca.txt: the WhatsApp and email go out in the language the prospect asked for, if they asked for one; otherwise the
  language they spoke most; English when nobody spoke or it is unclear.

## 26. What VoiceOwl does, by industry: {{industryPitch}} (2026-12-07)
Decided by the user: the "what do you do" answer fits the prospect's industry, and a finance prospect never hears the
retail use case. The agent sees only its own industry's line, so it cannot mix them (APPT-IND-01).
- industry_pitch.json: one entry per industry, with `names` (the sheet values it matches) and `industryPitch` (a meaning,
  "Agents can…", never a line to read). Banking and lending, insurance (the user's Insurance and Renewals lines merged),
  subscriptions (Renewals), retail, e-commerce, from the user's lines; real estate, education, healthcare, automotive,
  travel and hospitality, logistics added from what the agents already do. Matched at upload time (PLATFORM_SETUP.md),
  never by the agent; no match is Not Available.
- Prompt: `{{industryPitch}}` in YOUR DATA FOR THIS CALL and in the KNOWLEDGE BASE (FOR THEIR INDUSTRY): answered from
  first, one or two parts that fit, never as work done for a named company or others in their industry; absent means the
  general facts and no made-up use case. THE ASK ties their problem to the part that fits; IF NONE OF THE THREE FITS and
  NOT INTERESTED (not relevant) ask about the one part most likely for their business.
- The opener and THE VALUE LINE stay general.

## 27. She says less; WHY VOICE AI in the knowledge base (2026-12-07)
Team feedback: Ruchika AI speaks too much for a cold call. Cause: SHORT TURNS was there, but the opener and the value
line packed three things each, the value line and booking confirmation were allowed four sentences, REACT LIKE A PERSON,
EMPATHY ONCE and THEIR PROBLEM each added a comment sentence before the question, "go deeper / more depth" pushed long
answers, and the pre-output check never checked length. Decided by the user (APPT-SHORT-01):
- SHORT TURNS: most turns one short sentence, or one sentence and one short question; two sentences only to answer a
  question; no exceptions. YOU HAVE TWO JOBS: a great voice AI says less than the person it talks to.
- Opener and THE VALUE LINE: one short sentence and one short question each. THE BOOKING CONFIRMATION: one sentence
  (booked, when, Google Meet, invite on email and WhatsApp) and one question (anything for Ruchika to cover).
- Reacting and empathy go inside the answer or question, never a sentence of their own.
- ANSWERING QUESTIONS ONE, ASKED AGAIN and FOR THEIR INDUSTRY: one fact that fits (two at most), then stop; the next
  only if they ask.
- Pre-output check asks the length.
- KNOWLEDGE BASE: WHY VOICE AI (urgent calls, no wait, own language, peaks without hiring, logged in their systems,
  people free for calls that need a person, voice vs chat bots). Facts approved by the user.

## 28. startTime is the HH:MM of the chosen option; the service remembers the offer (2026-12-08)
The third time the model wrote startTime itself: sections 19 and 21 (a year from its training, `Z` added, hour right),
and now `18:00` with no date. Every time the hour was right and the date was not: the model rebuilds the value from the
time it spoke and agreed with the prospect, not from the toolResponse, so more copy rules in the prompt could not fix it.
`18:00` is also the HH:MM form the prompt gives for preferredTime. The platform keeps the full toolResponse in context
(confirmed by the user), so the value was there to copy. Decided by the user: the agent passes only the time of day it
offered, in the form it already gets right; the service keeps the dates. The parameter is still named startTime.
- getAvailableSlots also gets `email` from the platform. Every toolResponse that offers times (getAvailableSlots and the
  failed bookAppointment replies) is remembered per email as moments, for `OFFER_TTL_MINUTES` (60); a newer offer
  replaces the older one. In memory only: a restart forgets them, and the next booking answers with fresh options.
- The toolResponse shows `startTime HH:MM` (e.g. `startTime 16:00`), no date. Two offered times never share an HH:MM
  (pickTwo and the nearest-two picks skip a second time with the same time of day), so an HH:MM names one option.
- bookAppointment accepts startTime ONLY as `HH:MM` (decided by the user the same day: one form, nothing more; the
  first build also read `4 PM` or a date-time by its time of day, removed). Any other form books nothing (`bad_format`,
  the offer again); an HH:MM not offered is `not_offered`; a taken one `slot_taken` with new options; with no offer
  remembered nothing books, even a full free date-time.
- Prompt: STARTTIME IS COPIED, NEVER WRITTEN became STARTTIME IS THE TIME THEY CHOSE, AS HH:MM (line 1); THE BOOKING,
  the failure path, the tool list and the pre-output check point to it; every "copied character for character" is gone.
- Platform to do: add `email` (from the contact) to getAvailableSlots' body; change bookAppointment's startTime
  description to "Only the HH:MM of the option the prospect chose (two-digit hour on a twenty-four-hour clock, a colon, two-digit minutes), nothing else.".
- No sample time in the prompt or in a Failure reply: HH:MM is described in words (two-digit hour on a twenty-four-hour
  clock, a colon, two-digit minutes), since the agent once copied example times.
- default/default.txt keeps the {{placeholders}} (what ships); default/default_test.txt is the same prompt with the test
  values filled in (Vijay, Brightloans Financial Services, Lending), for test calls. Change default.txt, then refill the test copy.
- Tests (`node test.mjs`, mock calendar): the offered HH:MM books its day; the live failure forms (`2025-02-17T..:..:00Z`,
  `HH:MM:00`, `4 PM`, `9:15`) are bad_format with the offer again; a lost offer gets fresh options that then book.

## 29. Link-only version while the calendar integration is built (2026-12-09)
Booking on Ruchika's calendar during the call is not working yet, and the team needs time to build it. Decided by the
user: for now Ruchika AI only holds the conversation and, on a yes to THE ASK, says she is sending a link to book.
The calendar version (`default/`, `pca/`) is untouched; the link-only version lives in `link_only/` (see its README).
- Folder: `link_only/` inside appointment_agent (user's choice), with default/default.txt, default/default_test.txt
  (same test values), pca/pca.txt.
- No time on the call: she never asks for, offers or confirms a day or time; a time they name can be picked on the
  link if free; the PCA notes it in the summary only (no new field).
- The link goes on WhatsApp and email (both), written by the PCA, booking link https://calendar.app.google/QPAsAjq8fW6FPv9o6.
- Prompt: written fresh and short (user, same day: the first version, edited down from the calendar prompt, kept
  hinting at a calendar that is not there). It describes only this call: talk about voice AI and its benefits, ask for
  fifteen minutes with Ruchika, and on a yes say the calendar link comes on WhatsApp and email right after the call.
  Kept from the calendar version: persona, language, short turns, opener, knowledge base facts, objections (busy, later
  and send-me-an-email now offer the calendar link), voicemail, goodbye only in callhangup's preToolMessage.
- PCA: also written fresh and short (same day). Same JSON fields; no bookedTime/meetLink; callResult booked/bookingFailed replaced by linkSent (priority doNotCall > linkSent >
  callbackLater ...); one LINK SENT message plus the unchanged CALLBACK LATER message.
- Messages, same day (user): one short English body for both `booked` and `callbackLater`, only the subject differs; the
  "as promised" and "invite comes to your email" lines are gone. callResult `linkSent` renamed back to `booked` (= said
  yes, link sent); `bookingFailed` unused; a no stays `notInterested`. WhatsApp after a call needs a Meta-approved
  template, so the PCA no longer writes whatsappMessage/emailSubject/emailMessage: it writes `personalline` (one English
  sentence, always filled for booked/callbackLater, with a fixed default) and the platform fills the email and the
  WhatsApp template. Exact templates in link_only/README.md.
- Email writer, same day (user): every email is now written by an LLM step (link_only/email_gen/email_gen.txt, modelled on
  the user's refemailgen.txt) from the PCA fields and the contact, saved with updateContact as emailSubject/emailMessage.
  Cases by callResult: BOOKED and CALLBACK (thanks, personal line, booking link), NO (thanks, industry line, link;
  doNotCall adds "no more calls"), MISSED (couldn't connect, industry line, link), wrongNumber = none. Subjects fixed
  as before; English; under 80 words; signed "Ruchika AI, VoiceOwl". Not carried over from the reference: the 500K
  offer, the video link, "COO", the industry theme table (industryPitch does that job).
- Busy calls skip the PCA and go straight to email (user): second writer link_only/email_gen/email_gen_missed.txt,
  contact fields only, always the "Sorry we missed you" email. Every other call: call → PCA → condition node →
  email_gen.txt (which keeps MISSED for gatekeeper, voicemail and disconnected).
- Missed-call email is FIXED text (user, same day; the WhatsApp template is already submitted): email and WhatsApp
  word for word the same, only fname filled, no industry or personal line. Applies to email_gen_missed.txt and to the
  MISSED case in email_gen.txt.
- Both email writers rewritten in the reference prompt's style (user, same day): each email shown as plain lines to
  copy, nothing generated. email_gen.txt: A (booked, callbackLater) uses the PCA's personalline as given, B
  (notInterested, doNotCall) and C (missed) are fixed; inputs only fname, callResult, personalline. The earlier
  colleague sentence and doNotCall "no more calls" line are gone, so every email equals its WhatsApp text.

## 30. Calendar version rebuilt on the link-only prompt (2026-12-17)
The calendar integration now works as designed (user). `default/default.txt` is rewritten on top of
`link_only/default/default.txt`, so it carries every link-only change (ONE STEP THEN WAIT, ONLY WHAT THEY SAID,
Ruchika AI Avatar, Hinglish rule, priorContext first sentence, problem question from the note/industryPitch/industry,
KB-only answers, how-we-got-your-number, short knowledge base). Only the yes to THE ASK differs: THE TIME and THE BOOKING
use getAvailableSlots and bookAppointment, with one short BOOKING block for the tool rules.
- bookAppointment takes startTime (HH:MM of the chosen option) and appointmentNotes (one English line: their problem in
  their words, any colleague, anything for Ruchika to cover, a request for another invite email; the need from
  priorContext when they gave none; else "none"). The service writes the notes into the event description.
  getAvailableSlots keeps preferredDay and preferredTime ("not available" when unnamed). On a yes she checks at once and
  offers the earliest times, as the old calendar prompt did.
- When booking cannot finish (second bookAppointment Failure, calendar or booking error, three checks with no time),
  she says the calendar link comes on WhatsApp and email right after the call, as in link_only.
- `pca/pca.txt` rewritten on the link_only PCA: same fields plus `bookingFailed`; {{bookedTime}} stays the only proof of
  a booking; no whatsappMessage/emailSubject/emailMessage any more, only `personalline` (booked, bookingFailed,
  callbackLater) for the Meta templates. bookingFailed takes the calendar-link template. A "your call is booked"
  template does not exist yet (open).
- 2026-12-17 (user): the PCA also takes `{{meetLink}}` and returns a `meetLink` field: the link copied exactly when
  callResult is "booked", else "none". `{{bookedTime}}` stays the only proof of a booking. Note: the platform's
  bookAppointment currently answers before Google attaches the Meet link (about 3 s after insert), so `meetLink` comes
  back Not Available although the event has one; the platform team is fixing the wait.

## 31. Language block rebuilt on the BPCL one (2026-12-24)

- Seen on a live call that day: the prospect spoke full English sentences, and after the second getAvailableSlots reply
  she answered in Hinglish and stayed in it to the end. The live prompt was the same as the repo's.
- Likely cause: the old block leaned towards Hindi (any Hindi word meant Hinglish, a long Hindi-only paragraph, Hinglish
  again in LAST CHECK).
- Now, in `default/default.txt` and `default_test.txt`: LANGUAGE is the first block. The last full sentence the prospect
  spoke decides the language, also right after a toolResponse; a word or two never changes it; a language they ask for
  holds until they ask for another.
- The Hinglish paragraph is replaced by one principle and one test for every Indian language (BPCL SPEAK-01): the
  sentence in their language, the words of the business in English. English words stay in English letters, as before.
- Untested live.

## 32. Link-only version retired (2026-12-24)

- Booking on the call works on the platform, so the user retired `link_only/`. Its call prompt, PCA and README are
  deleted (last in git at 0bfa135). `default/` and `pca/` are the only call agent.
- Still used, so moved: `email_gen/` (with the message table in its README), the WhatsApp template screens to
  `whatsapp/templates/`, and PRIOR_CONTEXT_GUIDE.md to `prior_context/`. Sections 29 to 31 name the old paths.
- Open: no "your call is booked" message exists for callResult "booked".

## 33. The toolResponse decides the booking step; one short closing line (2026-12-24)

- Seen on a live call: after a Success she asked for topics, the prospect said "No, nothing", and she invoked
  bookAppointment again with the goodbye in its preToolMessage, then callhangup with the same goodbye.
- User's rule: a clear yes to a time, one bookAppointment call, then only its toolResponse decides what happens next.
  Success: booked, never booked again. Failure: do what it says. "Already told them it is booked" also ends the booking
  tools, since the logged chat history shows only her words, not the earlier tool reply.
- The closing line lives only in callhangup's preToolMessage: one short sentence, once. CLOSING LINE D lost its "great
  day" wish.
- Platform, open: that call was booked but the PCA said bookingFailed, because `bookedTime` was empty. Save
  bookAppointment's `prospectTime` as `bookedTime`, and `meetLink`; remove preToolMessage from both calendar tools.
- Untested live.

## 34. PCA reads the platform's own variables: prospectTime and eventId (2026-12-24)

- The platform has no `bookedTime` variable, so every booked call came out as bookingFailed. The PCA now takes
  `{{prospectTime}}`, `{{eventId}}` and `{{meetLink}}`, the names bookAppointment returns.
- Booked when prospectTime or eventId is present; the time only from prospectTime. meetLink is optional (the platform
  returns Not Available for now, parked by the user); the meetLink output field stays.
- `toolResponse` is not used as proof: getAvailableSlots returns a field of the same name that also starts with Success.
- Replaces every `bookedTime` in earlier sections, and the `bookedTime` item in section 33.
- Same day (user): meetLink removed from the PCA completely, both the input and the output field, and from the variables to
  save. The prospect gets the Meet link in the Google invite.

## 35. Conversation rebuilt on the manager's cold-call scripts (2026-12-30, SCRIPT-01)

Source: "VoiceOwl cold-call scripts for India" (29 Dec 2026). Talk first, pitch second. Changed in default.txt and
default_test.txt; the LANGUAGE and BOOKING blocks are unchanged.

- Steps: HELLO (how is your day), BEING OPEN (not spoken before, AI agent, half a minute), THEIR WORK (one true fact, one
  question), THEIR ANSWER (their words, one more question), VOICE AI, THE ASK, then THE TIME and THE BOOKING as before.
- One prompt holds both scripts: new leads (founders, sales heads) and existing customers (CX, collections, operations).
  The role or need in priorContext decides; then industryPitch; otherwise new leads.
- She now says she is an AI agent on every call. This replaces "disclose only when asked".
- Objections: answer, ask for the meeting again, close after the second no. Price, AI and vendor answers carry the ask.
- BEING OPEN and VOICE AI may take two short sentences and a question (exception to section 27).
- Knowledge base: VoiceOwl looks after the whole customer relationship, including follow-ups, reminders, payments, support.
- Adapted: Riya stays Ruchika AI Avatar; {{specialist}} is Ruchika; {{personal_note}} and {{data_source}} come from
  priorContext; {{slot_1}} and {{slot_2}} come from getAvailableSlots after the yes, not inside the ask.
- Left out because she cannot do it: asking for an email (the invite goes to the one we hold), a WhatsApp reminder, a live
  transfer, removing a number during the call (she says they will not be called again).
- Greeting now ends with "How's your day going?" (prompt and PLATFORM_SETUP.md); it must also be set on the platform.
- Same day, second pass: existing customers get their own way in (good listener, a question about their customers); a request
  for a person or an unsupported language gets a human callback; closing line D wishes a good day.
- Open: PCA has no "referral" outcome. Attempts, calling hours and the TRAI checklist are for the campaign setup.
- Untested live.

## 36. The call prompt as an SOP (2026-12-30, APPT-SOP-01)

- New folder default_sop/ (default.txt with placeholders, default_test.txt with the test values), in the template of the
  BPCL CRC and commercial SOP prompts: persona, EVERY TURN, numbered rules, tools, what we know, lettered steps, facts, final
  check. Same behaviour as section 35, 18,905 characters instead of 26,995.
- Instructions only, by the user's decision: no exact lines from the manager's script, and no quoted lines for her to say.
- Steps: A who picked up, C the call, D time and booking, Q questions, O objections, Z ending. Each rule has one place; a
  failed call is fixed in the step that failed.
- default/ is unchanged and stays the fallback until the SOP version has done well on test calls. Fixes go in default_sop/.
- Same variables, same three tools, same PCA. Not tested on any call or model, not published.

## 37. Nine details brought back into the SOP (2026-12-31, APPT-SOP-02)

A side-by-side read of default/ and default_sop/ found nine details the SOP had dropped or weakened. Each is corrected in
the step it belongs to; no new rules.

- D3 and check 5: the booking is finished after a Success, or once she has told them it is booked.
- TOOLS: a goodbye or closing thank-you is only ever said in callhangup's preToolMessage.
- C1: asked who she is or why she is calling, she goes straight to being open.
- C6: offering times again after they turned some down counts towards the three asks.
- D3: another email they want the invite on goes into appointmentNotes.
- O4: if she has already asked for the meeting, she answers "are you an AI" without asking again.
- Rule 2: names are never translated, and when she is unsure of a word she uses the English one.
- D1 and D3: the platform adds their email and timezone, so she never asks for them.

Compared by reading only, not tested on calls.

LIVE since 2026-12-31: workflow v1.81, journey 1.107, prompt equal to default_sop/default.txt at git 9295769. The version
before it, v1.80 / journey 1.106, ran the 24 December default/default.txt (git d191627) and is the fallback on the platform.
