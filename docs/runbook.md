# Parcelry on-call runbook

This runbook is for whoever is on call for Parcelry. Start at the section that
matches the symptom; every section ends with what to do if the steps do not help.

## Services

- gateway
- orders
- inventory

## Starting and stopping

1. Start the full stack with `docker compose up -d` from the repository root.
2. Check that every container is running with `docker compose ps`.
3. Restart a single service with `docker compose restart <service>`.
4. Stop everything with `docker compose down`. Order and stock data live in Postgres and survive a restart of the services.

## Checkout is failing

Symptom: shops report errors at checkout, or the gateway returns 5xx for `POST /checkout`.

1. Check that orders can reach inventory: `curl -X POST $INVENTORY_URL/inventory/reserve`.
2. Restart the inventory service; orders will retry the reserve call on the next request.
3. If the gateway answers 502, the orders service itself is down: restart it and check its logs.
4. If checkout answers 409, nothing is broken: the shop is out of stock for that SKU.

## Stock looks wrong

Symptom: a shop says an item is on the shelf but Parcelry refuses the order, or the other way round.

1. Read the current level from the inventory service: `curl $INVENTORY_URL/inventory/<sku>`.
2. Compare it with the reservations in the inventory logs for that SKU.
3. If the numbers disagree, correct the stock row in Postgres and note the correction in the shift log.

## Escalation

1. If a problem lasts longer than 30 minutes, page the platform lead.
2. If order or stock data may have been lost, stop the affected service first and then page the platform lead.
3. After every incident, add what you learned to this runbook.
