const Review = require("../models/Review");
const { uploadPhotos } = require("../utils/reviewUpload");

const clean = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

const publicShape = (r) => ({
  id: String(r._id),
  name: r.name,
  city: r.city,
  product: r.product,
  productName: r.productName,
  rating: r.rating,
  stars: r.rating,
  comment: r.comment,
  text: r.comment,
  photos: r.photos || [],
  createdAt: r.createdAt,
});

exports.listApproved = async (_req, res) => {
  const items = await Review.find({ status: "approved" })
    .sort({ createdAt: -1 })
    .limit(300)
    .lean();
  res.json({ items: items.map(publicShape) });
};

exports.submit = async (req, res) => {
  const name = clean(req.body.name, 60);
  const city = clean(req.body.city, 60);
  const product = clean(req.body.product, 120);
  const productName = clean(req.body.productName || product.split(/\s[-·]\s/)[0], 120);
  const comment = String(req.body.comment || "").trim().slice(0, 1200);
  const rating = Number(req.body.rating);

  if (name.length < 2) return res.status(400).json({ message: "Please enter your name." });
  if (!productName) return res.status(400).json({ message: "Please choose a product." });
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    return res.status(400).json({ message: "Please select a star rating." });
  if (comment.length < 10)
    return res.status(400).json({ message: "Please write at least 10 characters." });

  let photos = [];
  try {
    photos = await uploadPhotos(req.files || []);
  } catch {
    return res.status(502).json({ message: "Photo upload failed. Please try again." });
  }

  await Review.create({ name, city, product, productName, rating, comment, photos });
  res.status(201).json({ ok: true });
};