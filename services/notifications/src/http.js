// Minimal HTTP helpers for this service: route matching and JSON input/output.
// Routes are declared by the caller as an object keyed by method and path.
const http = require("node:http");

// Match a concrete path against a pattern such as /orders/:id.
// Returns the extracted params, or null when the path does not match.
function matchPath(pattern, path) {
  const want = pattern.split("/").filter(Boolean);
  const got = path.split("/").filter(Boolean);
  if (want.length !== got.length) return null;
  const params = {};
  for (let i = 0; i < want.length; i++) {
    if (want[i].startsWith(":")) params[want[i].slice(1)] = decodeURIComponent(got[i]);
    else if (want[i] !== got[i]) return null;
  }
  return params;
}

// Find the handler registered for this method and URL.
function findRoute(routes, method, url) {
  const path = url.split("?")[0];
  for (const [key, handler] of Object.entries(routes)) {
    const [routeMethod, pattern] = key.split(" ");
    if (routeMethod !== method) continue;
    const params = matchPath(pattern, path);
    if (params) return { handler, params };
  }
  return null;
}

// Read and parse a JSON request body (empty body becomes an empty object).
function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => { raw += chunk; });
    req.on("error", reject);
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error("request body is not valid JSON"), { status: 400 }));
      }
    });
  });
}

function sendJson(res, status, body) {
  const text = JSON.stringify(body);
  res.writeHead(status, { "content-type": "application/json", "content-length": Buffer.byteLength(text) });
  res.end(text);
}

// Build an HTTP server that dispatches to the given routes object.
function createServer(routes) {
  return http.createServer(async (req, res) => {
    try {
      const found = findRoute(routes, req.method, req.url);
      if (!found) return sendJson(res, 404, { error: "not found" });
      await found.handler(req, res, found.params);
    } catch (err) {
      sendJson(res, err.status || 500, { error: err.message });
    }
  });
}

module.exports = { createServer, readJson, sendJson };
