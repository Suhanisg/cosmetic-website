const LIVE_STATES = ["shipped", "in_transit", "out_for_delivery"];
const SYNCABLE = ["confirmed", "packed", ...LIVE_STATES];
const RANK = { shipped: 1, in_transit: 2, out_for_delivery: 3, delivered: 4 };

const historyEntry = (status, note, source, location, at) => ({
  status,
  note: note || "",
  location: location || "",
  source: source || "system",
  at: at || new Date(),
});

const awbOf = (order) => (order && (order.awbNumber || order.trackingId)) || "";

module.exports = { LIVE_STATES, SYNCABLE, RANK, historyEntry, awbOf };