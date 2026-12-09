# ADR 0001: Synchronous stock reservation

## Status

Accepted

## Context

When a customer checks out, Parcelry must set stock aside before it confirms
the order. The orders service owns orders and the inventory service owns
stock, so the two have to cooperate on every checkout. We considered two ways
of doing that: a direct HTTP call from orders to inventory, or a message
broker with events flowing between the two services.

## Decision

The orders service reserves stock with a synchronous HTTP call to the
inventory service (`POST /inventory/reserve`) and waits for the answer. An
order is stored only after the reservation succeeds, so every stored order is
confirmed.

## Consequences

- The flow is easy to follow and to debug: one request, one answer.
- There is no broker to run, which keeps the platform small.
- Checkout depends on inventory being up. If inventory is down or slow, checkout fails or is slow.
- Customers never see a pending order, so the shop client needs no polling.

We will revisit this decision if inventory outages start to block a noticeable share of checkouts.
