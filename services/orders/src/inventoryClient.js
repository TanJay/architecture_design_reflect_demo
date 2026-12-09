// HTTP client for the inventory service. Orders reserves stock with a
// blocking request and only confirms the order when the reservation succeeds.
const INVENTORY_URL = process.env.INVENTORY_URL || "http://localhost:8082";
const TIMEOUT_MS = 3000;

// Ask inventory to reserve stock. Resolves to { ok: true } on success, or
// { ok: false, status, reason } when stock is short or inventory is down.
async function reserveStock(sku, quantity) {
  let response;
  try {
    response = await fetch(INVENTORY_URL + "/inventory/reserve", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sku, quantity }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    console.error(`[orders] inventory service unreachable: ${err.message}`);
    return { ok: false, status: 503, reason: "inventory service unavailable" };
  }

  let payload = {};
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }

  if (response.ok && payload.reserved === true) return { ok: true };
  // Inventory answers 409 for short stock and 404 for an unknown SKU.
  const status = response.status === 404 ? 404 : 409;
  return { ok: false, status, reason: payload.reason || "stock could not be reserved" };
}

module.exports = { reserveStock };
