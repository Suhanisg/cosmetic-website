const crypto = require("crypto");
const Razorpay = require("razorpay");
const Order = require("../models/Order");
const Product = require("../models/Product");
const { applyCoupon } = require("../utils/coupons");

const COD_ADVANCE = 50;

const bad = (message) => Object.assign(new Error(message), { statusCode: 400 });

const checkAddress = (a = {}) => {
  const clean = Object.fromEntries(
    ["name", "phone", "pincode", "line1", "line2", "city", "state"].map((k) => [
      k,
      String(a[k] || "").trim(),
    ])
  );
  if (
    clean.name.length < 2 ||
    !/^[6-9]\d{9}$/.test(clean.phone) ||
    !/^\d{6}$/.test(clean.pincode) ||
    clean.line1.length < 5 ||
    !clean.city ||
    !clean.state
  ) {
    throw bad("Please enter a valid delivery address.");
  }
  return clean;
};

const buildItems = async (list) => {
  if (!Array.isArray(list) || !list.length || list.length > 20) {
    throw bad("Your order is empty.");
  }
  const items = [];

  for (const line of list) {
    const qty = Number(line.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) throw bad("Invalid quantity.");

    const product = await Product.findOne({ slug: String(line.productId), isActive: true });
    if (!product) throw bad("A product in your order is no longer available.");

    const shade = product.shades.find((s) => s.id === line.shadeId) || product.shades[0];
    const own = product.shades.length > 1 && (shade.price != null || shade.sizes.length > 0);
    const source = own ? shade : product;

    const hasSizes = source.sizes.length > 0;
    const sizeIndex = hasSizes ? Number(line.sizeIndex) || 0 : 0;
    const size = hasSizes ? source.sizes[sizeIndex] : null;
    if (hasSizes && !size) throw bad("Selected size is not available.");

    const price = size ? size.price : source.price;
    if (price == null) throw bad("This shade is not available right now.");

    items.push({
      productId: product.slug,
      name: product.name,
      variant: [size?.label, shade?.name].filter(Boolean).join(" · ") || product.cardNote,
      sizeIndex,
      shadeId: shade?.id,
      qty,
      price,
    });
  }
  return items;
};

exports.create = async (req, res) => {
  const { method, address, items: list, couponCode } = req.body || {};
  if (!["online", "cod"].includes(method)) throw bad("Choose a payment method.");

  const cleanAddress = checkAddress(address);
  const items = await buildItems(list);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);

  let coupon = null;
  if (couponCode) {
    coupon = await applyCoupon(couponCode, subtotal);
    if (!coupon.valid) throw bad(coupon.message);
  }

  const discountAmount = coupon ? coupon.discountAmount : 0;
  const total = subtotal - discountAmount;
  const paidNow = method === "cod" ? Math.min(COD_ADVANCE, total) : total;
  const orderNo = `YOR-${Date.now().toString(36).toUpperCase()}${crypto.randomInt(10, 99)}`;

  const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
  const payment = await razorpay.orders.create({
    amount: Math.round(paidNow * 100),
    currency: "INR",
    receipt: orderNo,
  });

  await Order.create({
    orderNo,
    items,
    address: cleanAddress,
    method,
    subtotal,
    couponCode: coupon?.code,
    discountAmount,
    total,
    paidNow,
    payOnDelivery: total - paidNow,
    razorpayOrderId: payment.id,
    statusHistory: [{ status: "pending_payment", note: "Order placed", source: "system" }],
  });

  res.status(201).json({
    key: process.env.RAZORPAY_KEY_ID,
    razorpayOrderId: payment.id,
    amount: payment.amount,
  });
};

exports.verify = async (req, res) => {
  const {
    razorpay_order_id: orderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature,
  } = req.body || {};

  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const given = Buffer.from(String(signature || ""));
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, Buffer.from(expected))) {
    throw bad("Payment verification failed.");
  }

  let order = await Order.findOneAndUpdate(
    { razorpayOrderId: String(orderId), status: "pending_payment" },
    {
      $set: { status: "confirmed", razorpayPaymentId: String(paymentId) },
      $push: {
        statusHistory: { status: "confirmed", note: "Payment received", source: "system", at: new Date() },
      },
    },
    { returnDocument: "after" }
  );

  if (!order) {
    order = await Order.findOne({ razorpayOrderId: String(orderId) });
  }
  if (!order) return res.status(404).json({ message: "Order not found." });

  res.json({ order });
};