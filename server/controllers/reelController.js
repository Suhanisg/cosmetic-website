const Reel = require("../models/Reel");
const ReelSection = require("../models/ReelSection");

const DEFAULT_SECTION = {
  eyebrow: "SEE IT IN ACTION",
  title: "Watch how it goes on",
  footnote: "Reel videos from our Instagram",
  productId: "premium-sindoor",
  visible: true,
};

const getSection = async () => {
  const doc = await ReelSection.findOne({ key: "main" }).lean();
  return doc ? { ...DEFAULT_SECTION, ...doc } : null;
};

const shape = (r) => ({
  id: String(r._id),
  title: r.title,
  src: r.src,
  poster: r.poster || "",
  link: r.link || "",
  productId: r.productId || "",
  tone: r.tone || "sand",
  active: r.active !== false,
  order: r.order || 0,
});

const sectionShape = (s) => ({
  eyebrow: s.eyebrow,
  title: s.title,
  footnote: s.footnote,
  productId: s.productId,
  visible: s.visible !== false,
});

exports.listPublic = async (_req, res) => {
  const [section, total] = await Promise.all([getSection(), Reel.estimatedDocumentCount()]);
  if (!section && total === 0) return res.json({ configured: false });
  const s = section || DEFAULT_SECTION;
  if (s.visible === false) return res.json({ configured: true, hidden: true, items: [] });
  const items = await Reel.find({ active: true }).sort({ order: 1, createdAt: 1 }).lean();
  res.set("Cache-Control", "public, max-age=30");
  res.json({ configured: true, ...sectionShape(s), items: items.map(shape) });
};

exports.listAdmin = async (_req, res) => {
  const [section, items] = await Promise.all([
    getSection(),
    Reel.find().sort({ order: 1, createdAt: 1 }).lean(),
  ]);
  res.json({ section: sectionShape(section || DEFAULT_SECTION), items: items.map(shape) });
};

const clean = (b = {}) => {
  const out = {};
  if (b.title !== undefined) out.title = String(b.title).trim();
  if (b.src !== undefined) out.src = String(b.src).trim();
  if (b.poster !== undefined) out.poster = String(b.poster).trim();
  if (b.link !== undefined) out.link = String(b.link).trim();
  if (b.productId !== undefined) out.productId = String(b.productId).trim();
  if (b.tone !== undefined && ["sand", "blush", "sage", "gold"].includes(b.tone)) out.tone = b.tone;
  if (b.active !== undefined) out.active = !!b.active;
  return out;
};

exports.create = async (req, res) => {
  const data = clean(req.body);
  if (!data.title) return res.status(400).json({ message: "Please add a title." });
  if (!data.src) return res.status(400).json({ message: "Please upload a video." });
  const last = await Reel.findOne().sort({ order: -1 }).lean();
  const doc = await Reel.create({ ...data, order: last ? (last.order || 0) + 1 : 0 });
  res.status(201).json({ item: shape(doc) });
};

exports.update = async (req, res) => {
  const data = clean(req.body);
  if (data.title === "") return res.status(400).json({ message: "Title cannot be empty." });
  if (data.src === "") return res.status(400).json({ message: "Video is required." });
  const doc = await Reel.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
  if (!doc) return res.status(404).json({ message: "Reel not found." });
  res.json({ item: shape(doc) });
};

exports.remove = async (req, res) => {
  const doc = await Reel.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ message: "Reel not found." });
  res.json({ ok: true });
};

exports.reorder = async (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids.map(String) : [];
  if (!ids.length) return res.status(400).json({ message: "No order given." });
  await Reel.bulkWrite(
    ids.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { $set: { order: i } } } }))
  );
  res.json({ ok: true });
};

exports.saveSection = async (req, res) => {
  const b = req.body || {};
  const data = {};
  if (b.eyebrow !== undefined) data.eyebrow = String(b.eyebrow).trim();
  if (b.title !== undefined) data.title = String(b.title).trim();
  if (b.footnote !== undefined) data.footnote = String(b.footnote).trim();
  if (b.productId !== undefined) data.productId = String(b.productId).trim();
  if (b.visible !== undefined) data.visible = !!b.visible;
  const doc = await ReelSection.findOneAndUpdate(
    { key: "main" },
    { $set: data, $setOnInsert: { key: "main" } },
    { new: true, upsert: true, runValidators: true }
  ).lean();
  res.json({ section: sectionShape({ ...DEFAULT_SECTION, ...doc }) });
};

exports.importDefaults = async (req, res) => {
  if ((await Reel.estimatedDocumentCount()) > 0) {
    return res.status(409).json({ message: "Reels already exist." });
  }
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  const docs = items
    .map((i, n) => ({ ...clean(i), order: n }))
    .filter((i) => i.title && i.src);
  if (!docs.length) return res.status(400).json({ message: "Nothing to import." });
  await Reel.insertMany(docs);
  await ReelSection.findOneAndUpdate(
    { key: "main" },
    { $setOnInsert: { key: "main", ...DEFAULT_SECTION } },
    { upsert: true }
  );
  res.status(201).json({ ok: true, count: docs.length });
};