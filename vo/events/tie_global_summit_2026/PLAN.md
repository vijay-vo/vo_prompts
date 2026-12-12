# TiE Global Summit 2026, Indore: VoiceOwl booth plan

Status: started 2026-12-11. v1 of the booth agent is built: see [agent/README.md](agent/README.md).

## Status (updated 2026-12-11)

| Item | State |
|---|---|
| Research and plan (this file) | Done |
| Ideas: chosen, parked | Done (sections 3 and 4) |
| v1 agent prompt, Ruchika AI Avatar, inbound only, no variables | Done, reviewed once; not yet tested on the platform |
| PCA (lead details, languages, WhatsApp line) | Done; not yet tested |
| Greeting | Decided: "Hi, I'm Ruchika AI Avatar. Welcome to the VoiceOwl booth! What should I call you?" |
| WhatsApp template | Text final (agent/whatsapp_template.txt); Meta submission and approval pending (team) |
| Platform setup: inbound number, agent, PCA, WhatsApp send, lead sheet | Pending (team) |
| Test calls (Hindi, Hinglish, English, noise) | Pending |
| Standee and QR print, with the recording notice | Pending (team) |
| #8 live screen and #6 languages board | Pending; PCA now returns industry and defaultLanguage for it; the summary names the sector |
| #10 industry demos | Inside the prompt as WHAT AGENTS DO BY INDUSTRY, plus a one-line "show me" taste |
| #1 full role-play demo | Not in v1 |
| #11 Indore guide, #12 summit concierge | Not built: the agent sends these questions to the TiE help desk |
| #14 lucky draw | Prize and time not decided |
| #15 follow-up call | Opt-in open: the agent does not ask for it |
| #2 we call you (outbound) | Not in v1 |
| Entry (2026-12-12) | QR opens a VoiceOwl page: phone call, WhatsApp call or website, all inbound, no form |
| Positioning (2026-12-12) | AI Relationship Manager; omnichannel shown as call + WhatsApp; one memory per customer across channels and departments; compliance facts in the KB |
| Email capture (2026-12-12) | Asked once at the very end, never confirmed; PCA `email`; WhatsApp confirm-your-email message later |
This file records what we decided, what we parked for later, what is still open, and new ideas to discuss.

---

## 1. The event

| | |
|---|---|
| Event | TiE Global Summit 2026 (TGS), 11th edition, hosted by TiE Indore |
| Dates | 13 to 15 December 2026. **The main days for us are 14 and 15 December.** 13 Dec is arrivals, the inauguration and the gala. |
| Venue | Brilliant Convention Centre, Indore, Madhya Pradesh |
| Expected crowd (organiser numbers) | 2,000+ delegates, 500+ startups, 75+ investors, 200+ exhibitors, 50+ speakers, people from 20+ countries, 60+ TiE chapters |
| Who attends | Founders, VCs, corporate leaders, policymakers, international delegations, students |
| Themes | Applied AI and Agentic Intelligence (listed first), Climate and Clean Energy, Digital Infrastructure, Manufacturing, Health and Biotech, The Rise of New India |
| 14 Dec focus | Global entrepreneurship, VC, AI, mentoring, women entrepreneurs, scaling |
| 15 Dec focus | Consumer businesses, digital infrastructure, aerospace, cross-border capital, EV, healthcare, industrial collaboration |
| Programmes | TGS100 (100 startups showcased to investors), TiE Global Village and Expo, 1-to-1 matchmaking lounges, TiE Women Global Pitch, TiE University, BUILD 2036 AI hackathon (with Hack2skill) |
| Language | Sessions are likely in English. Hallway talk in Indore is Hindi and Hinglish. The local dialect is Malwi. |

Notes:
- These figures come from a syndicated press release (Outlook Business, 28 Nov 2026) and a third-party event guide (Causo Hub). They are the organisers' targets, not verified numbers.
- Speakers named in the press release include Amitabh Kant, Ronnie Screwvala, Alok Bansal, Dinesh Agrawal, T.V. Mohandas Pai and Vivek Wadhwa.

**What this means for us:** most visitors are founders and business owners who handle customer calls, sales calls or support. They do not ask "what is voice AI?" They ask **"can it work for MY business, in MY language?"** Every experience at the booth should answer that question in about 60 seconds.

---

## 2. What we have

- **Booth:** yes.
- **People at the booth:** all three founders, Ruchika, Vivek and Piyush.
- **Channels:** inbound phone number, outbound calling and the web agent. All three are available.
- **Client names:** we show **industry names only**, never client names. For example, "a national LPG company", never "BPCL".

