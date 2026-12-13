const Order = require("../models/Order");
const { createShipment } = require("../services/delhiveryShipment");
const { checkPincode } = require("../services/delhiveryService");
const { estimateDelivery } = require("../utils/deliveryEstimate");
const { historyEntry } = require("../utils/orderHelpers");

const SHIPPABLE = ["confirmed", "packed"];
const LOCK_MS = 2 * 60 * 1000;

const fail = (message, statusCode) => Object.assign(new Error(message), { statusCode });

const pickupName = () => process.env.DELHIVERY_PICKUP_LOCATION || "Madhav And Co.";

const readWeight = (raw) => {
  if (raw === undefined || raw === null || raw === "") {
    return Number(process.env.DEFAULT_PARCEL_GRAMS) || 250;
  }
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 10 || n > 20000) {
    throw fail("Enter the parcel weight in grams (10 to 20000).", 400);
  }
  return Math.round(n);
};

const makeEstimate = async (order) => {
  try {
    const info = await checkPincode(order.address.pincode).catch(() => null);
    const est = estimateDelivery({
      pincode: order.address.pincode,
      orderedAt: new Date(),
      isOda: info ? info.isOda : false,
      sundayDelivery: info ? info.sundayDelivery : false,
      handling: { min: 0, max: 0 },
    });
    return { minDate: est.minDate, maxDate: est.maxDate, label: est.label };
  } catch {
    return null;
  }
};

const saveShipment = (id, update) =>
  Order.findOneAndUpdate({ _id: id }, update, { returnDocument: "after" });

exports.ship = async (req, res) => {
  const id = req.params.id;
  const weightGrams = readWeight((req.body || {}).weightGrams);

  const locked = await Order.findOneAndUpdate(
    {
      _id: id,
      status: { $in: SHIPPABLE },
      awbNumber: { $in: [null, ""] },
      trackingId: { $in: [null, ""] },
      $or: [{ shipmentLockAt: null }, { shipmentLockAt: { $lt: new Date(Date.now() - LOCK_MS) } }],
    },
    { $set: { shipmentLockAt: new Date() } },
    { returnDocument: "after" }
  );

  if (!locked) {
    const order = await Order.findById(id);
    if (!order) throw fail("Order not found.", 404);
    if (!SHIPPABLE.includes(order.status)) {
      throw fail(`This order is ${order.status.replace(/_/g, " ")}. Only confirmed or packed orders can be shipped.`, 400);
    }
    if (order.awbNumber || order.trackingId) throw fail("This order already has an AWB.", 400);
    throw fail("A shipment is already being created for this order. Please wait a moment.", 409);
  }

  let result;
  try {
    result = await createShipment(locked, { weightGrams });
  } catch (err) {
    await Order.updateOne({ _id: id }, { $set: { shipmentLockAt: null } });
    throw err;
  }

  const estimate = await makeEstimate(locked);
  const now = new Date();

  const set = {
    status: "shipped",
    awbNumber: result.awb,
    courierName: "Delhivery",
    pickupLocation: pickupName(),
    parcelWeightGrams: weightGrams,
    shippedAt: now,
    shipmentLockAt: null,
    trackingStatus: "Manifested",
    trackingLocation: "",
    trackingUpdatedAt: now,
  };
  if (estimate) set.estimatedDeliveryRange = estimate;

  const update = {
    $set: set,
    $push: {
      statusHistory: historyEntry("shipped", `Shipment created with Delhivery. AWB ${result.awb}`, "admin"),
    },
  };

  let updated = null;
  try {
    updated = await saveShipment(id, update);
  } catch {
    try {
      updated = await saveShipment(id, update);
    } catch (err) {
      console.error(`[ship] Delhivery created AWB ${result.awb} for ${locked.orderNo} but saving failed:`, err.message);
      throw fail(
        `Delhivery created AWB ${result.awb}, but it could not be saved. Add this AWB manually on the order.`,
        500
      );
    }
  }

  res.json({ order: updated });
};