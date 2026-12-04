# BPCL Commercial IVRS — Call Flow

Current as of 2026-12-04. The design and its reasons are in [ORCHESTRATION.md](ORCHESTRATION.md);
the diagram is [Flow.mmd](Flow.mmd).

---

# High-Level Call Flow

Every caller is a registered commercial customer calling from their registered number, so there is
no verification step and no number capture.

```text
              ┌──────────────────────────────────────────┐
              │ Commercial IVRS: consumer presses 9      │
              └────────────────────┬─────────────────────┘
                                   ▼
              ┌──────────────────────────────────────────┐
              │ Inbound HTTP                             │
              │ Fetch consumer data using caller number  │
              └────────────────────┬─────────────────────┘
                                   ▼
              ┌──────────────────────────────────────────┐
              │ Default                                  │
              │ • Greet consumer                         │
              │ • Understand intent (no data)            │
              └────────────────────┬─────────────────────┘
                                   │
        ┌──────────────────────────┼──────────────────────────┐
        ▼                          ▼                          ▼
┌─────────────────┐   ┌─────────────────────────┐   ┌──────────────────┐
│ Emergency       │   │ New connection:         │   │ All other        │
│                 │   │ another place, or       │   │ queries          │
│                 │   │ another person/business │   │                  │
└────────┬────────┘   └────────────┬────────────┘   └────────┬─────────┘
         ▼                         ▼                         ▼
   emergencyAgent          newConnectionAgent          Intent Routing
```

---

# Intent Routing

```
Detected Intent
      │
      ├──── Booking
      ├──── Delivery
      ├──── Payment and price
      ├──── Connection Services (changes at the place where they already get gas)
      └──── Generic Information & Complaint
```

Unsure whether a request is for the place they already have or a new place → one question:
"Is this for the place where you already get gas, or for a new place?"

---

# Booking Flow

Only an inactive connection blocks a booking. No KYC rule, no booking gap, and an open order does
not block.

```
{{ConsumerDetailsConsumerStatusDesc}} == "Active" ?
        │
 ┌──────┴───────┐
No             Yes
 │              │
 ▼              ▼
bookingNon     bookingEligible
Eligibility    Agent
Agent
```

---

# Delivery Flow

```
Refill booking on record ?
        │
 ┌──────┴────────────────────┐
Yes                          No (none, or cancelled)
 │                            │
 ▼                            ▼
{{RefillStatusBookingClearDate}}     {{ConsumerDetailsConsumerStatusDesc}} == "Active" ?
>= Today ?                                   │
 │                                    ┌──────┴───────┐
 ┌──────┴───────┐                    No             Yes
Yes            No                     │              │
 │              │                     ▼              ▼
 ▼              ▼               bookingNon      bookingEligible
active        post              Eligibility     Agent
Delivery      Delivery          Agent
Agent         Agent
```

With no booking on record, the booking agents answer the delivery question themselves (no refill
on its way, or the last one delivered on its date) and never switch it.

---

# Payment Flow

```
Detected Intent (payment, refund, overcharge, price)
        │
        ▼
  paymentAgent
   • price of one cylinder ......... {{RSPperCyl}}
   • amount payable for the order .. cash memo amount in handoffSummary
```

The two are never derived from each other. Taxes and charges are included in `{{RSPperCyl}}`,
and that is said only when the consumer asks.

---

# Connection Services Flow

```
Detected Intent
      │
      ▼
connectionServicesAgent
```

---

# New Connection Flow

```
Detected Intent (another place, another person or business, conversion, moving from another company)
      │
      ▼
newConnectionAgent  (commerciallpg.in request; "enter your existing consumer number")
```

---

# Generic Information & Complaint Flow

```
Detected Intent
      │
      ▼
genericInfoComplaintAgent  (always reads {{customerStatus}})
```

---

# Multi-Intent Flow

```
Current Agent
      │
      ▼
Consumer asks about another topic?
      │
 ┌────┴─────┐
No         Yes
 │          │
 ▼          ▼
close     routingAgent
question       │
 │             ▼
 ▼        Detect new intent
callhangup()   │
               ▼
        Switch gate → the relevant agent
```

An agent's own topic is never switched; it is answered.

---

# Runtime Variables

## Consumer Details

- `{{ConsumerDetailsConsumerStatusDesc}}`
- `{{ConsumerDetailsConsumerName}}`, `{{ConsumerDetailsConsumerNumber}}`, `{{ConsumerDetailsConsumerAddress}}`
- `{{ConsumerDetailsDistributorName}}`, `{{ConsumerDetailsDistributorAddress}}`,
  `{{ConsumerDetailsDistMobileNumber1}}`, `{{ConsumerDetailsDistMobileNumber2}}`

## Refill Status

- `{{RefillStatusBookDate}}`
- `{{RefillStatusBookingClearDate}}`
- `{{RefillStatusCashMemoAmount}}`

## Price (paymentAgent only)

- `{{RSPperCyl}}`

## Generic (genericInfoComplaintAgent only)

- `{{customerStatus}}`

The BPCL API may still return KYC and "next refill after N days" wording. Nothing on this line
acts on it.

---

# Call Completion

```
Consumer's topic done → close question → closing line in callhangup's preToolMessage → callhangup()
```

Post-call, on every Vaani call: `postCallAnalysisFlat` (what happened), then `vaaniQA` (what Vaani
did wrong).
