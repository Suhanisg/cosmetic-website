const express = require("express");
const Order = require("../models/Order");
const { protect } = require("../middleware/auth");

const IST = 5.5 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

const router = express.Router();

router.get("/", protect, async (_req, res) => {
  const startOfToday = new Date(Math.floor((Date.now() + IST) / DAY) * DAY - IST);
  const live = { status: { $nin: ["pending_payment", "cancelled", "returned"] } };

  const [today, pending, readyToShip, recent, top] = await Promise.all([
    Order.find({ ...live, createdAt: { $gte: startOfToday } }),
    Order.countDocuments({ status: { $in: ["confirmed", "packed"] } }),
    Order.countDocuments({
      status: { $in: ["confirmed", "packed"] },
      trackingId: { $in: [null, ""] },
    }),
    Order.find({ status: { $ne: "pending_payment" } }).sort({ createdAt: -1 }).limit(5),
    Order.aggregate([
      { $match: live },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.productId",
          name: { $last: "$items.name" },
          sold: { $sum: "$items.qty" },
        },
      },
      { $sort: { sold: -1 } },
      { $limit: 5 },
    ]),
  ]);

  res.json({
    todayOrders: today.length,
    todayRevenue: today.reduce((sum, o) => sum + o.total, 0),
    pending,
    readyToShip,
    recent,
    top,
  });
});

module.exports = router;