// Parcelry gateway: the public entry point for parcel-shop clients.
// It validates the checkout request shape and forwards it to the orders service.
const { createServer, readJson, sendJson } = require("./http");
const { callOrders } = require("./upstream");

const PORT = Number(process.env.PORT || 8080);

// Reject obviously malformed checkouts before they reach the backend.
function checkoutProblem(body) {
  if (typeof body.sku !== "string" || body.sku === "") return "sku is required";
  if (!Number.isInteger(body.quantity) || body.quantity < 1) return "quantity must be a positive integer";
  if (typeof body.email !== "string" || !body.email.includes("@")) return "email is required";
  return null;
}

// A checkout becomes a new order in the orders service.
async function checkout(req, res) {
  const body = await readJson(req);
  const problem = checkoutProblem(body);
  if (problem) return sendJson(res, 400, { error: problem });

  const order = { sku: body.sku, quantity: body.quantity, email: body.email };
  const upstream = await callOrders("POST", "/orders", order);
  sendJson(res, upstream.status, upstream.body);
}

// Look up an order so the shop can show its status to the customer.
async function getOrder(req, res, params) {
  const upstream = await callOrders("GET", "/orders/" + encodeURIComponent(params.id));
  sendJson(res, upstream.status, upstream.body);
}

const routes = {
  "POST /checkout": checkout,
  "GET /orders/:id": getOrder,
};

createServer(routes).listen(PORT, () => {
  console.log(`[gateway] listening on port ${PORT}`);
});
