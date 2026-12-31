# BPCL data rules: `handoffSummary`, `customerStatus` and routing

How the platform turns the BPCL API data into the text the agents read, and how
it picks the agent. Agreed 2026-12-31 from the CRC and IVRS commercial calls of 24 to 31 December 2026 (347 and 213 calls).

**Status: agreed design, not built.** The platform (Aryan) has to change the calculation and the
lines. The prompts still follow the old behaviour. The work left is in section 10.

## 1. General rules

1. Use BPCL's exact values: dates, amounts and status words are never converted or reworded.
2. Talk about the latest booking only, never the previous cylinder.
3. If a value is blank, `NA`, or an amount of 0, leave that part out. The one exception is payment
   (section 7), where the agent must know that the details are missing.
4. Use refill history (`RH...0`) only when `RHorderNo0` equals `RefillStatusOrderNo`.
5. Never write the order number in either text.
6. Order of the facts: booking and delivery, payment, connection, subsidy.

## 2. Values seen

Others may exist. All can be blank.

| Variable | Values |
|---|---|
| `ConsumerDetailsConsumerStatusDesc` | Active, Multiple Ujjwala Connection Suspect, Reticulated Connection |
| `ConsumerDetailsConsumerTypeDesc` | Dom NPMUY NonRet, Dom PMUY NonRet, Exempted, Commercial |
| `ConsumerDetailsDistributorType` | GR (45 days); RD, RG, SH, PJ, CM, RU (25 days) |
| `ConsumerDetailsNoOfCylinder` | Cylinders on the connection: 1 to 30 on commercial |
| `RefillStatusCurrenRSP` | Total amount of the latest order, while it is open |
| `RSPperCyl` | Commercial: today's price of one cylinder |
| `RefillStatusReturnMsg` | order received; order and payment received; planned for delivery; previous attempt unsuccessful; delivered on (date); No refill found |
| `RHstatus0` | Pending, In Process, Delivered, Cancelled |
| `RHrefillType0` | IVRS, Missed Call, Web, SV Refill |
| `RHpaymentType0`, `RHpaymentStatus0` | COD, Online; Success, NA |
| `SDoptedOutStatus` | Yes, No |

Do not use:
- `RefillStatusRefillStatusCode`: it is sometimes blank.
- `RefillStatusBookingClearDate` for waiting days: it is often earlier than the booking itself.
- `RHdeliveryDate0` as a delivery date when `RHstatus0` is Cancelled.
- `expectedDeliveryDate` and `gapToDeliver`: the date is 1899-12-30 or the booking date itself. There is no real
  expected delivery date, so the agent says it does not have one.
- `RHdiffAmount0`: on a delivered online order it is the paid amount with a minus sign, and reads like a refund.

## 3. Types of users

First match wins.

| User | How to know | Rules |
|---|---|---|
| No record | `ConsumerDetailsReturnMsg` is not Success, or the consumer details are blank | No refill, booking, payment, connection or subsidy line. CRC: `getConsumerDetails` looks the customer up by the registered number. Found: the lines are built from the new record and the call goes to the right agent. Not found: `unregisteredComplaintAgent`. Commercial: every caller is registered, so there is no lookup path. |
| Commercial | `ConsumerDetailsConsumerTypeDesc` is Commercial | Commercial rules. No waiting days, no KYC check, no subsidy. |
| Domestic | Every other type: Dom NPMUY NonRet, Dom PMUY NonRet, Exempted, or blank | Domestic rules. The same for Ujjwala (PMUY) and other customers. |

## 4. Routing: which agent gets the call

Default picks an agent from what the customer wants. For booking and delivery the platform then checks
the record and may change it.

| The customer wants | Default sends to | The platform changes it to |
|---|---|---|
| To book, booking failed, booking not confirmed | `bookingEligibleAgent` | `bookingNonEligiblityAgent` when section 6 gives a reason |
| Delivery status, or a problem with one delivery | `activeDeliveryAgent` | `postDeliveryAgent` when the latest order is delivered |
| Price, amount, payment, refund, extra money asked | `paymentAgent` | No change |
| Subsidy (domestic) | `subsidyAgent` | No change |
| Address, name, mobile number, KYC, extra cylinder on the connection, blocked connection | `connectionServicesAgent` | No change |
| New connection, Lite, Lite zip | `newConnectionAgent` | No change |
| Earlier complaint, distributor, mechanic, general question | `genericInfoComplaintAgent` | No change |
| Gas leak, fire | `emergencyAgent` | No change, whatever the record says |
| Not clear, or not about LPG | `routingAgent` | No change |

