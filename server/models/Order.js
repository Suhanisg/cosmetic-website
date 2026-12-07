const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema(
  {
    productId: String,
    name: String,
    variant: String,
    sizeIndex: Number,
    shadeId: String,
    qty: Number,
    price: Number,
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNo: { type: String, required: true, unique: true },
    items: [itemSchema],
    address: {
      name: String,
      phone: String,
      pincode: String,
      line1: String,
      line2: String,
      city: String,
      state: String,
    },
    method: { type: String, enum: ["online", "cod"], required: true },
    total: Number,
    paidNow: Number,
    payOnDelivery: Number,
    status: {
      type: String,
      enum: ["pending_payment", "confirmed", "packed", "shipped", "delivered", "cancelled", "returned"],
      default: "pending_payment",
    },
    razorpayOrderId: { type: String, index: true },
    razorpayPaymentId: String,
    trackingId: String,
    trackingStatus: String,
    trackingLocation: String,
    trackingUpdatedAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Order", orderSchema);