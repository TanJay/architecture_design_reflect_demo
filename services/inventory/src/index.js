// Parcelry inventory service: owns stock levels and reservations.
const { createServer, readJson, sendJson } = require("./http");
const db = require("./db");
const { reserve } = require("./stock");

const PORT = Number(process.env.PORT || 8082);

// Map a failed reservation to an HTTP status code.
const FAILURE_STATUS = { invalid: 400, unknown_sku: 404, insufficient: 409 };

// Reserve stock for an order. Called by the orders service.
async function reserveStock(req, res) {
  const body = await readJson(req);
  const result = reserve(body.sku, body.quantity);
  if (!result.ok) {
    return sendJson(res, FAILURE_STATUS[result.code], { reserved: false, reason: result.reason });
  }
  sendJson(res, 200, { reserved: true, sku: body.sku, remaining: result.remaining });
}

// Report the current stock level for one SKU.
async function getStock(req, res, params) {
  const row = db.findStock(params.sku);
  if (!row) return sendJson(res, 404, { error: "unknown sku" });
  sendJson(res, 200, row);
}

const routes = {
  "POST /inventory/reserve": reserveStock,
  "GET /inventory/:sku": getStock,
};

createServer(routes).listen(PORT, () => {
  console.log(`[inventory] listening on port ${PORT}`);
});
