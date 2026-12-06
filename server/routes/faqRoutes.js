const express = require("express");
const rateLimit = require("express-rate-limit");
const { listPublic, submit } = require("../controllers/faqController");

const router = express.Router();

// ek IP se ghante me max 5 sawal (spam rokne ke liye)
const submitLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many questions sent. Please try again later." },
});

router.get("/", listPublic);
router.post("/", submitLimiter, submit);

module.exports = router;