Delivery, by the latest order: open, cancelled and "not available now" stay with `activeDeliveryAgent`.
Only a real delivery of the latest order goes to `postDeliveryAgent`, never an old message.

The same check runs on every switch, also from one specialist agent to another.

## 5. Refill line

"Old message" means the "delivered on" date in `RefillStatusReturnMsg` is before `RefillStatusBookDate`:
it describes the previous cylinder.

| Case, first match wins | Line |
|---|---|
| `RefillStatusBookDate` is blank (no refill found) | {RefillStatusReturnMsg} |
| Same order, `RHstatus0` is Cancelled | LPG refill was booked on {RefillStatusBookDate}. Status: Cancelled. |
| Old message, same order, any other `RHstatus0` | LPG refill was booked on {RefillStatusBookDate}. Status: {RHstatus0}. |
| Old message, no history for that order | LPG refill was booked on {RefillStatusBookDate}. Delivery status is not available now. |
| Everything else | LPG refill was booked on {RefillStatusBookDate}. {RefillStatusReturnMsg} |

After it, if there is a value: "Booked through: {RHrefillType0}." The one exception is SV Refill, which is
not a way of booking: write "Refill type: SV Refill."

SV Refill is the filled cylinder that comes with a Subscription Voucher: the first cylinder of a new
connection, or the added cylinder when one more is taken on the connection. The customer did not book it
as a normal refill, so the agent never says "you booked it through SV Refill". All other rules stay the same.

## 6. Booking decision

### Domestic, first match wins

| Check | Line | Agent |
|---|---|---|
| Connection status is not blank and not Active | Customer cannot book a new cylinder now. Reason: connection status is {ConsumerDetailsConsumerStatusDesc}. | `bookingNonEligiblityAgent` |
| Latest order is open (received, planned, attempt unsuccessful; or old message with Pending or In Process) | Customer cannot book a new cylinder now. Reason: this order is still open. | `bookingNonEligiblityAgent` |
| Waiting days are left (skip this check for an old message with no history) | Customer cannot book a new cylinder now. Reason: next refill can happen after {gapToNextBooking} days. | `bookingNonEligiblityAgent` |
| KYC is more than 9 months old | Booking may be blocked. Reason: KYC was last done on {ConsumerDetailsLatesteKYCDate}, more than 9 months ago. | `bookingNonEligiblityAgent` |
| None of these | No line: the switch itself means they can book | `bookingEligibleAgent` |

**Waiting days.** `gapToNextBooking` = 45 (GR) or 25 (all others), minus the days since the start date.
The start date is the first of these that exists:
1. the latest real delivery date, from `RefillStatusReturnMsg` or from `RHdeliveryDate0` when `RHstatus0` is Delivered;
2. `RefillStatusBookDate`, unless that order was cancelled;
3. none: there are no waiting days.

The previous delivery date is used for counting only and is never written in the text.

**KYC.** `gapToNextKyc` is 9 minus the months since the last KYC, so below 0 means overdue. If it is
blank, work it out from `ConsumerDetailsLatesteKYCDate`. With no date, leave KYC out. The wording is
"may be blocked" because BPCL does not enforce it strictly: customers with an overdue KYC still get
bookings accepted.

### Commercial, first match wins

| Check | Line | Agent |
|---|---|---|
| Connection status is not blank and not Active | Customer cannot book a new cylinder now. Reason: connection status is {ConsumerDetailsConsumerStatusDesc}. | `bookingNonEligiblityAgent` |
| Latest order is open (same meaning as in domestic) | Customer cannot book a new cylinder now. Reason: the previous order is not delivered yet. They can book after it is delivered, up to {ConsumerDetailsNoOfCylinder} cylinders. | `bookingNonEligiblityAgent` |
| Neither | Customer can book up to {ConsumerDetailsNoOfCylinder} cylinders. | `bookingEligibleAgent` |

