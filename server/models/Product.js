const mongoose = require("mongoose");

const money = { type: Number, min: 0 };

const sizeSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    price: { ...money, required: true },
    mrp: { ...money, required: true },
    stockQty: { type: Number, min: 0, default: 0 },
  },
  { _id: false }
);

const adjustSchema = new mongoose.Schema(
  {
    src: { type: String, required: true },
    fit: { type: String, enum: ["cover", "contain"], default: "cover" },
    x: { type: Number, min: 0, max: 100, default: 50 },
    y: { type: Number, min: 0, max: 100, default: 50 },
  },
  { _id: false }
);

const includeSchema = new mongoose.Schema(
  { name: String, note: String, hex: String },
  { _id: false }
);

const shadeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    note: String,
    hex: String,
    hex2: { type: String, default: "" },
    title: { type: String, default: "", trim: true },
    subtitle: String,
    tag: String,
    badge: String,
    cardNote: String,
    deliveryNote: String,
    price: money,
    mrp: money,
    stockQty: { type: Number, min: 0 },
    sizes: [sizeSchema],
    offer: { text: String, code: String },
    highlights: [String],
    includes: [includeSchema],
    images: [String],
    imageAdjust: [adjustSchema],
    filter: { type: String, default: "none" },
  },
  { _id: false }
);

const packSchema = new mongoose.Schema(
  { src: String, filter: { type: String, default: "none" }, hex: String },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, required: true, trim: true },
    tag: String,
    badge: String,
    subtitle: String,
    cardNote: String,
    rating: { type: Number, min: 0, max: 5, default: 0 },
    reviews: { type: Number, min: 0, default: 0 },
    price: money,
    mrp: money,
    stockQty: { type: Number, min: 0, default: 0 },
    sizes: [sizeSchema],
    shades: [shadeSchema],
    images: [String],
    imageAdjust: [adjustSchema],
    filter: { type: String, default: "none" },
    pack: [packSchema],
    includes: [includeSchema],
    offer: { text: String, code: String },
    highlights: [String],
    swatches: [String],
    deliveryNote: String,
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

productSchema.pre("validate", function () {
  if (!this.sizes.length && (this.price == null || this.mrp == null)) {
    this.invalidate("price", "Add price and MRP, or at least one size");
  }
});

productSchema.set("toJSON", {
  transform: (_doc, ret) => {
    const inStock = ret.sizes?.length
      ? ret.sizes.some((s) => s.stockQty > 0)
      : ret.stockQty > 0;
    ret.dbId = ret._id;
    ret.id = ret.slug;
    ret.stock = inStock ? "In Stock" : "Out of Stock";
    if (!ret.sizes?.length) delete ret.sizes;
    if (!ret.shades?.length) delete ret.shades;
    if (!ret.pack?.length) delete ret.pack;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("Product", productSchema);