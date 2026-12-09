// Upstream client for the gateway. The gateway only ever talks to the
// orders service; everything behind orders is hidden from the public edge.
const ORDERS_URL = process.env.ORDERS_URL || "http://localhost:8081";
const TIMEOUT_MS = 5000;

// Call the orders service and return its status code and parsed JSON body.
// Network failures are turned into a 502 so callers get a clean answer.
async function callOrders(method, path, body) {
  const options = {
    method,
    headers: { "content-type": "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  };
  if (body !== undefined) options.body = JSON.stringify(body);

  let response;
  try {
    response = await fetch(ORDERS_URL + path, options);
  } catch (err) {
    console.error(`[gateway] orders service unreachable: ${err.message}`);
    return { status: 502, body: { error: "orders service unavailable" } };
  }

  // Upstream always answers JSON; fall back to an empty object if it does not.
  let payload = {};
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }
  return { status: response.status, body: payload };
}

module.exports = { callOrders };
