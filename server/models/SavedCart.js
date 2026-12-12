const mongoose = require("mongoose");

const lineSchema = new mongoose.Schema(
  {
    productId: { type: String, default: "" },
    name: { type: String, required: true },
    variant: { type: String, default: "" },
    qty: { type: Number, default: 1, min: 1 },
    price: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const savedCartSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: true, trim: true, maxlength: 60 },
    whatsappNumber: { type: String, required: true, index: true },
    items: { type: [lineSchema], default: [] },
    subtotal: { type: Number, default: 0 },
    followUps: { type: Number, default: 0 },
    lastFollowUpAt: { type: Date },
    status: { type: String, enum: ["new", "contacted"], default: "new", index: true },
  },
  { timestamps: true }
);

savedCartSchema.index({ createdAt: -1 });

module.exports = mongoose.model("SavedCart", savedCartSchema);