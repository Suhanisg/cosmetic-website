const Order = require("../models/Order");
const { syncOrder } = require("../services/trackingSync");
const { LIVE_STATES, historyEntry, awbOf } = require("../utils/orderHelpers");

const STALE_MS = 10 * 60 * 1000;
const LOCK_MS = 2 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;
const CANCELLABLE = ["confirmed"];

const fail = (message, statusCode) => Object.assign(new Error(message), { statusCode });

const windowDays = () => Number(process.env.RETURN_WINDOW_DAYS) || 7;

const returnDeadline = (order) =>
  order.deliveredAt ? new Date(new Date(order.deliveredAt).getTime() + windowDays() * DAY) : null;

const canCancel = (order) => CANCELLABLE.includes(order.status) && !awbOf(order);

const canReturn = (order) => {
  const deadline = returnDeadline(order);
  return (
    order.status === "delivered" &&
    !order.returnRequestedAt &&
    Boolean(deadline) &&
    Date.now() <= deadline.getTime()
  );
};

const paymentStatus = (order) => {
  if (order.method === "cod") {
    return order.status === "delivered"
      ? "Advance paid online, balance paid on delivery"
      : "Advance paid online, balance due on delivery";
  }
  return "Paid online";
};

const CANCEL_FEE = 50;

const refundNote = (order) => {
  if (order.status === "cancelled") {
    const refund = Math.max(order.paidNow - CANCEL_FEE, 0);
    const paid = order.method === "cod" ? "advance" : "payment";
    return refund > 0
      ? `You paid ₹${order.paidNow} online as ${paid}. A ₹${CANCEL_FEE} cancellation fee is deducted, so ₹${refund} will be refunded. Our team will confirm your refund.`
      : `You paid ₹${order.paidNow} online as ${paid}. This is fully covered by the ₹${CANCEL_FEE} cancellation fee, so no refund is due.`;
  }
  if (order.status === "return_requested") {
    return "Our team will review your request and confirm the pickup and refund.";
  }
  return "";
};
const timeline = (history = []) =>
  [...history]
    .sort((a, b) => new Date(a.at) - new Date(b.at))
    .map((h) => ({
      status: h.status,
      at: h.at,
      location: h.location || "",
      note: h.source === "courier" || h.source === "customer" ? h.note : "",
    }))
    .filter((h, i, list) => {
      const prev = list[i - 1];
      return !prev || prev.status !== h.status || Boolean(h.note && h.note !== prev.note);
    });

const shape = (order) => {
  const awb = awbOf(order);
  return {
    orderNo: order.orderNo,
    status: order.status,
    createdAt: order.createdAt,
    items: order.items.map((i) => ({
      name: i.name,
      variant: i.variant,
      qty: i.qty,
      price: i.price,
    })),
    subtotal: order.subtotal,
    discountAmount: order.discountAmount || 0,
    couponCode: order.couponCode || null,
    totalAmount: order.total,
    paymentMethod: order.method,
    paymentStatus: paymentStatus(order),
    paidNow: order.paidNow,
    payOnDelivery: order.method === "cod" ? order.payOnDelivery : 0,
    awb: awb || null,
    courierName: awb ? order.courierName || "Delhivery" : null,
    trackUrl: awb ? `https://www.delhivery.com/track/package/${encodeURIComponent(awb)}` : null,
    expectedDelivery: order.estimatedDeliveryRange?.label || null,
    deliveredAt: order.deliveredAt || null,
    lastUpdate: order.trackingStatus
      ? { text: order.trackingStatus, location: order.trackingLocation || "" }
      : null,
    statusHistory: timeline(order.statusHistory),
    canCancel: canCancel(order),
    canReturn: canReturn(order),
    returnUntil: returnDeadline(order),
    refundNote: refundNote(order),
  };
};

const cleanPhone = (value) =>
  String(value || "")
    .replace(/\D/g, "")
    .slice(-10);

const validPhone = (phone) => /^[6-9]\d{9}$/.test(phone);

