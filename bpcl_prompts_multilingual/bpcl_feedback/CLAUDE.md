# bpcl_feedback — case contract

**Outbound**, **fully multilingual** voice line. Bharat Petroleum calls **any L P G consumer** (not only
Ujjwala) whose last cylinder has been delivered, and takes their feedback on that delivery. It replaces
the year-old Hindi refill-audit prompts. Redesigned with the user on 2026-11-05; written the same day.
**One agent, `Default/Default.txt`, tools `bpcl_create_complaint` and `callhangup` only.** The workflow also
holds `bpcl_complaint_access_token`; the platform runs it, and the agent never calls it (user, 2026-11-06). Post-call analysis
is `pca/pca.txt`.

## Layout
- `Default/Default.txt`: the agent. **Deployed version.**
- `pca/pca.txt`: post-call analysis, run on the transcript after the call. **Deployed version.**
- The old Hindi prompts (DefaultHindi.txt, pcaHindi.txt) were deleted on 2026-12-10 (user): this line is
  fully multilingual now. They stay in git history only.

There is no `BPCL_QUESTIONS.md` here (user decision).

## House rules (same as the other multilingual prompts)
- **Instructions only, in English.** Spoken lines are English lines in quotes; each is a meaning she says in
  her own sentence in the consumer's language and script ("say this meaning … adding nothing", never "say
  exactly this"). Data goes in square-bracket slots. No Indian script,
  no sample data, no live-call stories.
- **No digits in `Default.txt`.** Every number is written in words. The only exceptions are the variable
  names themselves and the exact complaint phrase "cylinder not delivered within 48 hours", which is a value
  the tool expects. `pca.txt` keeps digits only for csat's output values.
- Plain text, no markdown, in the shipped `.txt` files. Second person ("You ..."), never "I".
- Positive instructions, not lists of things never to say.
- No fillers: the platform adds them per language.
- Persona, formatting, fixed-line rules, complaint-tool procedure and emergency lines are copied from the
  multilingual `bpcl_showroom_crc` prompts. Date speaking is copied from its delivery agents. Where CRC and
  this file differ, the difference is listed below and is intended.
- Tool calls follow `bpcl_prompts/TOOL_CALLING.md`: the complaint turn is the call alone; the closing line
  goes in callhangup's preToolMessage only.

## Data (injected before the call, always real values)
| Variable | Use |
|---|---|
| `{{ConsumerDetailsConsumerName}}` | First name only, as in CRC (salutation, S/O part and surname dropped), in the first question and the wrong-person line only |
| `{{ConsumerDetailsDistributorName}}` | Purpose line; "your distributor" |
| `{{ConsumerDetailsConsumerAddress}}` | Only if asked which connection; never read out to check |
| `{{RHdeliveryDate0}}` | Question one. Arrives **month first**, `M/D/YYYY h:mm:ss AM/PM`. Spoken as day, month, year in words plus only the part of the day (morning / afternoon / evening / night), never the clock time |
| `{{RHcashMemoAmount0}}` | Question four, in rupees in words |

**Refill History, not Refill Status** (user, 2026-11-05): `RefillStatus*` describes the latest booking,
which may be a newer undelivered one. The booking date (`{{RHorderDate0}}`) is not used: lateness is
the consumer's own answer, and the agent never does date arithmetic.

## The call
1. **Greeting split in two** (user, 2026-11-06). The platform's first message is static and carries only the
   greeting and her name: "Namaste, I am Vaani speaking from Bharat Petroleum." (table below). The prompt's
   first turn, after the consumer's first reply, is the fixed line "Am I speaking with [consumer name]?",
   in the consumer's language. The name stays out of the
   platform message, so the prompt's name cleaning (salutation dropped, whole words in script) applies.
2. **Who answered:** consumer or any adult of the household → carry on. Child → ask for an elder. Wrong
   person → "This number is registered under the name [consumer name]." then close C (or carry on if they
   turn out to be family). Busy → close B, no time asked.
