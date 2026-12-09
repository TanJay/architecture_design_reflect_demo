// Inventory storage. Stand-in for a Postgres client: Parcelry has no npm
// dependencies, so rows are kept in memory, but the connection string is
// still read from the environment exactly as a real client would read it.
const DATABASE_URL = process.env.DATABASE_URL || "postgres://parcelry@localhost:5432/parcelry";
console.log(`[inventory] using database ${DATABASE_URL}`);

// The "stock" table, keyed by SKU. Seeded with a few fictional products.
const stock = new Map([
  ["BOX-S", { sku: "BOX-S", name: "Small parcel box", available: 25 }],
  ["BOX-M", { sku: "BOX-M", name: "Medium parcel box", available: 10 }],
  ["BOX-L", { sku: "BOX-L", name: "Large parcel box", available: 3 }],
  ["TAPE-01", { sku: "TAPE-01", name: "Packing tape roll", available: 0 }],
]);

// Fetch one stock row, or null when the SKU is unknown.
function findStock(sku) {
  return stock.get(sku) || null;
}

// Decrease the available count for a SKU and return the updated row.
function decrementStock(sku, quantity) {
  const row = stock.get(sku);
  row.available -= quantity;
  return row;
}

module.exports = { findStock, decrementStock };
