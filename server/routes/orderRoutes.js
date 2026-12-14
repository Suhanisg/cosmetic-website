const express = require("express");
const rateLimit = require("express-rate-limit");
const c = require("../controllers/orderController");
const t = require("../controllers/trackController");

const router = express.Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests. Please try again later." },
});

const manageLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Please try again in a few minutes." },
});

router.post("/lookup", manageLimiter, t.lookup);
router.post("/cancel", manageLimiter, t.cancel);
router.post("/return", manageLimiter, t.requestReturn);

router.post("/", limiter, c.create);
router.post("/verify", c.verify);

module.exports = router;