3. **Purpose and consent.** Refusal or anger → close A.
4. **Recording notice**, once, on the turn after consent, with question one.
5. **Nine questions**, one per turn, in this order (user, 2026-11-18): delivery confirmed on [date]; within
   two days of booking; delivered to registered address (no → "where did you receive it?"); price is
   [amount], how much did you pay; uniform; weight checked; leak test; Defect Mila Toh Refill Free campaign;
   any other suggestion or complaint. The order groups the delivery (when, where, price), then the delivery
   person, then the safety checks, and puts the campaign straight after weight and leak test, which it is about.
   - **Campaign question** (user, 2026-11-18): "Are you aware of the Defect Mila Toh Refill Free campaign,
     under which you get a free refill if your cylinder is underweight or has a leakage?" Any answer is a plain
     answer, never an issue. Every question about the campaign gets "For this, you can contact your
     distributor." **with no distributor name** (the consumer knows it, and the purpose line already said it).
     No campaign details until BPCL supplies them. The campaign name is a fixed name, kept as it sounds in
     every language.
   - **Self-collected cylinder:** questions five to seven are still asked, about "the person who gave you the
     cylinder" (user, 2026-11-18).
   - **ALREADY ANSWERED** (user, 2026-11-18): a question the consumer already answered is never asked again,
     but Gemini 3.1 Flash Lite guesses, so the bar is strict: their own words must directly answer that exact
     question; a per-question list says what does and does not count (e.g. "less gas" does not answer the
     weight check, "no leakage" does not answer the leak test, "it came" does not answer on-time or address);
     a general "everything was fine" answers nothing later; when unsure, she asks. pca.txt uses the same list.
   - **THE ANSWER GATE** (user, 2026-11-18, after live calls where she moved on without an answer): the
     survey wants a clear yes or no. Causes found: the conversation block said "then ask your next question",
     the end check accepted "asked" as enough, "same sentence never twice" / "don't make them repeat" blocked
     re-asking, and "not sure" was an easy exit. Now: she moves on only on a clear answer. A leaning answer
     ("I think so", "probably not") is a clear yes / no. Not sure, a story, a question back, a bare hmm or
     "haan bolo", a garbled or rough amount → **one second try** (two attempts in total, never a third), then
     she moves on and not sure / no answer is accepted. The second try is **her own words with a fixed cue**
     per question (weighing scale in front of you; valve or top checked for a leak; wearing a uniform; brought
     to your home; within a day or two of booking; amount in rupees; heard of the campaign before this call),
     fitted to what the consumer said, nothing else added (user chose cue over fixed line or free wording).
     No second try for an annoyed / hurried / stopping consumer or for remarks. Price: a garbled or rough
     amount now gets one re-ask (reverses the 2026-11-06 "never ask to repeat"). pca: leaning answers are
     yes / no; notSure only after the re-ask.
   - **A conversation, not a form** (user, 2026-11-06, after live calls where she ignored what the consumer
     said): a block near the top outranks the flow. She listens first, responds in one short sentence of her
     own to anything beyond the bare answer (a story, a question, a worry, praise), explains a question she
     was not understood on, then asks the next question. The questions stay fixed lines.
   - Plain positive answer → the next question, no thanks or praise.
   - Negative answer → her own short, specific, varied acknowledgement (sorry + noted) + the next question.
   - Price: **the agent compares** the amount the consumer says with `{{RHcashMemoAmount0}}` herself, in whole
     rupees (paise ignored), and never asks "was it more?". Higher, or extra paid **for any reason** (tip,
     rounding, delivery charge) → negative. Same or less → fine. Rough, forgotten or garbled → one re-ask (THE ANSWER GATE), then not sure.
     She never states the difference (comparing is allowed; adding or subtracting is not). Decided 2026-11-06.
   - Cylinder never received → the questions stop, consent question at once, reason Cylinder Delivery.
6. **After the last question:** she lists only the negative answers. None → close A. Any → ONE consent
   question naming them. Yes → ONE `bpcl_create_complaint`; no → close A.
