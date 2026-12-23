require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const adminProductRoutes = require("./routes/adminProductRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const orderRoutes = require("./routes/orderRoutes");
const adminOrderRoutes = require("./routes/adminOrderRoutes");
const faqRoutes = require("./routes/faqRoutes");
const adminFaqRoutes = require("./routes/adminFaqRoutes");
const { startTrackingSync } = require("./services/trackingSync");
const dashboardRoutes = require("./routes/dashboardRoutes");
const wishlistRoutes = require("./routes/wishlistRoutes");
const adminWishlistRoutes = require("./routes/adminWishlistRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const adminReviewRoutes = require("./routes/adminReviewRoutes");
const reelRoutes = require("./routes/reelRoutes");
const adminReelRoutes = require("./routes/adminReelRoutes");
const cartRoutes = require("./routes/cartRoutes");
const adminCartRoutes = require("./routes/adminCartRoutes");

const pincodeRoutes = require("./routes/pincodeRoutes");
const trackRoutes = require("./routes/trackRoutes");
const razorpayWebhookRoutes = require("./routes/razorpayWebhookRoutes");

const app = express();

app.set("trust proxy", 1);
app.use(helmet());
app.use(
  cors({
    origin: (
      process.env.CLIENT_URL ||
      process.env.CLIENT_ORIGIN ||
      "http://localhost:5173"
    )
      .split(",")
      .map((s) => s.trim()),
  })
);
app.use("/api/webhooks/razorpay", razorpayWebhookRoutes);
app.use(express.json({ limit: "1mb" }));
if (process.env.NODE_ENV !== "production") app.use(morgan("dev"));

app.get("/", (_req, res) => {
  res.send("YOROMA API is running");
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

// ---- Admin APIs ----
app.use("/api/admin/auth", authRoutes);
app.use("/api/admin/products", adminProductRoutes);
app.use("/api/products", productRoutes);
app.use("/api/admin/uploads", uploadRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin/orders", adminOrderRoutes);
app.use("/api/faqs", faqRoutes);
app.use("/api/admin/faqs", adminFaqRoutes);
app.use("/api/admin/dashboard", dashboardRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/admin/wishlist", adminWishlistRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/admin/reviews", adminReviewRoutes);
app.use("/api/reels", reelRoutes);
app.use("/api/admin/reels", adminReelRoutes);
app.use("/api/carts", cartRoutes);
app.use("/api/admin/carts", adminCartRoutes);

app.use("/api/delivery", pincodeRoutes);
app.use("/api/track", trackRoutes);
app.use("/api/coupons", require("./routes/couponRoutes"));
app.use("/api/admin/coupons", require("./routes/adminCouponRoutes"));

// route na mile to
app.use((_req, res) => {
  res.status(404).json({ message: "Route not found." });
});

// koi bhi error aaye to JSON me jawab
app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.name === "MulterError") {
    return res.status(400).json({ message: err.message });
  }
  if (err.name === "ValidationError" || err.name === "CastError") {
    return res.status(400).json({ message: err.message });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: "This slug is already in use." });
  }
  res
    .status(err.statusCode || 500)
    .json({ message: err.message || "Something went wrong." });
});

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      startTrackingSync();
    });
  })
  .catch((err) => {
    console.error("Startup failed:", err.message);
    process.exit(1);
  });