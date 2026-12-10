const express = require("express");
const c = require("../controllers/adminReviewController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.use(protect);
router.get("/", c.overview);
router.patch("/:id", c.setStatus);
router.delete("/:id", c.remove);

module.exports = router;