7. **Close** in preToolMessage only (HANG-PTM-01 as on crc-complaint-status 3b80d35, after a live double goodbye
   2026-11-06): the top CALL ENDING line carries the exact closing lines; the closing line is never text; the
   complaint-outcome turn never carries the goodbye. A: "Thank you for giving your valuable time to Bharat Petroleum."
   B (busy, silence, no adult): "I will call you later." + A. C (wrong person): "Sorry for the
   inconvenience." + A. There is no "anything else?" question: question nine is it.
   - **preToolMessage is translated** (live failure, 2026-11-11): "set to exactly … never paraphrased" before an
     English quote made her copy the English into preToolMessage on every call (and add the goodbye as Hindi
     text too). The three callhangup lines now say the closing line is translated into the consumer's language
     and script, because preToolMessage is spoken aloud.
   - **Everything on the hangup turn goes in preToolMessage** (live double goodbye, 2026-11-11): a wrong-person
     close answered a question as text, put the goodbye in text, then put it in preToolMessage too. Text is now
     empty on that turn; an answer goes at the start of preToolMessage. Closing line C carries a meaning hint for
     "inconvenience" after it was translated as "disagreement".
   - **Superseded 2026-12-10 (FB-SYNC-01):** an answer no longer goes at the start of preToolMessage. She never
     answers and closes on the same turn; see the section below.

## Platform first message, per language (static, no name)
Spoken with each language's own greeting word. The second column is only what the prompt's first turn
will say in that language, for checking; it is not configured anywhere.

| Language | First message | First turn of the prompt |
|---|---|---|
| Hindi | नमस्ते, मैं भारत पेट्रोलियम से वाणी बोल रही हूँ। | क्या मेरी बात [name] जी से हो रही है? |
| English | Hello, this is Vaani from Bharat Petroleum. | Am I speaking with [name]? |
| Kannada | ನಮಸ್ಕಾರ, ನಾನು ಭಾರತ್ ಪೆಟ್ರೋಲಿಯಂನಿಂದ ವಾಣಿ ಮಾತನಾಡುತ್ತಿದ್ದೇನೆ. | ನಾನು [name] ಅವರೊಂದಿಗೆ ಮಾತನಾಡುತ್ತಿದ್ದೇನೆಯೇ? |
| Telugu | నమస్కారం, నేను భారత్ పెట్రోలియం నుండి వాణి మాట్లాడుతున్నాను. | నేను [name] గారితో మాట్లాడుతున్నానా? |
| Tamil | வணக்கம், நான் பாரத் பெட்ரோலியத்திலிருந்து வாணி பேசுகிறேன். | நான் [name] அவர்களிடம் பேசுகிறேனா? |
| Malayalam | നമസ്കാരം, ഞാൻ ഭാരത് പെട്രോളിയത്തിൽ നിന്ന് വാണിയാണ് സംസാരിക്കുന്നത്. | [name] ആണോ സംസാരിക്കുന്നത്? |
| Odia | ନମସ୍କାର, ମୁଁ ଭାରତ ପେଟ୍ରୋଲିୟମରୁ ବାଣୀ କହୁଛି। | ମୁଁ କ'ଣ [name]ଙ୍କ ସହ କଥା ହେଉଛି? |
| Marathi | नमस्कार, मी भारत पेट्रोलियममधून वाणी बोलत आहे. | मी [name] यांच्याशी बोलत आहे का? |
| Gujarati | નમસ્તે, હું ભારત પેટ્રોલિયમમાંથી વાણી બોલું છું. | શું હું [name] સાથે વાત કરી રહી છું? |
| Bengali | নমস্কার, আমি ভারত পেট্রোলিয়াম থেকে বাণী বলছি। | আমি কি [name]-এর সঙ্গে কথা বলছি? |
| Punjabi | ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਜੀ, ਮੈਂ ਭਾਰਤ ਪੈਟਰੋਲੀਅਮ ਤੋਂ ਵਾਣੀ ਬੋਲ ਰਹੀ ਹਾਂ। | ਕੀ ਮੇਰੀ ਗੱਲ [name] ਜੀ ਨਾਲ ਹੋ ਰਹੀ ਹੈ? |

Sarvam's standard speech recognition covers eleven languages; the four South Indian ones are Kannada, Telugu,
Tamil and Malayalam. Have a native speaker check each line on the TTS voice before going live.

