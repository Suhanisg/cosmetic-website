const mongoose = require("mongoose");

const STATUSES = [
  "pending_payment",
  "confirmed",
  "packed",
  "shipped",
  "in_transit",
  "out_for_delivery",
  "delivered",
  "return_requested",
  "rto",
  "cancelled",
  "returned",
];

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

const historySchema = new mongoose.Schema(
  {
    status: String,
    note: String,
    location: String,
    source: { type: String, enum: ["system", "admin", "courier", "customer"], default: "system" },
    at: { type: Date, default: Date.now },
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
    subtotal: Number,
couponCode: String,
discountAmount: { type: Number, default: 0 },
    total: Number,
    paidNow: Number,
    payOnDelivery: Number,
    status: { type: String, enum: STATUSES, default: "pending_payment" },
    razorpayOrderId: { type: String, index: true },
    razorpayPaymentId: String,

    awbNumber: { type: String, index: true },
    courierName: String,
    pickupLocation: String,
    parcelWeightGrams: Number,
    estimatedDeliveryRange: {
      minDate: String,
      maxDate: String,
      label: String,
    },
    shippedAt: Date,
    deliveredAt: Date,
    shipmentLockAt: Date,

    trackingId: String,
    trackingStatus: String,
    trackingLocation: String,
    trackingUpdatedAt: Date,

    cancelReason: String,
    cancelledAt: Date,
    returnReason: String,
    returnRequestedAt: Date,

    statusHistory: [historySchema],
  },
  { timestamps: true }
);

const Order = mongoose.model("Order", orderSchema);
Order.STATUSES = STATUSES;

module.exports = Order;