- BPCL's rule: the next booking is possible only after the previous order is delivered. There is no
  other limit: no waiting days, no KYC check, and a second booking on the same day is fine once the
  first is delivered.
- They can book `ConsumerDetailsNoOfCylinder` cylinders or fewer. If it is blank, leave the number out.
- A cancelled order, or an old message with no history, is not an open order and does not block.
- The record does not show how many cylinders were booked. If the customer asks, the agent says they can
  book up to that number, and that it does not know exactly how many they have booked. It never says how
  many are left.
- BPCL did accept a second booking while the first was open, for customers with 2 and 3 cylinders:
  probably the cylinders left over from the first booking. Vaani still follows BPCL's rule.
- This replaces COMM-OPEN-01, where an open order never blocked a commercial booking.

### An open order when they only ask about their booking

Domestic and commercial. "Did my booking go through?" or "the message did not come", with an open order,
also reaches `bookingNonEligiblityAgent`. The agent first says that the booking is done, with its status.
It says that they cannot book a new cylinder only if they want another one. It never tells them to book again.

### A late order

Say what BPCL's record says, however old the booking is. Nothing is added about the number of days since
the booking. If the consumer wants a complaint, it is registered.

## 7. Payment line

The same for domestic and commercial.

| Case | Line |
|---|---|
| Open, COD | Payment type: COD. Amount payable at delivery: {RefillStatusCurrenRSP}. |
| Open, Online, advance covers the price | Payment type: Online. Payment status: {RHpaymentStatus0}. Amount paid: {RHadvancePaid0}. Nothing is payable at delivery. |
| Delivered, COD or payment type blank | Payment type: COD. Cash memo amount: {RHcashMemoAmount0}. (leave out a blank type) |
| Delivered, Online | Payment type: Online. Payment status: {RHpaymentStatus0}. Amount paid: {RHadvancePaid0}. |
| Cancelled, COD | Payment type: COD. No online payment is recorded. |
| Cancelled, Online (not seen yet) | Payment type: Online. Amount paid: {RHadvancePaid0}. |
| No history, `RefillStatusAdvancePayment` above 0 | Amount paid online: {RefillStatusAdvancePayment}. |
| No history, open, advance is 0.00 | No online payment is recorded. Amount payable at delivery: {RefillStatusCurrenRSP}. |
| Any other case, or the amount for an open or delivered order is blank or 0 | Payment details are not available. |

- The amount payable comes only from `RefillStatusCurrenRSP`. The cash memo is 0 until delivery is
  planned, and the old "No payment is due." came from reading that 0.
- If `RefillStatusCurrenRSP` is blank or 0, never write an amount and never write "nothing is payable".
  In the calls checked it had a value on every open order (236 of 236) and was blank on every
  delivered one.
- A delivered order often has no amount at all (42 of 134 CRC, 5 of 34 commercial): "Payment details
  are not available." The agent then says it does not have the payment details.
- The customer says they paid online and the record shows COD: no online payment is recorded yet.
  Never "you did not pay".

**Two different prices on commercial.** Never use one in place of the other, and never multiply or divide
them.

| Question | Variable |
|---|---|
| How much must I pay for my order? | `RefillStatusCurrenRSP` |
| What is the price of one cylinder? | `RSPperCyl` |

`RefillStatusCurrenRSP` is the total of the whole order (confirmed 2026-12-31): 5814.00 (2 cylinders on the connection) and
8569.50 (3 cylinders) are two and three times the price of one.

## 8. What each agent gets, after Intent and Context

| Agent | `handoffSummary` |
|---|---|
| `activeDeliveryAgent`, `postDeliveryAgent` | Refill line, Booked through |
| `bookingEligibleAgent` | Refill line, Booked through, on commercial the number they can book, Connection status, Latest KYC |
| `bookingNonEligiblityAgent` | Refill line, Booked through, booking decision, Connection status, Latest KYC |
| `paymentAgent` | Refill line, Booked through, payment line. `RSPperCyl` stays a separate variable in its prompt |
| `connectionServicesAgent` | Connection status, Latest KYC |
| `subsidyAgent` | Subsidy line |
| `genericInfoComplaintAgent` | Intent and Context only; it reads `customerStatus` |
| Emergency, new connection, routing, `getConsumerDetails` | Intent and Context only |

