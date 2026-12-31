# BPCL data rules: `handoffSummary` and `customerStatus`

How the platform turns the BPCL API data into the text the agents read. Agreed 2026-12-31 from the
CRC and IVRS commercial calls of 24 to 31 December 2026 (347 and 213 calls).

**Status: agreed design, not built.** The platform (Aryan) has to change the calculation and the
lines. The prompts still follow the old behaviour. Points marked OPEN are not decided.

## 1. General rules

1. Use BPCL's exact values: dates, amounts and status words are never converted or reworded.
2. Talk about the latest booking only, never the previous cylinder.
3. If a value is blank, `NA`, or an amount of 0, leave that part out. The one exception is payment
   (section 5), where the agent must know that the details are missing.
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
| `RefillStatusReturnMsg` | order received; order and payment received; planned for delivery; previous attempt unsuccessful; delivered on (date); No refill found |
| `RHstatus0` | Pending, In Process, Delivered, Cancelled |
| `RHrefillType0` | IVRS, Missed Call, Web, SV Refill |
| `RHpaymentType0`, `RHpaymentStatus0` | COD, Online; Success, NA |
| `SDoptedOutStatus` | Yes, No |

Do not use:
- `RefillStatusRefillStatusCode`: it is sometimes blank.
- `RefillStatusBookingClearDate` for waiting days: it is often earlier than the booking itself.
- `RHdeliveryDate0` as a delivery date when `RHstatus0` is Cancelled.
- `RHdiffAmount0`: on a delivered online order it is the paid amount with a minus sign, and reads like a refund.

## 3. Refill line

"Old message" means the "delivered on" date in `RefillStatusReturnMsg` is before `RefillStatusBookDate`:
it describes the previous cylinder.

| Case, first match wins | Line |
|---|---|
| Same order, `RHstatus0` is Cancelled | LPG refill was booked on {RefillStatusBookDate}. Status: Cancelled. |
| Old message, same order, any other `RHstatus0` | LPG refill was booked on {RefillStatusBookDate}. Status: {RHstatus0}. |
| Old message, no history for that order | LPG refill was booked on {RefillStatusBookDate}. Delivery status is not available now. |
| Everything else | LPG refill was booked on {RefillStatusBookDate}. {RefillStatusReturnMsg} |

After it, if there is a value: "Booked through: {RHrefillType0}."

A delivery request goes to `postDeliveryAgent` when the latest order is delivered. Open, cancelled and
"not available now" go to `activeDeliveryAgent`.

## 4. Booking decision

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

### Commercial

- No waiting days and no KYC check. A connection that is not Active blocks a booking.
- New rule (Vijay, 2026-12-31): there is no other limit on how often they book, even twice in a day,
  but the previous order must be delivered first. While it is open they cannot book a new one.
- They can book up to `ConsumerDetailsNoOfCylinder` cylinders, or fewer.
- This replaces the earlier rule that an open order never blocks a commercial booking. The live
  commercial prompts still say "Yes, you can book another one".

OPEN, to discuss before building:
- BPCL accepted second bookings minutes after the first, with different order numbers: 10:14 and 10:19
  on 25 December (3 cylinders on the connection), 11:19 and 11:42 on 26 December (2 cylinders).
  Can a customer with 3 cylinders who booked 1 still book the other 2 while the first order is open?
- The refill status shows only the latest order, and no field gives the number of cylinders booked.
- A cancelled previous order should not block a new booking. To confirm.

## 5. Payment line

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
| No amount in any of these | Payment details are not available. |

- The amount payable comes only from `RefillStatusCurrenRSP`. The cash memo is 0 until delivery is
  planned, and the old "No payment is due." came from reading that 0.
- If `RefillStatusCurrenRSP` is blank or 0, never write an amount and never write "nothing is payable".
  In the calls checked it had a value on every open order (236 of 236) and was blank on every
  delivered one.
- A delivered order often has no amount at all (42 of 134 CRC, 5 of 34 commercial): "Payment details
  are not available." The agent then says it does not have the payment details.
- The customer says they paid online and the record shows COD: no online payment is recorded yet.
  Never "you did not pay".

OPEN: is `RefillStatusCurrenRSP` the price of one cylinder or of the whole order? On commercial it was
mostly one cylinder's price, but 5814.00 and 8569.50 also appeared.

## 6. What each agent gets, after Intent and Context

| Agent | `handoffSummary` |
|---|---|
| `activeDeliveryAgent`, `postDeliveryAgent` | Refill line, Booked through |
| `bookingEligibleAgent` | Refill line, Booked through, Connection status, Latest KYC |
| `bookingNonEligiblityAgent` | Refill line, Booked through, booking decision, Connection status, Latest KYC |
| `paymentAgent` | Refill line, Booked through, payment line |
| `connectionServicesAgent` | Connection status, Latest KYC |
| `subsidyAgent` | Subsidy line |
| `genericInfoComplaintAgent` | Intent and Context only; it reads `customerStatus` |
| Emergency, new connection, routing, `getConsumerDetails` | Intent and Context only |

Connection line: "Connection status: {ConsumerDetailsConsumerStatusDesc}. Latest KYC: {ConsumerDetailsLatesteKYCDate}."

Subsidy line, domestic only:
- Opted out: "Consumer has opted out of subsidy."
- Transferred: the amount, the bank and the date, as BPCL sends them.
- Delivered with 0.00: "No subsidy amount is eligible on this refill."
- Not delivered yet: "Subsidy is not decided until the refill is delivered." (to confirm with BPCL)

Removed: "Customer remains on the active delivery flow.", "Refill has been delivered.", "KYC gap is
unavailable.", "Customer is eligible for refill booking.", "No payment is due.", "credited on ." with no date.

## 7. `customerStatus`

Five sections in this order, with the same lines as above:

    Refill status: refill line, Booked through
    Booking status: booking decision, or "Customer can book a new cylinder now."
    Payment status: payment line
    Connection status: connection status, latest KYC
    Subsidy status: subsidy line (domestic only)

## 8. Prompt changes that follow (not made yet)

- `genericInfoComplaintAgent`: the section names. It still expects Customer, Booking, Delivery, Payment, Subsidy.
- `bookingNonEligiblityAgent`: the softer KYC wording, a cancelled order with days left, a connection status that is not Active.
- `paymentAgent`: "Payment details are not available."
- Commercial booking agents: the open order rule, once it is settled.