const summary = (order) => {
  const awb = awbOf(order);
  return {
    orderId: order.orderNo,
    createdAt: order.createdAt,
    status: order.status,
    paymentMethod: order.method,
    paymentStatus: paymentStatus(order),
    totalAmount: order.total,
    itemsSummary: {
      names: order.items.map((i) => i.name),
      count: order.items.reduce((n, i) => n + (i.qty || 0), 0),
    },
    awb: awb || null,
    courierName: awb ? order.courierName || "Delhivery" : null,
    expectedDelivery: order.estimatedDeliveryRange?.label || null,
    city: order.address?.city || "",
    state: order.address?.state || "",
    statusHistory: timeline(order.statusHistory),
  };
};

const findOrder = async (input = {}) => {
  const orderNo = String(input.orderId || input.orderNo || "")
    .trim()
    .replace(/^#/, "")
    .toUpperCase();
  const phone = cleanPhone(input.phone);

  if (!orderNo || !validPhone(phone)) {
    throw fail("Enter your order ID and the 10 digit mobile number used for the order.", 400);
  }

  const order = await Order.findOne({
    orderNo,
    "address.phone": phone,
    status: { $ne: "pending_payment" },
  });
  if (!order) throw fail("We could not find an order with these details.", 404);
  return order;
};

const cleanReason = (value) => String(value || "").replace(/\s+/g, " ").trim().slice(0, 300);

exports.lookup = async (req, res) => {
  let order = await findOrder(req.method === "GET" ? req.query : req.body);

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

exports.findByPhone = async (req, res) => {
  const phone = cleanPhone(req.body?.phone);
  const pincode = String(req.body?.pincode || "").trim();
  if (!validPhone(phone)) throw fail("Enter a valid 10 digit mobile number.", 400);
  if (!/^\d{6}$/.test(pincode)) throw fail("Enter the 6 digit delivery pincode.", 400);

  const orders = await Order.find({
    "address.phone": phone,
    "address.pincode": pincode,
    status: { $ne: "pending_payment" },
  })
    .sort({ createdAt: -1 })
    .limit(20);

  res.json({ orders: orders.map(summary) });
};

exports.cancel = async (req, res) => {
  const order = await findOrder(req.body);
  const reason = cleanReason(req.body.reason);
  const blocked = "This order can no longer be cancelled online. Please contact us on WhatsApp.";
  if (!canCancel(order)) throw fail(blocked, 400);

  const now = new Date();
  const updated = await Order.findOneAndUpdate(
    {
      _id: order._id,
      status: { $in: CANCELLABLE },
      awbNumber: { $in: [null, ""] },
      trackingId: { $in: [null, ""] },
      $or: [{ shipmentLockAt: null }, { shipmentLockAt: { $lt: new Date(now - LOCK_MS) } }],
    },
    {
      $set: { status: "cancelled", cancelReason: reason, cancelledAt: now },
      $push: {
        statusHistory: historyEntry(
          "cancelled",
          reason ? `Cancelled by customer: ${reason}` : "Cancelled by customer",
          "customer"
        ),
      },
    },
    { returnDocument: "after" }
  );
  if (!updated) throw fail(blocked, 409);

  res.json(shape(updated));
};

exports.requestReturn = async (req, res) => {
  const order = await findOrder(req.body);
  const reason = cleanReason(req.body.reason);
  if (reason.length < 3) throw fail("Please tell us why you want to return this order.", 400);
  if (!canReturn(order)) {
    throw fail("A return cannot be requested for this order. Please contact us on WhatsApp.", 400);
  }

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: "delivered", returnRequestedAt: null },
    {
      $set: { status: "return_requested", returnReason: reason, returnRequestedAt: new Date() },
      $push: {
        statusHistory: historyEntry("return_requested", `Return requested: ${reason}`, "customer"),
      },
    },
    { returnDocument: "after" }
  );
  if (!updated) throw fail("This order changed. Please check it again.", 409);

  res.json(shape(updated));
};
