// Stock reservation rules, kept apart from transport so they are easy to test.
const db = require("./db");

// Try to reserve a quantity of a SKU.
// Returns { ok: true, remaining } or { ok: false, code, reason }.
function reserve(sku, quantity) {
  if (typeof sku !== "string" || sku === "") {
    return { ok: false, code: "invalid", reason: "sku is required" };
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    return { ok: false, code: "invalid", reason: "quantity must be a positive integer" };
  }

  const row = db.findStock(sku);
  if (!row) {
    return { ok: false, code: "unknown_sku", reason: `unknown sku ${sku}` };
  }
  if (row.available < quantity) {
    return {
      ok: false,
      code: "insufficient",
      reason: `only ${row.available} of ${sku} available, ${quantity} requested`,
    };
  }

  const updated = db.decrementStock(sku, quantity);
  console.log(`[inventory] reserved ${quantity} x ${sku}, ${updated.available} left`);
  return { ok: true, remaining: updated.available };
}

module.exports = { reserve };