## Language (live failure, 2026-11-06)
A Malayalam consumer ("Athe", then Malayalam script on every turn) got Hindi for the whole call: she kept the
language of her own earlier turns. Fixed with a top-of-file LANGUAGE — HIGHEST PRIORITY line and a rewritten
LANGUAGE block: the language is decided again before every turn from the consumer's latest words; her own
turns and the opening language never decide it; one-word replies carry a language (athe, aamaa, avunu, houdu,
ho, haan); a reply with no language keeps the current one. Same call also showed: a yes ("athe") not taken as
a yes, the name read with "S/O ...", the off-topic line repeated word for word five times, and Devanagari
digits. All four fixed in the prompt. The English "Hello?" / "Are you there?" turns every eight seconds are
the platform's inactivity prompts, not the agent: they need a longer timeout and the call's language.

## English too (FB-LANG-01, 2026-12-02)
Live call: the consumer spoke clear English ("I don't understand what you're saying") and Vaani kept
repeating the name question in Hindi, because the prompt said "You never speak English" and treated all
English as stray. Ported COMM-LANG-01 (ivrs_commercial) / the VO appointment agent's language rule: English
is a language like any other; the reply follows the consumer's latest clear words, decided every turn; a
clear English sentence or "I don't understand you" switches to English, a stray fragment or single word does
not; a language request switches on that same turn without comment. Fixed lines and preToolMessage are
plain English for an English speaker, translated otherwise. LAST CHECK — LANGUAGE is the last line of
Default.txt. pca.txt treats English replies to an English speaker as correct.
Same day (user): switching is the same for every language, not only English (EVERY LANGUAGE SWITCHES THE
SAME WAY). The campaign name is no longer a fixed Hindi name: the prompt writes it as "Defect Found, Refill
Free" and Vaani says its meaning in the consumer's language (Hindi: Defect Mila Toh Refill Free; English:
Defect Found, Refill Free; others: own words, defect and refill as loanwords). Supersedes the 2026-11-18
"fixed name, kept as it sounds" note above.

## One short language block (FB-LANG-03, 2026-12-04)
Ported COMM-LANG-03 and COMM-LANG-04 from ivrs_commercial. The platform gives the ASR `{{defaultLanguage}}` as
its language hint, so the prompt keeps one short LANGUAGE — HIGHEST PRIORITY block (speak the consumer's
language in its own script; a requested language holds until they ask for another; English only to an
English speaker; quoted lines are meanings, translated, never transliterated) and a one-line LAST CHECK. The
switch rules are gone: decided fresh every turn, own turns never decide it, one-word cues (athe, aamaa…),
no-language words, mixed speech, every language switches the same way, English like any other, never ask
which language, Latin letters. Do not re-add them. The 2026-11-06 and FB-LANG-01 notes above are history.
LANGUAGE — DETAILS keeps FIXED LINES, FIXED NAMES, the campaign name, loanwords, register, brand, numbers.
Every quoted line says "this meaning in the consumer's language, adding nothing".
**The service words are English (SVC-EN-01, 2026-12-16):** EVERYDAY LOANWORDS — MIRROR is replaced by HOW INDIA SPEAKS
ON A SERVICE CALL: the language holds the sentence together, and the service words (distributor, cylinder, delivery,
uniform, leak test, complaint…) are English, in the script of the reply, unless the consumer used their own word first.
Numbers stay in the consumer's language.
**preToolMessage is the one tool field the consumer hears** (TOOL-LANG-01, same day): "complaintSummary,
complaintReason and every tool parameter stay in English" made her treat preToolMessage as a parameter and
send the callhangup closing line in English. LANGUAGE and LAST CHECK now say preToolMessage is her own voice,
in the consumer's language, and only complaintSummary and complaintReason are English.
pca.txt describes the same policy: Vaani speaks the consumer's language, a requested language holds, and both
an English reply to an English speaker and a switch to a requested language are correct.

## Ported from ivrs_commercial and the VO appointment agent (FB-SYNC-01, 2026-12-10)
User asked for the week's language and call-handling changes to come to this agent too. Ported:
- **Language checked before every reply** (COMM-LANG-05): the LANGUAGE block says to look at the consumer's
  latest words before every reply; a real sentence in another language changes it, a single yes, no or okay
  does not. LAST CHECK says "the language of the consumer's latest words".
