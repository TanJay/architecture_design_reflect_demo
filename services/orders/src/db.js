// Orders storage. Stand-in for a Postgres client: Parcelry has no npm
// dependencies, so rows are kept in memory, but the connection string is
// still read from the environment exactly as a real client would read it.
const DATABASE_URL = process.env.DATABASE_URL || "postgres://parcelry@localhost:5432/parcelry";
console.log(`[orders] using database ${DATABASE_URL}`);

// The "orders" table, keyed by order id.
const orders = new Map();
let nextId = 1;

// Insert a new order row and return it.
function insertOrder(fields) {
  const order = {
    id: "ord-" + String(nextId++).padStart(4, "0"),
    sku: fields.sku,
    quantity: fields.quantity,
    email: fields.email,
    status: fields.status,
    createdAt: new Date().toISOString(),
  };
  orders.set(order.id, order);
  return order;
}

// Fetch one order row, or null when the id is unknown.
function findOrder(id) {
  return orders.get(id) || null;
}

module.exports = { insertOrder, findOrder };
