const express = require("express");
const rateLimit = require("express-rate-limit");
const c = require("../controllers/trackController");

const router = express.Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests. Please try again in a few minutes." },
});

router.get("/", limiter, c.lookup);

module.exports = router;