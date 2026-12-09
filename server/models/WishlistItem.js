const mongoose = require("mongoose");

const wishlistItemSchema = new mongoose.Schema(
  {
    anonId: { type: String, required: true, index: true },
    phone: { type: String, default: "", index: true }, // 10-digit, bina +91
    productId: { type: String, required: true },
    productName: { type: String, required: true, trim: true, maxlength: 200 },
    productPrice: { type: Number, default: 0 },
    productImage: { type: String, default: "" },
    followedUp: { type: Boolean, default: false },
    followedUpAt: { type: Date },
        followUpCount: { type: Number, default: 0 },
    ordered: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// ek browser ek product ek hi baar save kar sakta hai
wishlistItemSchema.index({ anonId: 1, productId: 1 }, { unique: true });

module.exports = mongoose.model("WishlistItem", wishlistItemSchema);3