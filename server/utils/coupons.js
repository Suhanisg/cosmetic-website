const Coupon = require("../models/Coupon");

const normalizeCode = (code) => String(code || "").trim().toUpperCase();

// Discount ka saara hisaab sirf yahin hota hai (preview aur order dono ke liye)
const calculate = (coupon, subtotal) => {
  const reject = (message) => ({ valid: false, discountAmount: 0, finalTotal: subtotal, message });

  if (!coupon || !coupon.isActive) return reject("This code is not valid.");
  if (coupon.expiresAt && coupon.expiresAt <= new Date()) return reject("This code has expired.");
  if (subtotal < coupon.minOrderAmount) {
    return reject(`Add items worth ₹${coupon.minOrderAmount - subtotal} more to use this code.`);
  }

  let discount =
    coupon.discountType === "PERCENTAGE"
      ? Math.floor((subtotal * coupon.discountValue) / 100)
      : coupon.discountValue;

  if (coupon.discountType === "PERCENTAGE" && coupon.maxDiscountAmount) {
    discount = Math.min(discount, coupon.maxDiscountAmount);
  }
  // Razorpay ko kam se kam ₹1 chahiye
  discount = Math.max(0, Math.min(discount, subtotal - 1));
  if (!discount) return reject("This code cannot be used on this order.");

  return {
    valid: true,
    discountAmount: discount,
    finalTotal: subtotal - discount,
    message: `You saved ₹${discount}!`,
  };
};

const applyCoupon = async (code, subtotal) => {
  const clean = normalizeCode(code);
  const coupon = clean ? await Coupon.findOne({ code: clean }) : null;
  return { code: clean, ...calculate(coupon, subtotal) };
};

module.exports = { normalizeCode, calculate, applyCoupon };