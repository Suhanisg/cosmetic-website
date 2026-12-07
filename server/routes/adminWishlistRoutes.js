const express = require("express");
const { protect } = require("../middleware/auth");
const {
  summary,
  leads,
  setFollowedUp,
} = require("../controllers/wishlistController");

const router = express.Router();

router.use(protect);

router.get("/summary", summary);
router.get("/leads", leads);
router.patch("/leads/:phone", setFollowedUp);

module.exports = router;