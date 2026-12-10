const express = require("express");
const rateLimit = require("express-rate-limit");
const c = require("../controllers/reviewController");
const { upload } = require("../utils/reviewUpload");

const router = express.Router();

const submitLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many reviews from this device. Please try again later." },
});

const withUpload = (req, res, next) =>
  upload(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.message || "Invalid upload." });
    next();
  });

router.get("/", c.listApproved);
router.post("/", submitLimiter, withUpload, c.submit);

module.exports = router;