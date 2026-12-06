const mongoose = require("mongoose");

const faqSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true, maxlength: 300 },
    answer: { type: String, trim: true, maxlength: 2000, default: "" },
    group: {
      type: String,
      enum: ["product", "delivery", "payment", "returns", "community"],
      default: "product",
    },
    // kis product page par dikhe: "all", category (Sindoor/Combo/Kumkum) ya product id
    tags: { type: [String], default: ["all"] },
    // pending = abhi decide nahi hua, approved = store par dikh raha, rejected = hata diya
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    source: { type: String, enum: ["admin", "customer"], default: "admin" },
    userName: { type: String, trim: true, maxlength: 80, default: "" },
    contact: { type: String, trim: true, maxlength: 120, default: "" },
    order: { type: Number, default: 0 }, // store par kis number pe dikhe
  },
  { timestamps: true }
);

faqSchema.index({ status: 1, order: 1, createdAt: -1 });

module.exports = mongoose.model("Faq", faqSchema);