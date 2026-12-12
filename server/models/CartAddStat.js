const mongoose = require("mongoose");

const cartAddStatSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true, unique: true },
    productName: { type: String, required: true },
    count: { type: Number, default: 0 },
    units: { type: Number, default: 0 },
    lastAddedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CartAddStat", cartAddStatSchema);