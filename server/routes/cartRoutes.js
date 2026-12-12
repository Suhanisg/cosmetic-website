const express = require("express");
const rateLimit = require("express-rate-limit");
const c = require("../controllers/cartController");

const router = express.Router();

const saveLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests. Please try again a little later." },
});

const trackLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests." },
});

router.post("/", saveLimiter, c.save);
router.post("/track", trackLimiter, c.track);

module.exports = router;