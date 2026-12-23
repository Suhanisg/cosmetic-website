const crypto = require("crypto");
const Order = require("../models/Order");

const HANDLED = ["payment.captured", "order.paid"];

const signatureOk = (rawBody, signature, secret) => {
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const given = Buffer.from(String(signature || ""), "utf8");
  const wanted = Buffer.from(expected, "utf8");
  return given.length === wanted.length && crypto.timingSafeEqual(given, wanted);
};

const readIds = (event) => {
  const payment = event?.payload?.payment?.entity;
  const order = event?.payload?.order?.entity;
  return {
    orderId: String(payment?.order_id || order?.id || ""),
    paymentId: String(payment?.id || ""),
  };
};

exports.handle = async (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    console.error("[razorpay-webhook] RAZORPAY_WEBHOOK_SECRET is not set");
    return res.status(500).json({ message: "Webhook is not configured." });
  }

  const rawBody = req.body;
  if (!Buffer.isBuffer(rawBody) || !rawBody.length) {
    return res.status(400).json({ message: "Empty body." });
  }

  if (!signatureOk(rawBody, req.get("x-razorpay-signature"), secret)) {
    return res.status(400).json({ message: "Invalid signature." });
  }

  let event;
  try {
    event = JSON.parse(rawBody.toString("utf8"));
  } catch {
    return res.status(400).json({ message: "Invalid JSON." });
  }

  if (!HANDLED.includes(event.event)) {
    return res.status(200).json({ received: true, ignored: true });
  }

  const { orderId, paymentId } = readIds(event);
  if (!orderId) {
    console.error(`[razorpay-webhook] ${event.event} without order id`);
    return res.status(200).json({ received: true, ignored: true });
  }

  const set = { status: "confirmed" };
  if (paymentId) set.razorpayPaymentId = paymentId;

  const updated = await Order.findOneAndUpdate(
    { razorpayOrderId: orderId, status: "pending_payment" },
    {
      $set: set,
      $push: {
        statusHistory: {
          status: "confirmed",
          note: "Payment received",
          source: "system",
          at: new Date(),
        },
      },
    },
    { returnDocument: "after" }
  );

  if (!updated) {
    const exists = await Order.exists({ razorpayOrderId: orderId });
    if (!exists) console.error(`[razorpay-webhook] no order found for ${orderId}`);
    else if (paymentId) {
      await Order.updateOne(
        { razorpayOrderId: orderId, razorpayPaymentId: { $in: [null, ""] } },
        { $set: { razorpayPaymentId: paymentId } }
      );
    }
  }

  res.status(200).json({ received: true });
};