# Parcelry

Parcelry is a fictional order platform for neighbourhood parcel shops. A shop
sells packing supplies (boxes, tape) at the counter and online; Parcelry takes
the checkout, records the order, and makes sure the stock is really there
before the customer is told the order is confirmed.

Everything in this repository is a demo. The services are plain Node.js 22
(CommonJS) and use only `node:` built-ins, so there is nothing to install.

## Services

| Service   | Port | Purpose                                     |
| --------- | ---- | ------------------------------------------- |
| gateway   | 8080 | Public entry point for shop clients         |
| orders    | 8081 | Accepts orders and tracks their status      |
| inventory | 8082 | Owns stock levels and stock reservations    |

## Running the services

Each service starts with `node src/index.js` from its own directory. Open one
terminal per service:

```sh
cd services/inventory && node src/index.js
cd services/orders && INVENTORY_URL=http://localhost:8082 node src/index.js
cd services/gateway && ORDERS_URL=http://localhost:8081 node src/index.js
```

Or start the whole stack, including Postgres, with Docker Compose:

```sh
docker compose up
```

Then place an order through the gateway:

```sh
curl -X POST http://localhost:8080/checkout \
  -H 'content-type: application/json' \
  -d '{"sku": "BOX-M", "quantity": 2, "email": "sam@shop.example"}'
```

## How an order flows

1. The shop client sends `POST /checkout` to the gateway.
2. The gateway validates the request and forwards it to the orders service as `POST /orders`.
3. The orders service asks the inventory service to reserve the stock with `POST /inventory/reserve` and waits for the answer.
4. If the stock is reserved, orders stores the order as `confirmed` and the gateway returns it to the client.
5. If the stock cannot be reserved, the order is refused and the client sees an error.

The client can read the order back at any time with `GET /orders/:id` on the gateway.

## Documentation

- `docs/architecture.md`: design goals and the architecture overview.
- `docs/runbook.md`: what to do when something breaks.
- `docs/adr/`: architecture decision records.
