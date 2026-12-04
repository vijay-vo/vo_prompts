# BPCL Commercial IVRS — Orchestration

How calls on the commercial line (press 9 on Bharat Petroleum's commercial IVRS) move between the
11 live agents in `prompts/`. Current as of 2026-12-04 (branch `ivrs-commercial-registered`).
Every change behind this design is a row in [../../CHANNELS.md](../../CHANNELS.md): COMM-REG-01,
COMM-NEWPLACE-01, COMM-BOOK-01, COMM-NC-01, COMM-PCA-01, COMM-PRICE-02, COMM-NOBOOK-01.

---

## 1. The core idea: two layers

**The model decides the topic. The platform decides the agent.**

`Default` greets the consumer and classifies the query into a topic: booking, delivery, payment,
connection services, new connection, generic, or emergency. It holds no consumer data and fetches
none, so it never picks a leaf by data.

The **switch gate**, platform code in the `switchagent` handler, takes that topic, reads the
consumer's injected record, and returns one concrete agent. Every status check lives there, never
in a prompt.

---

## 2. Every caller is registered

The IVRS offers press 9 only to registered commercial customers, and they call from their
registered number. The inbound HTTP fetch loads their record before the call reaches Vaani.

- There is no number capture, no lookup tool and no no-record path on this line.
  `getConsumerDetails` and `unregisteredComplaintAgent` are deleted (COMM-REG-01).
- If the inbound fetch fails, the call cannot run on this line anyway, so no prompt recovers from it.
- No agent asks the consumer for their mobile number, consumer number or any other identifier.

---

## 3. Agent registry

| agentName | Role | Tools |
|---|---|---|
| `Default` | Greeting, emergency interrupt, triage. Never hangs up. No data, no variables. | switchagent |
| `routingAgent` | Mid-call re-router: silent by default, speaks only to clarify, redirect, answer who-are-you, or run the out-of-scope ladder. | switchagent, callhangup |
| `emergencyAgent` | Gas hazard. Owns the call while a hazard is live. | switchagent |
| `bookingEligibleAgent` | Active connection; the booking attempt did not go through. Also a delivery question with no refill on its way. | switchagent, callhangup, bpcl_create_complaint, bpcl_complaint_status |
| `bookingNonEligibilityAgent` | Connection not active; explains why a booking does not go through. Also a delivery question with no refill on its way. | same |
| `activeDeliveryAgent` | Booking exists, delivery date still ahead. | same |
| `postDeliveryAgent` | Booking exists, delivery date passed. | same |
| `paymentAgent` | Payment, refund, overcharge, price. The only agent with `{{RSPperCyl}}`. | same |
| `connectionServicesAgent` | Changes at the place where they already get gas: more cylinders, pack size, LOT or bulk; address, name, mobile, KYC, surrender, reactivation, block; "what is my consumer number". | same |
| `newConnectionAgent` | A new connection at another place, or for another person or business; conversion; moving from another company; a request already on commerciallpg.in. No consumer number, no complaint tools. | switchagent, callhangup |
| `genericInfoComplaintAgent` | Everything no other agent owns. Always has `{{customerStatus}}` and always answers from it. | switchagent, callhangup, bpcl_create_complaint, bpcl_complaint_status |

Post-call, on every Vaani call, in this order:
- `postCallAnalysisFlat`: what happened on the call.
- `vaaniQA`: what Vaani did wrong.

**Removed from this line:** `getConsumerDetails`, `unregisteredComplaintAgent`,
`eligibleDeliveryAgent`, `notEligibleDeliveryAgent`, `subsidyAgent`. No prompt names them or
their tools (`validatecontactno`, `bpcl_fetch_all_api`, `bpcl_get_consumer_details`,
`bpcl_check_refill_status`, `bpcl_get_refill_history`, `bpcl_create_unregistered_complaint`,
`updateContact`, `get_pincode_data`). There is no human transfer on this line.

---

## 4. The switch gate

```
function gate(topic, record):

    if topic == EMERGENCY:            return emergencyAgent
    if topic == NEW_CONNECTION:       return newConnectionAgent

    switch topic:
        BOOKING:             return resolveBooking(record)
        DELIVERY:            return resolveDelivery(record)
        PAYMENT:             return paymentAgent
        CONNECTION_SERVICES: return connectionServicesAgent
        GENERIC:             return genericInfoComplaintAgent
```

### Booking: only an inactive connection blocks

Bharat Petroleum sets no booking gap, no quota and no KYC rule for commercial customers, and an
order not yet delivered does not stop a new booking (COMM-BOOK-01).

```
function resolveBooking(record):
    if record.consumerStatusDesc == "Active":  return bookingEligibleAgent
    else:                                      return bookingNonEligibilityAgent
```

The BPCL API may still return "not eligible", "next refill after N days" or KYC wording. The gate
ignores it, and both booking agents are told to ignore it and never speak it.

### Delivery

```
function resolveDelivery(record):
    if record has a refill booking:
        if record.bookingClearDate >= today:   return activeDeliveryAgent
        else:                                  return postDeliveryAgent
    # no booking on record (a cancelled order counts as none)
    return resolveBooking(record)
```

**No booking on record goes to the booking agents (COMM-NOBOOK-01).** They answer the delivery
question themselves, from the record:
- a refill on its way;
- the last refill delivered, with its date;
- or no refill on its way.

Then `bookingEligibleAgent` says the consumer can book on the commercial IVRS, and
`bookingNonEligibilityAgent` gives the reason a booking does not go through. They never switch
this question. That matters: switching it would go to `routingAgent`, whose gate sends it straight
back. A refill the consumer says never came is believed and registered with "others".

**An open order and a new booking.**
- If the consumer asks whether they can book another while one has not come, the answer is yes.
- No agent suggests a new booking on its own during a delivery-status conversation.

### New connection versus a change: the place decides

Every caller already gets Bharat Gas commercial cylinders, so that tells the agents nothing
(COMM-NEWPLACE-01).

| Request | Agent |
|---|---|
| Gas at another place (second outlet, branch, kitchen, factory, site), or a connection for another person or business | `newConnectionAgent` |
| More cylinders, another pack size, LOT or bulk at the place where they already get gas | `connectionServicesAgent` |
| Cannot tell | One question: "Is this for the place where you already get gas, or for a new place?" |

`newConnectionAgent` tells a registered customer to enter their existing consumer number on the
commerciallpg.in form. It never reads one out.

### Price

| Question | Source | Agent |
|---|---|---|
| "What is the price of a cylinder?" | `{{RSPperCyl}}`: this consumer's current price for one cylinder of the one size on their connection, set by BPCL officials, taxes and charges included | `paymentAgent` |
| "How much do I pay at delivery?" | The cash-memo amount payable in `handoffSummary`, for the whole order (can be several cylinders) | `paymentAgent` |

The two figures are never multiplied, divided or derived from each other.
- **The one-cylinder price.** She says "The current price of your one LPG cylinder is [RSPperCyl]".
  - If asked about a size, she says she holds only the price for the cylinder registered on their
    connection.
  - She says the price includes taxes and charges only when the consumer asks about taxes or charges.
- **No value.** If `{{RSPperCyl}}` is empty or broken, she points to the commerciallpg.in LPG
  Prices page.
- **Other agents.** No other agent holds a price. Default and routingAgent route every price
  question to payment.

---

## 5. Mid-call re-routing

A leaf never picks the next agent. For another topic, it calls `switchagent(routingAgent)` with a
`handoffSummary`. `routingAgent` re-classifies and re-enters the gate. Rules:
- **Own topic.** A leaf never switches its own topic (COMM-OWN-01). It answers it, and asks what the
  problem is when unsure.
- **No route back.** Nothing routes back to `Default`, and `routingAgent` never routes to itself.

---

## 6. Emergency overrides everything

A gas hazard in any agent at any moment switches to `emergencyAgent`, bypassing the gate.
- **While the hazard is live**, it cannot switch and cannot hang up.
- **Afterwards**, once the consumer is safe or the alarm proves false, it hands back to
  `routingAgent`.
- **What counts as a hazard:** the words "emergency" or "urgent" alone are not one, so Vaani asks
  once.
- **Helpline:** 1906, digit by digit.

---

## 7. Who may end the call

| Agent | `callhangup`? | When |
|---|---|---|
| `Default` | Never | It has no closing sequence |
| `emergencyAgent` | Never | Not while a hazard is live |
| `routingAgent` | Yes | Only after the full out-of-scope ladder |
| Every leaf, `newConnectionAgent` included | Yes | After the close question, once the consumer's topic is done |

The closing line goes only in `callhangup`'s `preToolMessage`, in the consumer's language.
