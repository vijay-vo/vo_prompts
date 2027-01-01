# BPCL data rules

How BPCL's data becomes `handoffSummary` and `customerStatus`, and which agent gets the call.
Agreed 2026-12-31, updated 2027-01-01.

## 1. Basic rules

- Use BPCL's exact values. Do not convert or reword them.
- Talk about the latest booking only.
- Leave out anything blank, `NA` or 0. Only missing payment details are mentioned.
- Use refill history (`RH...0`) only if `RHorderNo0` = `RefillStatusOrderNo`. One exception: in section 5 any
  "Delivered" history record gives a delivery date, even for another order.
- **Commercial** = `ConsumerDetailsConsumerTypeDesc` is Commercial. Every other type is **domestic**.
  If it is blank: Commercial on the commercial line, domestic on CRC.
- **No record:** none of the lines below. CRC sends the call to `getConsumerDetails`, and to
  `unregisteredComplaintAgent` if no record is found. Commercial callers are always registered.

## 2. Order state

Work this out first. Every line below uses it. `blank` means empty, null, `NA` or 0. Compare dates without the time.

```
messageDate = the date after "delivered on" in RefillStatusReturnMsg   (DD-MM-YYYY)
sameOrder   = RefillStatusOrderNo is not blank and RefillStatusOrderNo == RHorderNo0

# The "delivered" message is about the previous cylinder
oldMessage  = messageDate exists and messageDate < RefillStatusBookDate

isCancelled = (sameOrder and RHstatus0 == "Cancelled")
              or RefillStatusReturnMsg contains "Refill Order Cancelled"

isOpen      = not isCancelled and (
                RefillStatusReturnMsg contains any of:
                  "Refill Order received Successfully"
                  "Refill Order And Payment received Successfully"
                  "Refill Order has been planned for Delivery"
                  "Previous delivery attempt unsuccessful"
                or ((oldMessage or RefillStatusReturnMsg is blank)
                    and sameOrder and RHstatus0 in ["Pending", "In Process"])
              )

isDelivered = not isCancelled and (
                (messageDate exists and not oldMessage)
                or ((oldMessage or RefillStatusReturnMsg is blank)
                    and sameOrder and RHstatus0 == "Delivered")
              )

# Status of the latest order is unknown. It is not open, but the waiting days count from its booking date
noHistory   = oldMessage and not sameOrder
isCommercial = ConsumerDetailsConsumerTypeDesc == "Commercial"
               or (ConsumerDetailsConsumerTypeDesc is blank and the call is on the commercial line)
```

Date formats: `RefillStatusBookDate` and `ConsumerDetailsLatesteKYCDate` are YYYY-MM-DD, `RHdeliveryDate0` is M/D/YYYY.

## 3. Routing

```
if gas leak or fire:                                   emergencyAgent   (always first)
else if booking:                                       bookingEligibleAgent or bookingNonEligiblityAgent (section 5)
else if delivery:
    if isDelivered:                                    postDeliveryAgent
    else:                                              activeDeliveryAgent   (also for "No refill found for the consumer")
else if payment, price or refund:                      paymentAgent
else if subsidy and not isCommercial:                  subsidyAgent
else if a change to the connection, or KYC:            connectionServicesAgent
else if new connection, Lite or Lite zip:              newConnectionAgent
else if complaint status, distributor or general:      genericInfoComplaintAgent
else:                                                  routingAgent
```

The same check runs on every switch between agents. `eligibleDeliveryAgent` and `notEligibleDeliveryAgent` are not used.

## 4. Refill line

```
if RefillStatusBookDate is blank:
    refillLine = "{RefillStatusReturnMsg}"
else if sameOrder and RHstatus0 == "Cancelled":
    refillLine = "LPG refill was booked on {RefillStatusBookDate}. Status: {RHstatus0}."
else if (oldMessage or RefillStatusReturnMsg is blank) and sameOrder and RHstatus0 is not blank:
    refillLine = "LPG refill was booked on {RefillStatusBookDate}. Status: {RHstatus0}."
else if oldMessage:
    refillLine = "LPG refill was booked on {RefillStatusBookDate}. Delivery status is not available now."
else:
    refillLine = "LPG refill was booked on {RefillStatusBookDate}. Status: {RefillStatusReturnMsg}"

if sameOrder and RHrefillType0 is not blank:
    if RHrefillType0 == "SV Refill":     # cylinder given with a new or added connection
        add "Refill type: SV Refill."
    else:                                # IVRS, Missed Call, Web
        add "Booked through: {RHrefillType0}."
```

## 5. Booking decision

