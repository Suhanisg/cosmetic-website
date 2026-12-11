const mongoose = require("mongoose");

const reelSectionSchema = new mongoose.Schema(
  {
    key: { type: String, default: "main", unique: true },
    eyebrow: { type: String, trim: true, maxlength: 60, default: "SEE IT IN ACTION" },
    title: { type: String, trim: true, maxlength: 100, default: "Watch how it goes on" },
    footnote: { type: String, trim: true, maxlength: 140, default: "Reel videos from our Instagram" },
    productId: { type: String, trim: true, default: "premium-sindoor" },
    visible: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ReelSection", reelSectionSchema);