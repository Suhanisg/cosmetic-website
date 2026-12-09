const WishlistItem = require("../models/WishlistItem");

/* ---------- helpers ---------- */
const cleanPhone = (v) => {
  const d = String(v || "").replace(/\D/g, "");
  const t = d.length === 12 && d.startsWith("91") ? d.slice(2) : d;
  return /^[6-9]\d{9}$/.test(t) ? t : "";
};
const validAnon = (v) => typeof v === "string" && /^[\w-]{8,64}$/.test(v);

/* ================= PUBLIC (store) ================= */

// POST /api/wishlist  -> product save
exports.add = async (req, res, next) => {
  try {
    const { anonId, productId, productName, productPrice, productImage } = req.body;
    if (!validAnon(anonId) || !productId || !productName) {
      return res.status(400).json({ message: "Invalid wishlist data." });
    }

    // number body me na ho to isi browser ka pehle se saved number uthao
    let phone = cleanPhone(req.body.phone);
    if (!phone) {
      const known = await WishlistItem.findOne({ anonId, phone: { $ne: "" } })
        .select("phone")
        .lean();
      phone = known?.phone || "";
    }

    const item = await WishlistItem.findOneAndUpdate(
      { anonId, productId: String(productId) },
      {
        $set: {
          productName: String(productName).slice(0, 200),
          productPrice: Number(productPrice) || 0,
          productImage: String(productImage || "").slice(0, 500),
        },
        $setOnInsert: { phone, followedUp: false, ordered: false },
      },
      { upsert: true, returnDocument: "after" }
    );

    res.status(201).json({ ok: true, hasPhone: !!item.phone });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/wishlist/:anonId/:productId  -> unsave
exports.remove = async (req, res, next) => {
  try {
    const { anonId, productId } = req.params;
    if (!validAnon(anonId)) return res.status(400).json({ message: "Invalid id." });
    await WishlistItem.deleteOne({ anonId, productId: String(productId) });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};

// POST /api/wishlist/link  -> number ko anonId se jodo (prompt ya checkout se)
// body: { anonId, phone, orderedProductIds?: [] }
exports.link = async (req, res, next) => {
  try {
    const { anonId } = req.body;
    const phone = cleanPhone(req.body.phone);
    if (!validAnon(anonId) || !phone) {
      return res.status(400).json({ message: "Enter a valid 10-digit mobile number." });
    }

    await WishlistItem.updateMany({ anonId }, { $set: { phone } });

    const ids = Array.isArray(req.body.orderedProductIds)
      ? req.body.orderedProductIds.map(String).slice(0, 50)
      : [];
    if (ids.length) {
      await WishlistItem.updateMany(
        { anonId, productId: { $in: ids } },
        { $set: { ordered: true } }
      );
    }

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};

/* ================= ADMIN ================= */

// GET /api/admin/wishlist/summary
exports.summary = async (_req, res, next) => {
  try {
    const [totalSaves, phones, grouped] = await Promise.all([
      WishlistItem.countDocuments(),
      WishlistItem.distinct("phone", { phone: { $ne: "" } }),
      WishlistItem.aggregate([
        {
          $group: {
            _id: "$productId",
            name: { $last: "$productName" },
            saves: { $sum: 1 },
            phones: { $addToSet: "$phone" },
            orders: { $sum: { $cond: ["$ordered", 1, 0] } },
          },
        },
        { $sort: { saves: -1 } },
      ]),
    ]);

    const products = grouped.map((g) => ({
      productId: g._id,
      name: g.name,
      saves: g.saves,
      leads: g.phones.filter(Boolean).length,
      orders: g.orders,
    }));

    res.json({
      totalSaves,
      leadsWithPhone: phones.length,
      top: products[0] ? { name: products[0].name, saves: products[0].saves } : null,
      products,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/wishlist/leads?status=all|pending|followed
exports.leads = async (req, res, next) => {
  try {
    const status = req.query.status || "all";

    const rows = await WishlistItem.aggregate([
      { $match: { phone: { $ne: "" } } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: "$phone",
          items: {
            $push: {
              productId: "$productId",
              productName: "$productName",
              productPrice: "$productPrice",
            },
          },
          lastSavedAt: { $max: "$createdAt" },
                   pendingCount: { $sum: { $cond: ["$followedUp", 0, 1] } },
          followUpCount: { $max: "$followUpCount" },
          lastFollowedUpAt: { $max: "$followedUpAt" },
        },
      },
      { $sort: { lastSavedAt: -1 } },
      { $limit: 500 },
    ]);

      let leads = rows.map((r) => ({
      phone: r._id,
      items: r.items,
      lastSavedAt: r.lastSavedAt,
      followedUp: r.pendingCount === 0,
      followUpCount: r.followUpCount || 0,
      lastFollowedUpAt: r.lastFollowedUpAt || null,
    }));

    const counts = {
      all: leads.length,
      pending: leads.filter((l) => !l.followedUp).length,
      followed: leads.filter((l) => l.followedUp).length,
    };

    if (status === "pending") leads = leads.filter((l) => !l.followedUp);
    if (status === "followed") leads = leads.filter((l) => l.followedUp);

    res.json({ leads, counts });
  } catch (err) {
    next(err);
  }
};


exports.setFollowedUp = async (req, res, next) => {
  try {
    const phone = cleanPhone(req.params.phone);
    if (!phone) return res.status(400).json({ message: "Invalid phone number." });

    const followedUp = !!req.body.followedUp;
    const logSent = followedUp && !!req.body.logSent;

    const update = { $set: { followedUp } };
    if (logSent) {
      update.$set.followedUpAt = new Date();
      update.$inc = { followUpCount: 1 };
    }

    await WishlistItem.updateMany({ phone }, update);
    res.json({ ok: true, followedUp });
  } catch (err) {
    next(err);
  }
};