const mongoose = require("mongoose");

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9]{3,20}$/, "Code must be 3-20 letters or numbers, without spaces."],
    },
    title: { type: String, required: true, trim: true, maxlength: 60 },
    subtitle: { type: String, trim: true, maxlength: 80, default: "" },
    discountType: { type: String, enum: ["PERCENTAGE", "FLAT"], required: true },
    discountValue: { type: Number, required: true, min: [1, "Discount must be at least 1."] },
    minOrderAmount: { type: Number, min: 0, default: 0 },
    maxDiscountAmount: { type: Number, min: 1 },
    isActive: { type: Boolean, default: true },
    showFloatingBanner: { type: Boolean, default: false },
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

couponSchema.pre("validate", function () {
  if (this.discountType === "PERCENTAGE" && this.discountValue > 100) {
    this.invalidate("discountValue", "Percentage cannot be more than 100.");
  }
});

module.exports = mongoose.model("Coupon", couponSchema);