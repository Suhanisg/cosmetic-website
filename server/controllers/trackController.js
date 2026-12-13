const Order = require("../models/Order");
const { syncOrder } = require("../services/trackingSync");
const { LIVE_STATES, awbOf } = require("../utils/orderHelpers");

const STALE_MS = 10 * 60 * 1000;

const fail = (message, statusCode) => Object.assign(new Error(message), { statusCode });

const shape = (order) => {
  const awb = awbOf(order);
  return {
    orderNo: order.orderNo,
    status: order.status,
    awbNumber: awb || null,
    courierName: awb ? order.courierName || "Delhivery" : null,
    // VERIFY: public Delhivery tracking page URL format.
    trackUrl: awb ? `https://www.delhivery.com/track/package/${encodeURIComponent(awb)}` : null,
    estimatedDelivery:
      order.estimatedDeliveryRange && order.estimatedDeliveryRange.label
        ? order.estimatedDeliveryRange.label
        : null,
    shippedAt: order.shippedAt || null,
    deliveredAt: order.deliveredAt || null,
    lastUpdate: order.trackingStatus
      ? {
          text: order.trackingStatus,
          location: order.trackingLocation || "",
          at: order.trackingUpdatedAt || null,
        }
      : null,
    payment: {
      method: order.method,
      payOnDelivery: order.method === "cod" ? order.payOnDelivery : 0,
    },
    history: (order.statusHistory || [])
      .map((h) => ({
        status: h.status,
        at: h.at,
        location: h.location || "",
        note: h.source === "courier" ? h.note : "",
      }))
      .sort((a, b) => new Date(b.at) - new Date(a.at)),
  };
};

exports.lookup = async (req, res) => {
  const orderNo = String(req.query.orderNo || "")
    .trim()
    .replace(/^#/, "")
    .toUpperCase();
  const phone = String(req.query.phone || "")
    .replace(/\D/g, "")
    .slice(-10);

  if (!orderNo || !/^[6-9]\d{9}$/.test(phone)) {
    throw fail("Enter your order ID and the 10 digit mobile number used for the order.", 400);
  }

  let order = await Order.findOne({
    orderNo,
    "address.phone": phone,
    status: { $ne: "pending_payment" },
  });
  if (!order) throw fail("We could not find an order with these details.", 404);

  const stale =
    !order.trackingUpdatedAt || Date.now() - new Date(order.trackingUpdatedAt).getTime() > STALE_MS;
  if (awbOf(order) && LIVE_STATES.includes(order.status) && stale) {
    try {
      order = await syncOrder(order);
    } catch (err) {
      console.error(`[track] refresh failed for ${order.orderNo}:`, err.message);
    }
  }

  res.json(shape(order));
};