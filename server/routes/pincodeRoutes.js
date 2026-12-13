const express = require("express");
const rateLimit = require("express-rate-limit");
const c = require("../controllers/pincodeController");

const router = express.Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests. Please try again in a few minutes." },
});

router.get("/check", limiter, c.check);

module.exports = router;