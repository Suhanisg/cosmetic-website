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

const attempts = (limit) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many attempts. Please try again in a few minutes." },
  });

const actionLimiter = attempts(10);

router.post("/find-by-phone", attempts(8), t.findByPhone);
router.post("/lookup", attempts(30), t.lookup);
router.post("/cancel", actionLimiter, t.cancel);
router.post("/return", actionLimiter, t.requestReturn);

router.post("/", limiter, c.create);
router.post("/verify", c.verify);

module.exports = router;
