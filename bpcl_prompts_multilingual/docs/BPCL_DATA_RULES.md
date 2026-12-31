# BPCL data rules

How BPCL's data becomes `handoffSummary` and `customerStatus`, and which agent gets the call.
Agreed 2026-12-31. Not built yet.

## 1. Basic rules

- Use BPCL's exact values. Do not convert or reword them.
- Talk about the latest booking only.
- Leave out anything blank, `NA` or 0. Only missing payment details are mentioned.
- Use refill history (`RH...0`) only if `RHorderNo0` = `RefillStatusOrderNo`.
- Never write the order number.
- **Commercial** = `ConsumerDetailsConsumerTypeDesc` is Commercial. Every other type, or blank, is **domestic**.
- **No record:** none of the lines below. CRC sends the call to `getConsumerDetails`, and to
  `unregisteredComplaintAgent` if no record is found. Commercial callers are always registered.

Words used below:

- **Old message:** the "delivered on" date in `RefillStatusReturnMsg` is before `RefillStatusBookDate`. It is about the previous cylinder.
- **Cancelled:** same order, and `RHstatus0` is Cancelled.
- **Open order:** not cancelled, and `RefillStatusReturnMsg` says received, planned or attempt unsuccessful; or an old message with `RHstatus0` Pending or In Process.

## 2. Routing

| The customer asks about                | Agent                                                                                     |
| -------------------------------------- | ----------------------------------------------------------------------------------------- |
| Booking                                | `bookingEligibleAgent`, or `bookingNonEligiblityAgent` if section 4 gives a reason    |
| Delivery                               | `postDeliveryAgent` if the latest order is delivered, otherwise `activeDeliveryAgent` |
| Payment, price, refund                 | `paymentAgent`                                                                          |
| Subsidy (domestic)                     | `subsidyAgent`                                                                          |
| Changes to the connection, KYC         | `connectionServicesAgent`                                                               |
| New connection, Lite, Lite zip         | `newConnectionAgent`                                                                    |
| Complaint status, distributor, general | `genericInfoComplaintAgent`                                                             |
| Gas leak, fire                         | `emergencyAgent`, always first                                                          |
| Not clear                              | `routingAgent`                                                                          |

An old message never counts as delivered. The same check runs on every switch between agents.

## 3. Refill line

First match wins.

| Case                               | Line                                                                                   |
| ---------------------------------- | -------------------------------------------------------------------------------------- |
| No booking date                    | {RefillStatusReturnMsg}                                                                |
| Cancelled                          | LPG refill was booked on {RefillStatusBookDate}. Status: Cancelled.                    |
| Old message, same order in history | LPG refill was booked on {RefillStatusBookDate}. Status: {RHstatus0}.                  |
| Old message, no history            | LPG refill was booked on {RefillStatusBookDate}. Delivery status is not available now. |
| Everything else                    | LPG refill was booked on {RefillStatusBookDate}. Status: {RefillStatusReturnMsg}      |

Then add "Booked through: {RHrefillType0}." For SV Refill (the cylinder given with a new or added
connection) write "Refill type: SV Refill."

## 4. Booking decision

First match wins. A reason means `bookingNonEligiblityAgent`. No reason means `bookingEligibleAgent`.

**Domestic**

| Check                                                                     | Line                                                                                                          |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Connection status is not blank and not Active                             | Customer cannot book a new cylinder now. Reason: connection status is {ConsumerDetailsConsumerStatusDesc}.    |
| Open order                                                                | Customer cannot book a new cylinder now. Reason: the previous order is not delivered yet.                     |
| `gapToNextBooking` is above 0 (skip for an old message with no history) | Customer cannot book a new cylinder now. Reason: next refill can happen after {gapToNextBooking} days.        |
| KYC is more than 9 months old                                             | Booking may be blocked. Reason: KYC was last done on {ConsumerDetailsLatesteKYCDate}, more than 9 months ago. |
| None                                                                      | No line                                                                                                       |

**Commercial** (no waiting days, no KYC)

| Check                                         | Line                                                                                                                                                                          |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Connection status is not blank and not Active | Same as domestic                                                                                                                                                              |
| Open order                                    | Customer cannot book a new cylinder now. Reason: the previous order is not delivered yet. They can book after it is delivered, up to {ConsumerDetailsNoOfCylinder} cylinders. |
| None                                          | Customer can book up to {ConsumerDetailsNoOfCylinder} cylinders.                                                                                                              |

