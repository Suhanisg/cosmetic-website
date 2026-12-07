const express = require("express");
const rateLimit = require("express-rate-limit");
const { add, remove, link } = require("../controllers/wishlistController");

const router = express.Router();

// spam rokne ke liye: ek IP se 15 minute me max 100 requests
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests. Please try again later." },
});
router.use(limiter);

router.post("/", add);
router.post("/link", link);
router.delete("/:anonId/:productId", remove);

module.exports = router;