```
# Waiting days (domestic)
waitDays = 45 if ConsumerDetailsDistributorType in ["GR", "DK"] else 25

startDate = latest of: messageDate, RHdeliveryDate0 if RHstatus0 == "Delivered",
            and RefillStatusBookDate if noHistory
if none and not isCancelled:  startDate = RefillStatusBookDate
if none:                      gapToNextBooking = 0
else:                         gapToNextBooking = waitDays - (today - startDate)

# KYC, for every type that starts with "Dom"
lastDelivery = latest of: messageDate, and RHdeliveryDate0 if RHstatus0 == "Delivered"

kycReason = none
if ConsumerDetailsConsumerTypeDesc starts with "Dom":
    if ConsumerDetailsLatesteKYCDate is blank:
        kycReason = "KYC date is not available"
    else if lastDelivery exists and is more than 9 months ago
            and ConsumerDetailsLatesteKYCDate is more than 9 months ago:
        kycReason = "no refill was taken in the last 9 months, so KYC is needed again"

# Decision, for both
if ConsumerDetailsConsumerStatusDesc is not blank and != "Active":     (any letter case)
    bookingLine = "Customer cannot book a new cylinder now. Reason: connection status is {ConsumerDetailsConsumerStatusDesc}."
    agent = bookingNonEligiblityAgent

else if isCommercial:
    if isOpen:
        bookingLine = "Customer cannot book a new cylinder now. Reason: the previous order is not delivered yet. They can book after it is delivered, up to {ConsumerDetailsNoOfCylinder} cylinders."
        agent = bookingNonEligiblityAgent
    else:
        bookingLine = "Customer can book up to {ConsumerDetailsNoOfCylinder} cylinders."
        agent = bookingEligibleAgent

else:   # domestic
    if isOpen:
        bookingLine = "Customer cannot book a new cylinder now. Reason: the previous order is not delivered yet."
        agent = bookingNonEligiblityAgent
    else if gapToNextBooking > 0:
        bookingLine = "Customer cannot book a new cylinder now. Reason: next refill can happen after {gapToNextBooking} days."
        agent = bookingNonEligiblityAgent
    else if kycReason exists:
        bookingLine = "Booking may be blocked. Reason: {kycReason}."
        agent = bookingNonEligiblityAgent
    else:
        bookingLine = none
        agent = bookingEligibleAgent
```

If `ConsumerDetailsNoOfCylinder` is blank, leave the number out. Never write the previous delivery date.
Do not count from `RefillStatusBookingClearDate`.
For the two KYC reasons always write "Booking may be blocked", never "cannot book": BPCL has delivered such bookings.
An old KYC date alone never blocks booking. Do not use `gapToNextKyc`.

## 6. Payment line

```
if sameOrder and RHpaymentType0 == "Online" and RHadvancePaid0 is not blank:
    paymentLine = "Payment type: Online. Payment status: {RHpaymentStatus0}. Amount paid: {RHadvancePaid0}."
    if isOpen and RefillStatusCurrenRSP is not blank and RHadvancePaid0 >= RefillStatusCurrenRSP:
        add "Nothing is payable at delivery."

else if isCancelled and sameOrder and RHpaymentType0 == "COD":
    paymentLine = "Payment type: COD. No online payment is recorded."

else if isOpen and RefillStatusAdvancePayment is not blank:
    paymentLine = "Amount paid online: {RefillStatusAdvancePayment}."

else if isOpen and RefillStatusCurrenRSP is not blank:
    if sameOrder and RHpaymentType0 == "COD":
        paymentLine = "Payment type: COD. Amount payable at delivery: {RefillStatusCurrenRSP}."
    else:
        paymentLine = "No online payment is recorded. Amount payable at delivery: {RefillStatusCurrenRSP}."

else if isDelivered and sameOrder and RHcashMemoAmount0 is not blank:
    paymentLine = "Cash memo amount: {RHcashMemoAmount0}."
    if RHpaymentType0 == "COD":  put "Payment type: COD." before it

else:
    paymentLine = "Payment details are not available."
```

- `RefillStatusCurrenRSP` is the total of the whole order. `RSPperCyl` is the price of one commercial cylinder. Never mix them.
- Never write "No payment is due" because the cash memo is 0. Do not send `RHdiffAmount0`.

## 7. Connection and subsidy lines

```
connectionLine = "Connection status: {ConsumerDetailsConsumerStatusDesc}. Latest KYC: {ConsumerDetailsLatesteKYCDate}."
                 (leave out the part that is blank; no KYC part for commercial)

# Subsidy, domestic only
if SDoptedOutStatus == "Yes":
    subsidyLine = "Consumer has opted out of subsidy."
else if isOpen:
    subsidyLine = "Subsidy is not decided until the refill is delivered."
else if isDelivered and SDpaymentTransferStatus0 contains "Subsidy Transfered":
    subsidyLine = "Eligible subsidy amount: {SDsubsidyAmountEligible0}. {SDpaymentTransferStatus0}."
else if isDelivered and SDsubsidyAmountEligible0 == "0.00":
    subsidyLine = "No subsidy amount is eligible on this refill."
else:
    subsidyLine = none
```

## 8. `handoffSummary`

Intent and Context first, then these lines in this order:

```
activeDeliveryAgent, postDeliveryAgent:            refillLine
bookingEligibleAgent, bookingNonEligiblityAgent:   refillLine, bookingLine, connectionLine
paymentAgent:                                      refillLine, paymentLine
connectionServicesAgent:                           connectionLine
subsidyAgent:                                      subsidyLine
all others:                                        Intent and Context only
```

Example, commercial, `bookingNonEligiblityAgent`:

LPG refill was booked on 2026-12-25 10:14:00.000. Status: Refill Order received Successfully, refill will be delivered to you shortly. Booked through: IVRS. Customer cannot book a new cylinder now. Reason: the previous order is not delivered yet. They can book after it is delivered, up to 3 cylinders. Connection status: Active.

## 9. `customerStatus`

Read by `genericInfoComplaintAgent`. Same lines, in this order:

```
Refill status:      refillLine
Booking status:     bookingLine, or "Customer can book a new cylinder now." if none
Payment status:     paymentLine
Connection status:  connectionLine
Subsidy status:     subsidyLine   (domestic only)
```
