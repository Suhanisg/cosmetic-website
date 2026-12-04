const Product = require("../models/Product");

const FIELDS = [
  "slug", "name", "category", "tag", "badge", "subtitle", "cardNote",
  "rating", "reviews", "price", "mrp", "stockQty", "sizes", "shades",
  "images", "filter", "pack", "includes", "offer", "highlights",
  "swatches", "deliveryNote", "isActive",
];

const pick = (body = {}) =>
  Object.fromEntries(
    FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]])
  );

const notFound = (res) => res.status(404).json({ message: "Product not found" });

exports.listPublic = async (_req, res) => {
  const products = await Product.find({ isActive: true }).sort({ createdAt: 1 });
  res.json({ products });
};

exports.getPublic = async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug, isActive: true });
  if (!product) return notFound(res);
  res.json({ product });
};

exports.listAll = async (_req, res) => {
  const products = await Product.find().sort({ createdAt: -1 });
  res.json({ products });
};

exports.getOne = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return notFound(res);
  res.json({ product });
};

exports.create = async (req, res) => {
  const product = await Product.create(pick(req.body));
  res.status(201).json({ product });
};

exports.update = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return notFound(res);
  product.set(pick(req.body));
  await product.save();
  res.json({ product });
};

exports.remove = async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return notFound(res);
  res.json({ ok: true });
};