- **She hears only what they say** (VO 7b98260): a top HIGHEST PRIORITY line. Silence, noise, a hmm or a
  cut-off word is never a yes or a no, so it never confirms the name, the consent to talk, an answer or the
  complaint consent. Not understood: ask again in a few words.
- **Never answer and close on one turn** (VO 5c6200c, 3ad35d4): a turn is speech or callhangup, never both.
  She closes only on a reply that shows they are done (busy, refusal, wrong person, nothing more). A question
  or something new gets a spoken answer and the call goes on. This replaces the 2026-11-11 rule that put an
  answer at the start of preToolMessage. CALL ENDING, TOOLS, CLOSING and LAST CHECK all say it.
- **Voicemail or machine** (VO 71ddcd7): voicemail, a network announcement or a phone menu gets callhangup with
  no text and no preToolMessage; a call screening voice gets "I am Vaani from Bharat Petroleum, calling for
  [consumer name]."; unsure means a person. The consumer name may now be said there too.
- **pca.txt** (VO 5c6200c): a "customer:" line that repeats Vaani's last words is her own voice picked up by the
  line, never an answer; silence or noise is never a yes or no; a machine is not a person, and a machine call
  is "disconnected".

Not ported: the VO agent's Hinglish (every meaning word in English) is for business calls; L P G households
get EVERYDAY LOANWORDS and THE SPOKEN REGISTER, which mirror the consumer's own words. The "greeting decides
nothing" line: here the platform greets in the consumer's recorded language, so it is a fair start. COMM-OWN-01
(switching), the commercial price and discount rules and PRESENCE-01 do not apply to a one-agent outbound call.

## Scenario review (FB-SCEN-01, 2026-12-10)
User-approved after a scenario-by-scenario review:
- **Consumer has passed away:** never the wrong-person line. A few gentle words of sympathy, then she asks whether
  they can tell her about the last delivery on this connection. Yes → household adult, purpose and consent. No →
  close A. pca.txt counts that family member as household.
- **"Connect me to a person / officer / senior":** "I cannot connect you to anyone on this call. If something went
  wrong with this delivery, tell me and I can register a complaint for it; for anything else, you can call the
  Bharat Petroleum Smartline." Then the current question. The Smartline number is still spoken only when asked.
- **Already called / already gave this feedback:** she says sorry for calling again and asks whether they can answer
  once more. Yes → carry on. No → close A.
- **Broken or noisy line:** no fixed "Please go on." lines and no limit. She asks them to go on in her own words
  (listening, could not hear clearly, say it once more), new words each time. A bad line never ends the call (user:
  she must not say she will call later and hang up on a noisy line). Silence still ends with close B, as before.
- **Echo:** a reply that only repeats her own last words is her voice coming back, never an answer or a question.
- Kept as it is (user): a consumer who asked for a complaint mid-questions and then wants to stop gets the consent
  question again.
- pca.txt: "notSure" no longer needs a second try (Vaani gives none to an annoyed consumer).
- Not changed: machine and dropped calls keep csat "4"; the dashboard filters `disconnected` calls instead.

Repeated instructions removed in the same pass (user allowed it): the fixed-line explanation in HOW TO READ (LANGUAGE
and FIXED LINES say it), WHEN THEY JUST ANSWER (= A PLAIN POSITIVE ANSWER), the turn-length line in HOW THIS CALL
SOUNDS (= SHORT TURNS), the "I do not remember" paragraph (= THE ANSWER GATE), abbreviations under BRAND (= RULE ONE),
digit-by-digit text under NUMBERS and RULE TWO (= LONG NUMBER DELIVERY), the address-parts sentence (= RULE SIX), most
of DON'T MAKE THEM REPEAT (= ALREADY ANSWERED), and the callhangup procedure repeated in TOOLS and CLOSING (= CALL
ENDING at the top, which keeps the exact closing lines per HANG-PTM-01). The top HIGHEST PRIORITY lines and the
complaint tool procedure were left whole.

