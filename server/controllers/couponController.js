const Coupon = require("../models/Coupon");
const { applyCoupon, calculate } = require("../utils/coupons");

const FIELDS = [
  "code", "title", "subtitle", "discountType", "discountValue",
  "minOrderAmount", "maxDiscountAmount", "isActive", "showFloatingBanner", "expiresAt",
];

const pick = (body = {}) => {
  const data = {};
  for (const key of FIELDS) if (body[key] !== undefined) data[key] = body[key];

  if (data.maxDiscountAmount === "" || data.maxDiscountAmount === null) {
    data.maxDiscountAmount = undefined;
  }
  if (data.expiresAt === "") data.expiresAt = null;
  // sirf date aaye to us din raat 11:59 (IST) tak valid
  if (/^\d{4}-\d{2}-\d{2}$/.test(data.expiresAt)) {
    data.expiresAt = `${data.expiresAt}T23:59:59+05:30`;
  }
  return data;
};

const save = async (coupon, res, status = 200) => {
  try {
    await coupon.save();
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: "This code already exists." });
    throw err;
  }
  // banner ek time par ek hi coupon ka
  // if (coupon.showFloatingBanner) {
  //   await Coupon.updateMany({ _id: { $ne: coupon._id } }, { $set: { showFloatingBanner: false } });
  // }
  res.status(status).json({ coupon });
};

// ---- Public ----
const liveFilter = () => ({
  isActive: true,
  $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
});

exports.activeBanner = async (_req, res) => {
  const coupons = await Coupon.find({ ...liveFilter(), showFloatingBanner: true })
    .sort({ updatedAt: -1 })
    .limit(3)
    .select("code title subtitle minOrderAmount -_id");
  res.json(coupons);
};

exports.available = async (req, res) => {
  const subtotal = Number(req.query.subtotal);
  if (!Number.isFinite(subtotal) || subtotal <= 0) {
    return res.status(400).json({ message: "Invalid order amount." });
  }
  const coupons = await Coupon.find(liveFilter());
  const list = coupons
    .map((c) => ({
      code: c.code,
      discountType: c.discountType,
      discountValue: c.discountValue,
      maxDiscountAmount: c.maxDiscountAmount,
      minOrderAmount: c.minOrderAmount,
      need: Math.max(0, c.minOrderAmount - subtotal),
      ...calculate(c, subtotal),
    }))
    // locked sirf wahi dikhe jo aur khareedne se khul sakte hain
    .filter((c) => c.valid || c.need > 0)
    // pehle valid (zyada bachat upar), phir locked (sabse paas wala upar)
    .sort((a, b) => b.valid - a.valid || b.discountAmount - a.discountAmount || a.need - b.need);
  res.json(list);
};

exports.validate = async (req, res) => {
  const { code, subtotal } = req.body || {};
  const amount = Number(subtotal);
  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ message: "Invalid order amount." });
  }
  res.json(await applyCoupon(code, amount));
};

// ---- Admin ----
exports.list = async (_req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 });
  res.json({ coupons });
};

exports.create = async (req, res) => save(new Coupon(pick(req.body)), res, 201);

exports.update = async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) return res.status(404).json({ message: "Coupon not found." });
  coupon.set(pick(req.body));
  return save(coupon, res);
};

exports.remove = async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) return res.status(404).json({ message: "Coupon not found." });
  res.json({ ok: true });
};