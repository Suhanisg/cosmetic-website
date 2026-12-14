const express = require("express");
const Order = require("../models/Order");
const { protect } = require("../middleware/auth");
const { syncOrder } = require("../services/trackingSync");
const { ship } = require("../controllers/shipmentController");
const { RANK, historyEntry, awbOf } = require("../utils/orderHelpers");

const STATUSES = Order.STATUSES.filter((s) => s !== "pending_payment");
const CLOSED = ["cancelled", "returned"];

const router = express.Router();

router.use(protect);

router.get("/", async (_req, res) => {
  const orders = await Order.find({ status: { $ne: "pending_payment" } })
    .sort({ createdAt: -1 })
    .limit(200);
  res.json({ orders });
});

router.patch("/:id", async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order || order.status === "pending_payment") {
    return res.status(404).json({ message: "Order not found" });
  }

  const body = req.body || {};
  const awbInput = body.awbNumber !== undefined ? body.awbNumber : body.trackingId;
  const set = {};
  const events = [];

  if (awbInput !== undefined) {
    const clean = String(awbInput).trim();
    if (clean !== awbOf(order)) {
      set.awbNumber = clean;
      set.trackingId = "";
      set.trackingStatus = "";
      set.trackingLocation = "";
      if (clean && !order.courierName) set.courierName = "Delhivery";
      events.push(historyEntry(order.status, clean ? `AWB ${clean} added manually` : "AWB removed", "admin"));
    }
  }

  if (body.status !== undefined && body.status !== order.status) {
    if (!STATUSES.includes(body.status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    if (CLOSED.includes(order.status)) {
      return res.status(400).json({ message: "This order is already closed." });
    }
    set.status = body.status;
    const now = new Date();
    if (!order.shippedAt && (RANK[body.status] || body.status === "rto")) set.shippedAt = now;
    if (body.status === "delivered" && !order.deliveredAt) set.deliveredAt = now;
    events.push(historyEntry(body.status, "Status changed by admin", "admin"));
  }

  if (!Object.keys(set).length) return res.json({ order });

  const update = { $set: set };
  if (events.length) update.$push = { statusHistory: { $each: events } };

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: order.status },
    update,
    { returnDocument: "after" }
  );
  if (!updated) {
    return res.status(409).json({ message: "Order changed. Please refresh." });
  }

  res.json({ order: updated });
});

router.post("/:id/ship", ship);

router.post("/:id/track", async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order || order.status === "pending_payment") {
    return res.status(404).json({ message: "Order not found" });
  }
  if (!awbOf(order)) {
    return res.status(400).json({ message: "Add an AWB first." });
  }
  try {
    const updated = await syncOrder(order);
    res.json({ order: updated });
  } catch (err) {
    res.status(502).json({ message: `Could not reach Delhivery: ${err.message}` });
  }
});

module.exports = router;