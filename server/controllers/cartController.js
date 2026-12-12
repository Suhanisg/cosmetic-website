const SavedCart = require("../models/SavedCart");
const CartAddStat = require("../models/CartAddStat");

const PHONE = /^[6-9]\d{9}$/;
const DAY = 24 * 60 * 60 * 1000;

const bad = (message) => Object.assign(new Error(message), { statusCode: 400 });

const text = (value, max) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);

const phoneOf = (value) => {
  let digits = String(value || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  return PHONE.test(digits) ? digits : "";
};

const lineOf = (raw) => ({
  productId: text(raw?.productId, 80),
  name: text(raw?.name, 120),
  variant: text(raw?.variant, 80),
  qty: Math.min(20, Math.max(1, Math.round(Number(raw?.qty)) || 1)),
  price: Math.max(0, Number(raw?.price) || 0),
});

exports.save = async (req, res) => {
  const customerName = text(req.body?.customerName, 60);
  if (customerName.length < 2) throw bad("Please enter your name.");

  const whatsappNumber = phoneOf(req.body?.whatsappNumber);
  if (!whatsappNumber) throw bad("Please enter a valid 10-digit WhatsApp number.");

  const rawItems = Array.isArray(req.body?.items) ? req.body.items.slice(0, 30) : [];
  const items = rawItems.map(lineOf).filter((i) => i.name);
  if (!items.length) throw bad("Your cart is empty.");

  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);

  const existing = await SavedCart.findOne({
    whatsappNumber,
    status: "new",
    createdAt: { $gte: new Date(Date.now() - DAY) },
  }).sort({ createdAt: -1 });

  if (existing) {
    existing.customerName = customerName;
    existing.items = items;
    existing.subtotal = subtotal;
    await existing.save();
    return res.json({ ok: true });
  }

  await SavedCart.create({ customerName, whatsappNumber, items, subtotal });
  res.status(201).json({ ok: true });
};

exports.track = async (req, res) => {
  const productId = text(req.body?.productId, 80);
  const productName = text(req.body?.productName, 120);
  if (!productId || !productName) throw bad("Invalid request.");
  const qty = Math.min(20, Math.max(1, Math.round(Number(req.body?.qty)) || 1));

  await CartAddStat.updateOne(
    { productId },
    {
      $set: { productName, lastAddedAt: new Date() },
      $inc: { count: 1, units: qty },
    },
    { upsert: true }
  );
  res.json({ ok: true });
};

const shape = (c) => ({
  id: String(c._id),
  customerName: c.customerName,
  whatsappNumber: c.whatsappNumber,
  items: c.items,
  subtotal: c.subtotal,
  status: c.status,
  followUps: c.followUps || 0,
  lastFollowUpAt: c.lastFollowUpAt || null,
  createdAt: c.createdAt,
});

exports.overview = async (req, res) => {
  const status = ["new", "contacted"].includes(req.query.status) ? req.query.status : "";
  const filter = status ? { status } : {};

  const [leads, grouped, top] = await Promise.all([
    SavedCart.find(filter).sort({ createdAt: -1 }).limit(300).lean(),
    SavedCart.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    CartAddStat.find().sort({ count: -1 }).limit(8).lean(),
  ]);

  const counts = { new: 0, contacted: 0 };
  grouped.forEach((g) => {
    counts[g._id] = g.n;
  });

  res.json({
    counts: { ...counts, total: counts.new + counts.contacted },
    top: top.map((t) => ({
      productId: t.productId,
      productName: t.productName,
      count: t.count,
      units: t.units,
    })),
    items: leads.map(shape),
  });
};

exports.setStatus = async (req, res) => {
  const status = String(req.body?.status || "");
  if (!["new", "contacted"].includes(status)) throw bad("Invalid status.");
  const doc = await SavedCart.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!doc) return res.status(404).json({ message: "Saved cart not found." });
  res.json({ item: shape(doc) });
};

exports.followUp = async (req, res) => {
  const doc = await SavedCart.findByIdAndUpdate(
    req.params.id,
    { $set: { status: "contacted", lastFollowUpAt: new Date() }, $inc: { followUps: 1 } },
    { new: true }
  );
  if (!doc) return res.status(404).json({ message: "Saved cart not found." });
  res.json({ item: shape(doc) });
};

exports.remove = async (req, res) => {
  const doc = await SavedCart.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ message: "Saved cart not found." });
  res.json({ ok: true });
};