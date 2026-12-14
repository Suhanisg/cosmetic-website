const express = require("express");
const rateLimit = require("express-rate-limit");
const c = require("../controllers/couponController");

const router = express.Router();

// code guess karne se rokne ke liye
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Please try again later." },
});

router.get("/active-banner", c.activeBanner);
router.get("/available", c.available);
router.post("/validate", limiter, c.validate);

module.exports = router;