**`gapToNextBooking`** = 45 if `ConsumerDetailsDistributorType` is GR, otherwise 25, minus the days since:

1. the latest delivery date (from `RefillStatusReturnMsg`, or `RHdeliveryDate0` if `RHstatus0` is Delivered);
2. if there is none, `RefillStatusBookDate`, unless that order was cancelled;
3. if there is none, there are no waiting days.

Do not count from `RefillStatusBookingClearDate`. Do not write the previous delivery date.

**KYC:** overdue when `gapToNextKyc` is below 0. If it is blank, use `ConsumerDetailsLatesteKYCDate`. With no date, skip KYC.

## 5. Payment line

Same for domestic and commercial.

| Case                                               | Line                                                                                                                     |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Open, COD                                          | Payment type: COD. Amount payable at delivery: {RefillStatusCurrenRSP}.                                                  |
| Open, paid online in full                          | Payment type: Online. Payment status: {RHpaymentStatus0}. Amount paid: {RHadvancePaid0}. Nothing is payable at delivery. |
| Delivered, COD                                     | Payment type: COD. Cash memo amount: {RHcashMemoAmount0}.                                                                |
| Delivered, payment type blank                      | Cash memo amount: {RHcashMemoAmount0}.                                                                                   |
| Delivered, Online                                  | Payment type: Online. Payment status: {RHpaymentStatus0}. Amount paid: {RHadvancePaid0}.                                 |
| Cancelled, COD                                     | Payment type: COD. No online payment is recorded.                                                                        |
| Cancelled, Online                                  | Payment type: Online. Amount paid: {RHadvancePaid0}.                                                                     |
| No history, `RefillStatusAdvancePayment` above 0 | Amount paid online: {RefillStatusAdvancePayment}.                                                                        |
| No history, open, not paid                         | No online payment is recorded. Amount payable at delivery: {RefillStatusCurrenRSP}.                                      |
| Any other case, or the amount is blank or 0        | Payment details are not available.                                                                                       |

- `RefillStatusCurrenRSP` is the total of the whole order. `RSPperCyl` is the price of one commercial cylinder. Never mix them.
- Never write "No payment is due" because the cash memo is 0. Do not send `RHdiffAmount0`.

## 6. Connection and subsidy lines

- **Connection:** Connection status: {ConsumerDetailsConsumerStatusDesc}. Latest KYC: {ConsumerDetailsLatesteKYCDate}.

Subsidy, domestic only:

| Case                        | Line                                                                             |
| --------------------------- | -------------------------------------------------------------------------------- |
| `SDoptedOutStatus` is Yes | Consumer has opted out of subsidy.                                               |
| Not delivered yet           | Subsidy is not decided until the refill is delivered.                            |
| Transferred                 | Eligible subsidy amount: {SDsubsidyAmountEligible0}. {SDpaymentTransferStatus0}. |
| Delivered, amount 0.00      | No subsidy amount is eligible on this refill.                                    |

## 7. `handoffSummary`

Intent and Context first, then these lines in this order:

| Agent                                                   | Lines                                |
| ------------------------------------------------------- | ------------------------------------ |
| `activeDeliveryAgent`, `postDeliveryAgent`          | Refill                               |
| `bookingEligibleAgent`, `bookingNonEligiblityAgent` | Refill, booking decision, connection |
| `paymentAgent`                                        | Refill, payment                      |
| `connectionServicesAgent`                             | Connection                           |
| `subsidyAgent`                                        | Subsidy                              |
| All others                                              | Intent and Context only              |

Example, commercial, `bookingNonEligiblityAgent`:

    LPG refill was booked on 2026-12-25 10:14:00.000. Refill Order received Successfully, refill will be delivered to you shortly.
    Booked through: IVRS.
    Customer cannot book a new cylinder now. Reason: the previous order is not delivered yet. They can book after it is delivered, up to 3 cylinders.
    Connection status: Active.

## 8. `customerStatus`

Read by `genericInfoComplaintAgent`. Same lines, in this order:

    Refill status: refill line
    Booking status: booking decision; if there is no line, "Customer can book a new cylinder now."
    Payment status: payment line
    Connection status: connection line
    Subsidy status: subsidy line (domestic only)
