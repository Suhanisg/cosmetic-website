require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Order = require("../models/Order");

(async () => {
  await connectDB();

  const orders = await Order.find({
    trackingId: { $nin: [null, ""] },
    awbNumber: { $in: [null, ""] },
  });

  for (const order of orders) {
    order.awbNumber = order.trackingId;
    if (!order.courierName) order.courierName = "Delhivery";
    await order.save();
  }

  console.log(`Done. ${orders.length} order(s) updated.`);
  await mongoose.disconnect();
  process.exit(0);
})().catch((err) => {
  console.error("Migration failed:", err.message);
  process.exit(1);
});