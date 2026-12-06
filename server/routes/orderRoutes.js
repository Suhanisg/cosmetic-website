const express = require("express");
const rateLimit = require("express-rate-limit");
const c = require("../controllers/orderController");

const router = express.Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests. Please try again later." },
});

router.post("/", limiter, c.create);
router.post("/verify", c.verify);

module.exports = router;