// Parcelry orders service: accepts orders and remembers their status.
// Stock is reserved in the inventory service before an order is confirmed.
const { createServer, readJson, sendJson } = require("./http");
const db = require("./db");
const { reserveStock } = require("./inventoryClient");

const PORT = Number(process.env.PORT || 8081);

function orderProblem(body) {
  if (typeof body.sku !== "string" || body.sku === "") return "sku is required";
  if (!Number.isInteger(body.quantity) || body.quantity < 1) return "quantity must be a positive integer";
  if (typeof body.email !== "string" || body.email === "") return "email is required";
  return null;
}

// Place an order: reserve stock first, then store the confirmed order.
// If the reservation fails for any reason the order is refused.
async function createOrder(req, res) {
  const body = await readJson(req);
  const problem = orderProblem(body);
  if (problem) return sendJson(res, 400, { error: problem });

  const reservation = await reserveStock(body.sku, body.quantity);
  if (!reservation.ok) {
    console.log(`[orders] order refused for ${body.sku}: ${reservation.reason}`);
    return sendJson(res, reservation.status, { error: reservation.reason });
  }

  const order = db.insertOrder({
    sku: body.sku,
    quantity: body.quantity,
    email: body.email,
    status: "confirmed",
  });
  console.log(`[orders] order ${order.id} confirmed`);
  sendJson(res, 201, order);
}

async function getOrder(req, res, params) {
  const order = db.findOrder(params.id);
  if (!order) return sendJson(res, 404, { error: "order not found" });
  sendJson(res, 200, order);
}

const routes = {
  "POST /orders": createOrder,
  "GET /orders/:id": getOrder,
};

createServer(routes).listen(PORT, () => {
  console.log(`[orders] listening on port ${PORT}`);
});