Connection line: "Connection status: {ConsumerDetailsConsumerStatusDesc}. Latest KYC: {ConsumerDetailsLatesteKYCDate}."
On commercial the KYC date is usually blank: leave it out.

Subsidy line, domestic only:
- Opted out: "Consumer has opted out of subsidy."
- Transferred: the amount, the bank and the date, as BPCL sends them.
- Delivered with 0.00: "No subsidy amount is eligible on this refill."
- Not delivered yet: "Subsidy is not decided until the refill is delivered." (confirmed 2026-12-31)

Removed: "Customer remains on the active delivery flow.", "Refill has been delivered.", "KYC gap is
unavailable.", "Customer is eligible for refill booking.", "No payment is due.", "credited on ." with no date.

### Distributor's phone numbers

Separate variables in the prompts, not part of `handoffSummary`. In this order, skipping a blank one:
1. `ConsumerDetailsDistMobileNumber1`
2. `ConsumerDetailsDistMobileNumber2` (blank in every CRC call checked)
3. `ConsumerDetailsDistLandLineNumber1` (new; some commercial values are incomplete, and an incomplete number is not given)

Give the first one. Give the next when they say that number does not work or is not answered.

### Examples

Domestic, `bookingNonEligiblityAgent`, order open:

    LPG refill was booked on 2026-12-29 12:18:00.000. Refill Order has been planned for Delivery.
    Booked through: Web.
    Customer cannot book a new cylinder now. Reason: this order is still open.
    Connection status: Active. Latest KYC: 2026-11-14 15:20:54.000.

Commercial, `bookingNonEligiblityAgent`, order open:

    LPG refill was booked on 2026-12-25 10:14:00.000. Refill Order received Successfully, refill will be delivered to you shortly.
    Booked through: IVRS.
    Customer cannot book a new cylinder now. Reason: the previous order is not delivered yet. They can book after it is delivered, up to 3 cylinders.
    Connection status: Active.

Commercial, `paymentAgent`:

    LPG refill was booked on 2026-12-25 14:49:00.000. Refill Order received Successfully, refill will be delivered to you shortly.
    Booked through: IVRS.
    Payment type: COD. Amount payable at delivery: 2926.50.

The examples show the format; some join values from different calls.

## 9. `customerStatus`

Read by `genericInfoComplaintAgent`. The sections, in this order, with the same lines as above:

    Refill status: refill line, Booked through
    Booking status: booking decision; domestic with no reason: "Customer can book a new cylinder now."
    Payment status: payment line
    Connection status: connection status, latest KYC
    Subsidy status: subsidy line (domestic only)

## 10. What is left

Platform (Aryan): the waiting days, the KYC calculation, all the lines, `customerStatus`, and the
commercial open order check.

Prompts (not changed yet):
- `genericInfoComplaintAgent`: the section names. It still expects Customer, Booking, Delivery, Payment, Subsidy.
- `bookingNonEligiblityAgent`: the softer KYC wording, a cancelled order with days left, a connection status that is not Active.
- `paymentAgent`: "Payment details are not available."
- Commercial `bookingEligibleAgent`: it still says "Yes, you can book another one" while an order is on its way.
- Both `bookingNonEligiblityAgent` prompts: a question about the booking is answered first ("your booking is done").
- All agents that give the distributor's number: add `ConsumerDetailsDistLandLineNumber1`.
- All agents that say dates: say the date exactly as in the record, day and month only. Agents have said a
  wrong year, day or month although the summary was right. A simpler date format may come later.
- All agents that register complaints: give a complaint number only from the tool Result, digit by digit.
  Agents have given made-up numbers.
- Commercial booking agents: up to `ConsumerDetailsNoOfCylinder`, and not knowing how many were booked.

The commercial check and the commercial prompts must go live together. Otherwise the two contradict
each other on the call.
