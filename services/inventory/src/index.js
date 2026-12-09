// Parcelry inventory service: owns stock levels and reservations.
// Reservations are driven by events; HTTP is only used to read stock levels.
const { createServer, sendJson } = require("./http");
const db = require("./db");
const { reserve } = require("./stock");
const { publish, subscribe } = require("./bus");

const PORT = Number(process.env.PORT || 8082);

// Every placed order asks for stock. Answer with exactly one outcome event.
subscribe("order.placed", (event) => {
  const result = reserve(event.sku, event.quantity);
  if (result.ok) {
    publish("stock.reserved", {
      orderId: event.orderId,
      sku: event.sku,
      quantity: event.quantity,
      email: event.email,
      remaining: result.remaining,
    });
    return;
  }
  console.log(`[inventory] rejected order ${event.orderId}: ${result.reason}`);
  publish("stock.rejected", {
    orderId: event.orderId,
    sku: event.sku,
    quantity: event.quantity,
    email: event.email,
    reason: result.reason,
  });
});

// Report the current stock level for one SKU.
async function getStock(req, res, params) {
  const row = db.findStock(params.sku);
  if (!row) return sendJson(res, 404, { error: "unknown sku" });
  sendJson(res, 200, row);
}

const routes = {
  "GET /inventory/:sku": getStock,
};

createServer(routes).listen(PORT, () => {
  console.log(`[inventory] listening on port ${PORT}`);
});
