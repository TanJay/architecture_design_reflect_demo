// Parcelry notifications service: tells customers what happened to their
// order. It reacts to stock events and has no data of its own.
const { createServer, sendJson } = require("./http");
const { subscribe } = require("./bus");

const PORT = Number(process.env.PORT || 8083);
const FROM = "orders@parcelry.example";

// Count what was handled so the health check shows the service is alive.
const sent = { confirmed: 0, rejected: 0 };

// No mail server in the demo: log the email that would be sent.
function sendEmail(to, subject, text) {
  console.log(`[notifications] email from=${FROM} to=${to} subject="${subject}" text="${text}"`);
}

// The stock is set aside: tell the customer the order is confirmed.
subscribe("stock.reserved", (event) => {
  sendEmail(
    event.email,
    `Your Parcelry order ${event.orderId} is confirmed`,
    `We have set aside ${event.quantity} x ${event.sku} for you.`
  );
  sent.confirmed += 1;
});

// The stock is not there: tell the customer the order did not go through.
subscribe("stock.rejected", (event) => {
  sendEmail(
    event.email,
    `Your Parcelry order ${event.orderId} could not be completed`,
    `We could not reserve ${event.quantity} x ${event.sku}: ${event.reason}.`
  );
  sent.rejected += 1;
});

async function health(req, res) {
  sendJson(res, 200, { status: "ok", sent });
}

const routes = {
  "GET /health": health,
};

createServer(routes).listen(PORT, () => {
  console.log(`[notifications] listening on port ${PORT}`);
});
