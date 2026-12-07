const Order = require("../models/Order");
const { trackAwb, nextOrderStatus } = require("../utils/delhivery");

const EVERY = 30 * 60 * 1000;
const PAUSE = 400;
let running = false;

async function syncOrder(order) {
  if (!order.trackingId) return order;

  const info = await trackAwb(order.trackingId);
  if (!info) return order;

  const changes = {
    trackingStatus: info.text,
    trackingLocation: info.location,
    trackingUpdatedAt: new Date(),
  };
  const next = nextOrderStatus(order.status, info);
  if (next !== order.status) changes.status = next;

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: order.status },
    changes,
    { returnDocument: "after" }
  );
  return updated || order;
}

async function syncAll() {
  if (running) return;
  running = true;
  try {
    const orders = await Order.find({
      status: { $in: ["packed", "shipped"] },
      trackingId: { $nin: [null, ""] },
    }).limit(200);

    for (const order of orders) {
      try {
        await syncOrder(order);
      } catch (err) {
        console.error(`Tracking failed for ${order.orderNo}:`, err.message);
      }
      await new Promise((resolve) => setTimeout(resolve, PAUSE));
    }
  } finally {
    running = false;
  }
}

function startTrackingSync() {
  if (!process.env.DELHIVERY_API_TOKEN) {
    console.log("Delhivery tracking is off (no token in .env)");
    return;
  }
  setTimeout(syncAll, 10000);
  setInterval(syncAll, EVERY);
  console.log("Delhivery tracking sync is on (every 30 minutes)");
}

module.exports = { syncOrder, startTrackingSync };