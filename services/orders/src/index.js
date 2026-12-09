// Parcelry orders service: accepts orders and remembers their status.
// An order starts as pending; stock is reserved asynchronously and the
// outcome arrives later as an event that settles the order.
const { createServer, readJson, sendJson } = require("./http");
const db = require("./db");
const { publish, subscribe } = require("./bus");

const PORT = Number(process.env.PORT || 8081);

function orderProblem(body) {
  if (typeof body.sku !== "string" || body.sku === "") return "sku is required";
  if (!Number.isInteger(body.quantity) || body.quantity < 1) return "quantity must be a positive integer";
  if (typeof body.email !== "string" || body.email === "") return "email is required";
  return null;
}

// Place an order: store it as pending and announce it. The caller gets
// 202 Accepted and reads the final status later with a GET.
async function createOrder(req, res) {
  const body = await readJson(req);
  const problem = orderProblem(body);
  if (problem) return sendJson(res, 400, { error: problem });

  const order = db.insertOrder({
    sku: body.sku,
    quantity: body.quantity,
    email: body.email,
    status: "pending",
  });
  publish("order.placed", {
    orderId: order.id,
    sku: order.sku,
    quantity: order.quantity,
    email: order.email,
  });
  console.log(`[orders] order ${order.id} placed, waiting for stock`);
  sendJson(res, 202, order);
}

async function getOrder(req, res, params) {
  const order = db.findOrder(params.id);
  if (!order) return sendJson(res, 404, { error: "order not found" });
  sendJson(res, 200, order);
}

// Stock was set aside: the order is confirmed.
subscribe("stock.reserved", (event) => {
  const order = db.settleOrder(event.orderId, "confirmed");
  if (order) console.log(`[orders] order ${order.id} confirmed`);
});

// Stock could not be set aside: the order is rejected.
subscribe("stock.rejected", (event) => {
  const order = db.settleOrder(event.orderId, "rejected", event.reason);
  if (order) console.log(`[orders] order ${order.id} rejected: ${event.reason}`);
});

const routes = {
  "POST /orders": createOrder,
  "GET /orders/:id": getOrder,
};

createServer(routes).listen(PORT, () => {
  console.log(`[orders] listening on port ${PORT}`);
});
