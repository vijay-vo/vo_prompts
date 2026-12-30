# Writing priorContext: guide for the team

For now the team writes `priorContext` by hand, one line per lead. The agent reads its first sentence to know
where the lead stands, so it is never left out.

1. One line, English, at most about 40 words, third person ("they", "their").
2. Always start with `First call to them.` or `Earlier contact with them.` A line like "Interested in voice AI for
   EMI reminders" on its own makes the agent think we spoke before.
3. Facts only, never instructions to the agent ("They asked about CRM", not "Ask them about CRM").
4. No opinions ("hot lead", "budget is tight", "seems keen").
5. Where the lead came from, when known (website form, event, LinkedIn, referral): the agent uses it when asked how
   we got their number.
6. For earlier contact: with whom (Ruchika AI Avatar on a call, or Ruchika or someone from the team), the date as day and
   month, what happened last and what is still open. Never "yesterday" or "last week": the agent does not know
   today's date.
7. No links, prices, other customers' names or promises.

| Scenario | priorContext |
|---|---|
| Cold lead, nothing known | `First call to them.` |
| Filled a website form | `First call to them. They filled in a VoiceOwl website form showing interest in voice AI for EMI reminders and loan pre-qualification.` |
| Event or LinkedIn lead, with role | `First call to them. Lead from LinkedIn; they head customer support, and their team handles collection calls in Hindi and Marathi.` |
| Ruchika AI Avatar called, link sent, no booking | `Earlier contact with them. Ruchika AI Avatar called them on 8 December; they want EMI reminder calls automated, and we sent the booking link but they have not booked yet.` |
| Asked for a callback | `Earlier contact with them. Ruchika AI Avatar called them on 5 December; they were busy and asked to be called back after four PM.` |
| Met the real Ruchika | `Earlier contact with them. Ruchika met them at a fintech event on 2 December, where they talked about automating loan lead calls.` |
| Open question by email | `Earlier contact with them. On 6 December they replied to our email asking whether the agents work with their CRM; we have not answered yet.` |
| Said "not now" before | `Earlier contact with them. Ruchika AI Avatar called them on 1 December; they said the timing was off and to try again in the new year.` |

## What the agent does with it

- First call: she says they have not spoken before and never says "we spoke". She mentions one true fact from the line as
  what made her curious, such as "hiring for their sales team in Pune", so add one recent fact when you have it.
- Their role decides what she asks about: new leads for founders and sales heads, existing customers for heads of customer
  experience, support, collections or operations. Add the role whenever you know it.
- Earlier contact: she follows up on the last thing that happened and what is still open.
- "Where did you get my number": she gives the source when the line names it; otherwise she says they showed interest
  in voice AI, and if asked more, that it most likely came from a form in one of our marketing campaigns.
