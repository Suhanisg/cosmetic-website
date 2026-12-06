const express = require("express");
const Order = require("../models/Order");
const Product = require("../models/Product");
const { protect } = require("../middleware/auth");

const STATUSES = ["confirmed", "packed", "shipped", "delivered", "cancelled", "returned"];

const restock = async (items) => {
  for (const item of items) {
    const product = await Product.findOne({ slug: item.productId });
    if (!product) continue;
    const field = product.sizes.length ? `sizes.${item.sizeIndex}.stockQty` : "stockQty";
    await Product.updateOne({ _id: product._id }, { $inc: { [field]: item.qty } });
  }
};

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

  const { status, trackingId } = req.body || {};
  const changes = {};

  if (trackingId !== undefined) changes.trackingId = String(trackingId).trim();

  if (status !== undefined && status !== order.status) {
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    if (["cancelled", "returned"].includes(order.status)) {
      return res.status(400).json({ message: "This order is already closed." });
    }
    changes.status = status;
  }

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: order.status },
    changes,
    { returnDocument: "after" }
  );
  if (!updated) {
    return res.status(409).json({ message: "Order changed. Please refresh." });
  }

  if (changes.status === "cancelled") await restock(updated.items);

  res.json({ order: updated });
});

module.exports = router;