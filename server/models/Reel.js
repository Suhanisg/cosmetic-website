const mongoose = require("mongoose");

const reelSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 80 },
    src: { type: String, required: true, trim: true },
    poster: { type: String, trim: true, default: "" },
    link: { type: String, trim: true, default: "" },
    productId: { type: String, trim: true, default: "" },
    tone: { type: String, enum: ["sand", "blush", "sage", "gold"], default: "sand" },
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0, index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Reel", reelSchema);