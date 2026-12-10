const mongoose = require("mongoose");
const Review = require("../models/Review");

const STATUSES = ["pending", "approved", "rejected"];

exports.overview = async (req, res) => {
  const { status, product, rating } = req.query;
  const filter = {};
  if (STATUSES.includes(status)) filter.status = status;
  if (product) filter.productName = String(product);
  if (["1", "2", "3", "4", "5"].includes(String(rating))) filter.rating = Number(rating);

  const [items, perProduct, statusCounts] = await Promise.all([
    Review.find(filter).sort({ createdAt: -1 }).limit(300).lean(),
    Review.aggregate([
      {
        $group: {
          _id: "$productName",
          pending: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
          approved: { $sum: { $cond: [{ $eq: ["$status", "approved"] }, 1, 0] } },
          rejected: { $sum: { $cond: [{ $eq: ["$status", "rejected"] }, 1, 0] } },
          approvedRatingSum: {
            $sum: { $cond: [{ $eq: ["$status", "approved"] }, "$rating", 0] },
          },
          r5: { $sum: { $cond: [{ $and: [{ $eq: ["$status", "approved"] }, { $eq: ["$rating", 5] }] }, 1, 0] } },
          r4: { $sum: { $cond: [{ $and: [{ $eq: ["$status", "approved"] }, { $eq: ["$rating", 4] }] }, 1, 0] } },
          r3: { $sum: { $cond: [{ $and: [{ $eq: ["$status", "approved"] }, { $eq: ["$rating", 3] }] }, 1, 0] } },
          r2: { $sum: { $cond: [{ $and: [{ $eq: ["$status", "approved"] }, { $eq: ["$rating", 2] }] }, 1, 0] } },
          r1: { $sum: { $cond: [{ $and: [{ $eq: ["$status", "approved"] }, { $eq: ["$rating", 1] }] }, 1, 0] } },
          allSum: { $sum: "$rating" },
          all: { $sum: 1 },
          a5: { $sum: { $cond: [{ $eq: ["$rating", 5] }, 1, 0] } },
          a4: { $sum: { $cond: [{ $eq: ["$rating", 4] }, 1, 0] } },
          a3: { $sum: { $cond: [{ $eq: ["$rating", 3] }, 1, 0] } },
          a2: { $sum: { $cond: [{ $eq: ["$rating", 2] }, 1, 0] } },
          a1: { $sum: { $cond: [{ $eq: ["$rating", 1] }, 1, 0] } },
        },
      },
    ]),
    Review.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
  ]);

  const products = perProduct
    .map((p) => ({
      name: p._id,
      pending: p.pending,
      approved: p.approved,
      rejected: p.rejected,
      average: p.approved ? Number((p.approvedRatingSum / p.approved).toFixed(1)) : 0,
      counts: { 5: p.r5, 4: p.r4, 3: p.r3, 2: p.r2, 1: p.r1 },
      submitted: {
        total: p.all,
        average: p.all ? Number((p.allSum / p.all).toFixed(1)) : 0,
        positive: p.a5 + p.a4,
        neutral: p.a3,
        negative: p.a2 + p.a1,
      },
    }))
    .sort((a, b) => b.pending - a.pending || b.approved - a.approved || a.name.localeCompare(b.name));

  const totals = { pending: 0, approved: 0, rejected: 0 };
  statusCounts.forEach((s) => {
    if (totals[s._id] !== undefined) totals[s._id] = s.n;
  });

  res.json({
    totals,
    products,
    items: items.map((r) => ({
      id: String(r._id),
      name: r.name,
      city: r.city,
      product: r.product,
      productName: r.productName,
      rating: r.rating,
      comment: r.comment,
      photos: r.photos || [],
      status: r.status,
      createdAt: r.createdAt,
    })),
  });
};

exports.setStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: "Invalid review." });
  if (!STATUSES.includes(status)) return res.status(400).json({ message: "Invalid status." });

  const review = await Review.findByIdAndUpdate(
    id,
    { status, moderatedAt: new Date() },
    { new: true }
  );
  if (!review) return res.status(404).json({ message: "Review not found." });
  res.json({ ok: true, status: review.status });
};

exports.remove = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: "Invalid review." });
  await Review.findByIdAndDelete(id);
  res.json({ ok: true });
};