---

## 3. Decided: what we are building

The numbers match the idea list from our first discussion.

### Ideas chosen

| # | Idea | Short description |
|---|---|---|
| 1 | Your business, voiced in 60 seconds | The visitor says what their business does. The agent immediately becomes that business's agent and the visitor tries it. |
| 2 | We call you in 10 seconds | The visitor enters a number at the booth and their phone rings with our agent. Shows outbound. |
| 3 | Lead capture inside the conversation | The agent collects lead details naturally and scores the lead Hot, Warm or Cold. |
| 4 | Close with a follow-up | A summary and demo-booking link go out on WhatsApp and email after the call. |
| 6 | Language challenge: try to break it | Visitors switch languages mid-call. A board shows the languages spoken today. |
| 8 | Live screen at the booth | A big display shows live numbers: conversations, languages, industries, response time. |
| 10 | Industry demo menu | The visitor picks a sector and hears a short real-world flow. Industry names only. |
| 11 | Indore local guide | Food, places and getting around, as an icebreaker for outstation and foreign delegates. |
| 12 | Summit concierge | Questions like "What's next? Where is the AI panel?" answered from the official agenda. |
| 14 | Lucky draw | Every completed conversation enters a draw. |
| 15 | Next-week follow-up call | Visitors who opted in get a follow-up call from our agent the week after the summit. |

### 3.1 How the visitor experiences it (one flow, three doors)

One main agent handles #1, #3, #4, #6, #10, #11 and #12. Visitors reach it through three channels:

