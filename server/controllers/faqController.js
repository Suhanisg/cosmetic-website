const mongoose = require("mongoose");
const Faq = require("../models/Faq");

const GROUPS = ["product", "delivery", "payment", "returns", "community"];
const STATUSES = ["pending", "approved", "rejected"];

const clean = (v, max) => String(v ?? "").trim().slice(0, max);
const cleanTags = (t) =>
  Array.isArray(t)
    ? [...new Set(t.map((x) => clean(x, 60)).filter(Boolean))]
    : null;
const bad = (res, message, status = 400) => res.status(status).json({ message });

async function nextOrder() {
  const last = await Faq.findOne().sort({ order: -1 }).select("order");
  return (last?.order || 0) + 1;
}

/* ---------------- PUBLIC (store) ---------------- */

// GET /api/faqs  -> sirf published FAQs
exports.listPublic = async (req, res, next) => {
  try {
    const rows = await Faq.find({ status: "approved" })
      .sort({ order: 1, createdAt: 1 })
      .select("question answer group tags createdAt")
      .lean();
    res.json(
      rows.map((f) => ({
        id: f._id,
        question: f.question,
        answer: f.answer,
        group: f.group,
        tags: f.tags,
        createdAt: f.createdAt,
      }))
    );
  } catch (err) {
    next(err);
  }
};

// POST /api/faqs  -> customer ka sawal (pending me jaata hai)
exports.submit = async (req, res, next) => {
  try {
    const b = req.body || {};
    if (b.website) return res.json({ ok: true }); // honeypot: bot ko chup-chaap ok bol do

    const question = clean(b.question, 200);
    if (question.length < 5) {
      return bad(res, "Please write your question.");
    }

    await Faq.create({
      question,
      userName: clean(b.userName, 80),
      contact: clean(b.contact, 120),
      status: "pending",
      source: "customer",
      group: "community",
      tags: ["all"],
    });
    res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
};

/* ---------------- ADMIN ---------------- */

// GET /api/admin/faqs?status=pending|approved|rejected|all&q=text
exports.adminList = async (req, res, next) => {
  try {
    const status = String(req.query.status || "all");
    const term = String(req.query.q || "").trim();

    const filter = {};
    if (STATUSES.includes(status)) filter.status = status;
    if (term) {
      const rx = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ question: rx }, { answer: rx }];
    }

    const [items, grouped] = await Promise.all([
      Faq.find(filter).sort(
        status === "approved" ? { order: 1, createdAt: 1 } : { createdAt: -1 }
      ),
      Faq.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    ]);

    const counts = { pending: 0, approved: 0, rejected: 0 };
    grouped.forEach((g) => {
      counts[g._id] = g.n;
    });
    counts.all = counts.pending + counts.approved + counts.rejected;

    res.json({ items, counts });
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/faqs  -> admin khud naya FAQ jodta hai (seedha published)
exports.adminCreate = async (req, res, next) => {
  try {
    const b = req.body || {};
    const question = clean(b.question, 300);
    const answer = clean(b.answer, 2000);
    if (!question) return bad(res, "Question is required.");
    if (!answer) return bad(res, "Answer is required.");

    const tags = cleanTags(b.tags);
    const faq = await Faq.create({
      question,
      answer,
      group: GROUPS.includes(b.group) ? b.group : "product",
      tags: tags && tags.length ? tags : ["all"],
      status: "approved",
      source: "admin",
      order: await nextOrder(),
    });
    res.status(201).json(faq);
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/faqs/:id  -> edit / jawab likhna / publish / reject
exports.adminUpdate = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return bad(res, "Question not found.", 404);
    }
    const faq = await Faq.findById(req.params.id);
    if (!faq) return bad(res, "Question not found.", 404);

    const b = req.body || {};

    if (b.question !== undefined) {
      const v = clean(b.question, 300);
      if (!v) return bad(res, "Question cannot be empty.");
      faq.question = v;
    }
    if (b.answer !== undefined) faq.answer = clean(b.answer, 2000);
    if (b.group !== undefined) {
      if (!GROUPS.includes(b.group)) return bad(res, "Invalid group.");
      faq.group = b.group;
    }
    if (b.tags !== undefined) {
      const t = cleanTags(b.tags);
      if (!t) return bad(res, "Invalid tags.");
      faq.tags = t.length ? t : ["all"];
    }
    if (b.status !== undefined) {
      if (!STATUSES.includes(b.status)) return bad(res, "Invalid status.");
      faq.status = b.status;
    }

    if (faq.status === "approved") {
      if (!faq.answer) return bad(res, "Write an answer before publishing.");
      if (!faq.order) faq.order = await nextOrder(); // list ke end me judega
    }

    await faq.save();
    res.json(faq);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/admin/faqs/:id
exports.adminRemove = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return bad(res, "Question not found.", 404);
    }
    const gone = await Faq.findByIdAndDelete(req.params.id);
    if (!gone) return bad(res, "Question not found.", 404);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};