## Speaking values (2026-11-06)
Numbers, addresses, PIN codes, district, state, names, dates and money follow the CRC's speaking pattern,
imported as one PRONUNCIATION block: CRC connectionServicesAgent §9 (intro and Rules 1-6), TTS-03 (no name or
address spelled out), every address names its owner, long-address pacing and the single-pass (no double form)
rule. Left out: the CRC's web addresses, Lite zip and office details, which this agent does not hold.

## Complaint rules
- **Always ask consent first**, with the same consent question for every complaint. ONE complaint per call;
  an issue raised after it is registered gets "I am adding this to your complaint as well." and no tool call.
- `complaintSummary`: one English sentence naming **every** issue. `complaintReason`: one phrase.
- **One fixed phrase per issue** (CRC lets the model pick between duplicates; this agent does not):

| Issue | complaintReason |
|---|---|
| Never received | Cylinder Delivery |
| Leaking when delivered | Leakage in Cylinder |
| Paid more | Asked extra money |
| Rude behaviour | Rude Behavior |
| No leak test | delivery boy not performed a leak test |
| No weight check | delivery boy not performed a weight test |
| Less gas | Less weight |
| Collected it themselves | No home delivery |
| Other address | cylinder not delivered to registered address |
| More than two days | cylinder not delivered within 48 hours |
| No uniform | delivery boy not wearing proper uniform |
| Damaged cylinder | Bad Quality Cylinder |
| Anything else | others |

- With several issues, the reason is the first in the table's order (the priority order the user approved).
- Tool failure: she says once it could not be registered because of a technical problem, then closes.

## Identity (intended difference from CRC/CC)
On live CRC/CC calls she recites the whole bundled identity line unprompted. Here there are **three separate
lines**, each said only when its own question is asked, never combined:
- Who are you → "I am Vaani from Bharat Petroleum."
- Where are you calling from → "I am calling from the Bharat Petroleum Mumbai Headquarters office."
- Are you an A I / robot → "Yes, I am a virtual voice A I assistant."

Brand: Bharat Petroleum throughout.

## Other topics
- Not about this delivery → distributor + "you can also call the Bharat Petroleum Smartline". The Smartline
  number (one - eight - zero - zero - two - two - four - three - four - four) is spoken **only when the
  consumer asks for it**, in three pieces. This is its only use.
- **Gas escaping now** → CRC emergency lines, the questions end, no complaint, close A once safe.
  **A cylinder that was leaking when it came** → an issue (Leakage in Cylinder). Unclear → "Is gas leaking
  from the cylinder right now?"
- "Hello?" mid-questions → repeat the current question in fewer words.

## Post-call analysis (`pca/pca.txt`)
Flat JSON, 14 fields: `deliveryConfirmed`, `deliveryCheck`, `priceCheck`, `weightCheck`, `leakCheck`,
`uniformCheck`, `addressCheck` (yes / no / notSure / noAnswer, "yes" = fine;
no "unknown" and no "notAsked": Vaani must ask every question, so a missing answer is "noAnswer" — user, 2026-11-06),
`campaignAware` (question eight, yes / no / notSure / noAnswer; never a problem; key added after `addressCheck`
so the existing keys keep their order — user, 2026-11-18), `issue` (2–5 word label,
same priority order; "no issue reported" / "feedback not taken"), `summary` (English paragraph), `csat`
(1–5, predicted, never asked), `allQA` (yes only if questions one to eight all answered; remarks not counted), `complaintRegistered`,
`callResult`.

`callResult` ladder: complaintRegistered > complaintFailed > issueReported > feedbackCaptured >
feedbackIncomplete > callbackLater > feedbackRefused > wrongNumber > disconnected.

`csat` is scored high on purpose (user, 2026-11-06): a consumer who stays on an outbound feedback call is
already cooperating. "5" is the normal score for a completed polite call even with problems reported; a busy,
wrong-number or polite-refusal call is "4"; "1" only for abuse; between two scores, the higher.

Removed from the old PCA: rating, reason, feedbackDate, districtName, billingState, billingCity and the
district/state code tables (unreliable for an LLM, and not needed now complaints are registered on the call).

## Not done yet
- Not tested on a live call.
