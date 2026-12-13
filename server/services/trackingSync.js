const Order = require("../models/Order");
const { trackAwb, nextOrderStatus } = require("../utils/delhivery");
const { SYNCABLE, RANK, historyEntry, awbOf } = require("../utils/orderHelpers");

const EVERY = 30 * 60 * 1000;
const PAUSE = 400;
let running = false;

async function syncOrder(order) {
  const awb = awbOf(order);
  if (!awb) return order;

  const info = await trackAwb(awb);
  if (!info) return order;

  const now = new Date();
  const when = info.at || now;
  const next = nextOrderStatus(order.status, info);
  const statusChanged = next !== order.status;
  const scanChanged =
    info.text !== (order.trackingStatus || "") || info.location !== (order.trackingLocation || "");

  const set = {
    trackingStatus: info.text,
    trackingLocation: info.location,
    trackingUpdatedAt: now,
  };

  if (statusChanged) {
    set.status = next;
    if (!order.shippedAt && (RANK[next] || next === "rto")) set.shippedAt = when;
    if (next === "delivered") set.deliveredAt = when;
  }

  const update = { $set: set };
  if (statusChanged || scanChanged) {
    update.$push = { statusHistory: historyEntry(next, info.text, "courier", info.location, when) };
  }

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: order.status },
    update,
    { returnDocument: "after" }
  );
  return updated || order;
}

async function syncAll() {
  if (running) return;
  running = true;
  try {
    const orders = await Order.find({
      status: { $in: SYNCABLE },
      $or: [{ awbNumber: { $nin: [null, ""] } }, { trackingId: { $nin: [null, ""] } }],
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

module.exports = { syncOrder, syncAll, startTrackingSync };