| Channel | Where | Best for |
|---|---|---|
| **Inbound number** | QR code and number on the standee, table cards, flyers and cards handed out around the venue | People who want to try it on their own phone, anywhere in the venue, not only at the booth |
| **Outbound call (#2)** | Tablet at the booth: the visitor types name and number and presses "Call me" | The wow moment: their phone rings in front of everyone |
| **Web agent** | Tablet or laptop at the booth with a headset | Noisy booth moments, people without signal, and a demo on the big screen |

A suggested call flow (to refine when we write the prompt):

1. **Greeting.** "Hi, I'm Ruchika AI Avatar. Welcome to the VoiceOwl booth! What should I call you?" (decided 2026-12-11). The recording notice is on the standee, not in the greeting.
2. **Name, company and role.** Asked naturally, not as a form.
3. **The hook: "What does your business do?"** Visitors may instead ask for a sector (#10), Indore tips (#11) or summit info (#12). The agent follows them.
4. **The demo (#1 or #10).** The agent becomes that business's agent. For example: "From now on I'm your clinic's receptionist. Go ahead, book an appointment." The visitor plays the customer for a short exchange.
5. **Step out of the role.** The agent asks: "That's how your customers would hear it. How many calls does your business get in a day? Where does it hurt most?" This is qualification for #3.
6. **Close (#4).** "I'll send you a summary of what your agent could do, and a link to book a proper demo with our team." The agent also asks: "Can we call you next week to follow up?" This is the opt-in for #15.
7. **Lucky draw (#14).** "You're in today's lucky draw."
8. **End the call.**

Throughout the call, the visitor can switch languages at any time (#6). The agent stays short and natural, with no long speeches.

### 3.2 Idea details

**#1 Your business, voiced in 60 seconds**
- Covers any business the visitor names, not only our 11 industries.
- The role-play is short: 3 to 5 turns. Then the agent steps out and talks about VoiceOwl.
- The agent never claims a real integration, such as "I've booked it in your system". It says this is a demo of how it would sound.

**#2 We call you in 10 seconds**
- A simple form on the booth tablet: name, number and a consent checkbox. Submitting it triggers an outbound call to the same main agent, which already knows the name.
- The tablet should show "Calling you now..." so the crowd watches the phone ring.

**#3 Lead capture and scoring**
- Fields: name, company, role, industry, city or country, daily call volume, main problem or use case, timeline, and visitor type.
- **Visitor type** (new idea, see 5.4): prospect client, investor, partner or reseller, job seeker, student, or press.
- Score:
  - **Hot:** has a real use case, real call volume and a near timeline.
  - **Warm:** interested, but the details are vague.
  - **Cold:** just curious.
- Scored by the PCA after the call, then written to a shared lead sheet the founders can see live.

**#4 Follow-up after the call**
- WhatsApp and email go out right after the call.
- Content: a thank-you, what their agent could do (from the PCA), and the demo-booking calendar link.
- Reuse the Ruchika AI link-only flow: `vo/sales/appointment_agent/link_only/` (email_gen and WhatsApp templates) and `vo/sales/appointment_agent/whatsapp/`.

**#6 Language challenge**
- Signage: "Talk to it in any language. Try to break it."
- The booth board or live screen shows the languages spoken today.
- **To verify:** the exact list of languages our STT and TTS handle well. We will promise only those on the signage.
- Malwi, the local dialect, would delight Indore visitors, but only if a test shows it works. See 5.7.

**#8 Live screen**
- Shows conversations today, languages used, top industries tried, average response time and a lead count. It never shows names or numbers.
- Data source: our own call logs DB and Grafana (the setup already used for agent monitoring).
- Can also feed the daily LinkedIn post (see 5.8).

**#10 Industry demo menu**
- Industries we already have pitches for, in `vo/sales/appointment_agent/industry_pitch.json`: banking and lending, insurance, subscriptions and telecom, retail, e-commerce and D2C, real estate, education, healthcare, automotive, travel and hospitality, logistics.
- Add **LPG and gas distribution (booking, delivery status, complaints)** described by industry only. This is our strongest real-world proof.
- Each demo is short: one realistic customer task, such as booking, order status, payment reminder or complaint.
- We never say a client name.

**#11 Indore local guide**
- Answers come **only from a fixed fact list we write**: famous food spots (Sarafa Bazaar night market, Chappan Dukan, poha-jalebi), nearby places to see, and getting around (airport, cabs). The agent must not invent timings or prices.
- To do: someone writes and checks this list before 13 Dec.

**#12 Summit concierge**
- Answers come **only from the official agenda** for 13 to 15 Dec: session times, halls, and our booth number.
- If something is not in the agenda, the agent points the visitor to the help desk or the app. It never guesses.
- To do: get the final agenda and venue map from the organisers or tieglobalsummit.org.

**#14 Lucky draw**
- One entry per phone number, for anyone who completes a conversation.
- Proposed draw: evening of 15 Dec at the booth, announced on LinkedIn. To decide: the prize and the exact time.
- Entry needs consent, which the recording notice on the standee covers.

**#15 Next-week follow-up call**
- **Only** for visitors who said yes to a follow-up during the call.
- Proposed window: 17 to 19 Dec.
- Reuse the link-only Ruchika AI agent with `priorContext`, for example: `Earlier contact with them. Met at the TiE Global Summit in Indore on 14 Dec, tried a clinic receptionist demo, 300 calls a day, wants appointment booking.` This fits the existing priorContext pattern (`vo/sales/appointment_agent/link_only/PRIOR_CONTEXT_GUIDE.md`).
- Hot leads are better handled by a founder in person.

---

## 3.3 v1 agent decisions (2026-12-11)

The first build is one conversation agent, Ruchika AI Avatar, in [agent/](agent/). Decided:
- Persona name: **Ruchika AI Avatar** (this agent only).
- **The v1 agent is inbound only**: visitors call our number, and the prompt and PCA are written for that. #2 (we call you) is not part of v1.
- The agent never asks for a phone number: the WhatsApp message goes to the caller's number.
- The agent captures first name, company and industry; the PCA returns them with role, visitor type, problem, summary and the WhatsApp personal line.
- **No lead score** in the PCA (replaces the Hot/Warm/Cold idea in #3).
- **The agent never asks for a follow-up call.** How #15 gets its opt-in is open (see section 12).
- #1 (the live role-play demo) is **not in v1**: we add it later after discussion.
- One WhatsApp template (Utility) with the name, the PCA's personal line and a "Book a demo" button with the calendar link: [agent/whatsapp_template.txt](agent/whatsapp_template.txt).
- Web agent: not in v1.

---

## 4. Parked for later (not now)

We are not working on these for this summit. We may pick them up later.

| # | Idea | Why it is interesting |
|---|---|---|
| 5 | Pitch to the AI investor | The agent plays a tough VC: a 60-second pitch, 2 to 3 hard questions, then a score. A perfect fit for 500 startups and TGS100. A strong candidate for the next startup event. |
| 7 | Human or bot? | Visitors guess which voice is AI. A fun queue warmer. |
| 9 | ROI calculator by voice | Calls, agents and salary give an estimated yearly saving. Part of it lives on inside #3, where we still ask for call volume. |
| 13 | "Welcome back" memory | The agent greets repeat callers by name and remembers their last demo. |

---

## 5. New ideas to discuss (not decided)

These came up while writing this plan. None is decided yet.

### 5.1 Meet Ruchika AI, then meet Ruchika
Our sales agent is already "Ruchika AI", and the real Ruchika is at the booth. That makes a natural story: "Talk to Ruchika AI on your phone, then shake hands with the real Ruchika." It works as a photo moment and a memorable line for LinkedIn.
- Question: should the booth agent also be Ruchika AI, or a separate event persona?
- An extra option, only with consent and if time allows: an AI voice clone of a founder (the ElevenLabs setup exists in `vo/sales/appointment_agent/elevenlabs/`).

### 5.2 Hot-lead alert to the founders' phones
When the PCA scores a lead **Hot**, a WhatsApp or Slack message goes to the founders within a minute. For example: "Hot lead: Name, Company, healthcare, 500 calls/day, wants booking. Tried the demo 2 minutes ago." A founder can then find that person while they are still near the booth. This could be the most valuable feature of the whole booth.

### 5.3 "Your agent blueprint" in the follow-up
Make the #4 message feel personal: their industry, 2 or 3 use cases the agent heard, the languages their customers speak, and the demo link. It works as a one-page "here is your future agent".

### 5.4 Route by visitor type
At TiE, not everyone is a buyer. Investors, partners and BPO owners, students, job seekers and press will all call. The agent tags the visitor type, and each type goes to a different founder or list:
- Investors: founders.
- Partners: sales.
- Talent: hiring.
- Press: marketing.

### 5.5 Reach beyond the booth
Print the QR code and number on small cards and hand them out in session halls, lounges and the expo. Anyone can call from their seat, so we reach far more than the ~2,000 delegates who pass our booth.

### 5.6 TiE founder offer
A time-limited offer for summit attendees, for example a free pilot or credits if they book a demo before 31 January. It gives urgency for conversion. Founders decide the offer.

### 5.7 Malwi moment
If the agent can say even a greeting or a line in Malwi or Indori Hindi, locals will love it and share it. We test first and use it only if it sounds right.

### 5.8 Daily LinkedIn post from the live numbers
An example post: "Day 1 at #TGS2026: 400+ conversations with our AI in 9 languages, top industries: healthcare, real estate, D2C." The numbers come from the #8 screen.

### 5.9 Hackathon and TGS100 tie-ins (probably for next time)
- BUILD 2036 hackathon: offer VoiceOwl credits or a "best voice agent" prize, which gives developer reach.
- TGS100 startups: a special offer for the 100 showcased startups.

Both probably need the organisers' approval, so they are likely too late for this edition.

### 5.10 Partner and reseller pitch
BPO and call-centre owners and IT system integrators in MP and Central India could resell or deploy VoiceOwl. The agent can mention a partner programme if the visitor type is "partner", but only if we have one.

---

## 6. What we already have to reuse

| Need | Existing asset |
|---|---|
| Industry demos (#10) | `vo/sales/appointment_agent/industry_pitch.json` (11 industries with name aliases and pitch lines) |
| Follow-up WhatsApp and email (#4) | `vo/sales/appointment_agent/link_only/email_gen/`, `vo/sales/appointment_agent/whatsapp/`, `vo/sales/appointment_agent/email/` |
| Demo booking link (#4) | The Google Calendar booking page used by Ruchika AI link-only |
| Post-call analysis and scoring (#3) | `vo/sales/appointment_agent/link_only/pca/` (base to extend with lead fields and score) |
| Follow-up call (#15) | `vo/sales/appointment_agent/link_only/default/` with priorContext |
| Multilingual behaviour (#6) | Language rules from our BPCL multilingual agents (industry described only, no client names) |
| Live numbers (#8) | Call logs DB and Grafana |

---

## 7. Booth plan (proposal, founders to confirm)

### Setup
- **Standee:** the QR code and number in large type, with "Talk to our AI. Any language. Try to break it."
- **Tablet 1:** the "Call me now" form (#2).
- **Tablet or laptop 2:** the web agent with a headset (for noise).
- **Big screen:** the live numbers (#8). When idle, it plays a short demo video.
- **Lucky draw board** (#14).
- **Backup:** an offline demo video and printed flyers, in case of network trouble.

### Suggested roles (founders to decide)
- **Host:** invites people in and starts them on the call.
- **Closer:** talks to Hot leads from the alerts (5.2).
- **Floater:** handles investors, partners and press, and walks the venue with QR cards (5.5).

Rotate roles so everyone can attend key sessions, for example the AI sessions on 14 Dec.

---

## 8. Timeline

| Date | What |
|---|---|
| Thu 11 Dec | Plan agreed (this file). Collect the agenda, venue map and booth number. Write the Indore fact list. |
| Fri 12 Dec | Write and test the main agent prompt, the PCA with lead scoring, and the follow-up messages. Set up the number, outbound form, web agent, lead sheet and live screen. Print the QR material. |
| Sat 13 Dec | At the venue: set up the booth, test the network and noise, and run full test calls on all three channels. Do a quiet soft launch if possible. |
| Sun 14 Dec | **Live day 1.** End of day: check the leads, fix anything broken, and post the numbers. |
| Mon 15 Dec | **Live day 2.** Lucky draw in the evening. |
| 16 Dec | Founders call the Hot leads personally. Clean the lead sheet. |
| 17 to 19 Dec | #15 follow-up calls to opted-in leads. Send the blueprint and demo links. |
| Week after | Results review: calls, leads, demos booked, deals. |

---

## 9. Data and consent

- The greeting says it is an AI (Ruchika AI Avatar). The recording notice is printed on the standee under the QR code, for example "Calls are recorded to send you the details on WhatsApp." (India's DPDP Act, 2023). The agent confirms the call is recorded when asked.
- The #2 form has a consent checkbox.
- #15 calls go only to visitors who said yes to a follow-up.
- The live screen never shows names or numbers.
- The lead sheet is shared only inside VoiceOwl and is never committed to this repo.

---

## 10. Risks and fallbacks

| Risk | Fallback |
|---|---|
| Booth noise ruins speech recognition | Visitors use their own phone (inbound or outbound), or the web agent with a headset. |
| Venue network is weak | Test on 13 Dec. Bring a mobile hotspot. Phone calls do not depend on venue Wi-Fi. |
| Many calls at once | Confirm concurrent call capacity on the inbound number and outbound with the platform team. |
| The agent invents agenda or Indore facts | Answers only from the fixed lists. Otherwise it points the visitor to the help desk. |
| The agent names a client | The prompt describes industries only. Test this specifically. |
| The demo role-play goes too long | Cap it at 3 to 5 turns, then the agent steps out. |
| Platform outage | Offline video, flyers, and founders give a live walkthrough. |

---

## 11. Success numbers (targets to agree)

Proposed targets (founders to confirm):

| Metric | Target |
|---|---|
| Conversations over the two days | 400+ |
| Leads with full details | 150+ |
| Hot leads | 30+ |
| Demo meetings booked by 31 Dec | 15+ |
| Paid pilots from the summit by end of Q1 2027 | 3+ |

---

## 12. Still open (needs a decision)

1. Agent persona: Ruchika AI, or a separate event persona? (5.1)
2. Which new ideas from section 5 do we take for this summit? 5.2 (hot-lead alert) and 5.5 (QR cards across the venue) look like the best value for the least work.
3. Lucky draw prize and draw time.
4. TiE founder offer (5.6): yes or no, and what.
5. The exact language list for signage, after testing.
6. Booth number, final agenda and venue map, which we need from the organisers.
7. Concurrent call capacity on the inbound number and outbound.
8. Who owns each piece: prompt, platform setup, lead sheet, screen, print material.
9. Targets in section 11.
10. #15 follow-up call: the agent does not ask for it on the call. Do we skip #15, or get the opt-in another way (for example a checkbox on the booth tablet)?
11. ~~WhatsApp template~~: decided 2026-12-11, see agent/whatsapp_template.txt.

---

## Sources

- Outlook Business, TiE Global Summit 2026 press release: https://www.outlookbusiness.com/spotlight/news-wire/tie-global-summit-2026-brings-leaders-behind-15-lakh-crore-in-business-value-and-10000-crore-in-investment-fund-scale-to-indore
- Causo Hub, TiE Global Summit guide: https://hub.causo.ai/events/tie-global-summit
- Official site and registration: https://tieglobalsummit.org
- Booth activation ideas: https://seeker.io/blog/booth-activations/
- Voice-activated AI at events (IAEE): https://www.iaee.com/2025/09/10/ask-and-you-shall-receive-voice-activated-ai-in-events/
- AI agents at events (Event Marketer): https://www.eventmarketer.com/article/experiential-trend-of-the-week-ai-agents-in-events/
