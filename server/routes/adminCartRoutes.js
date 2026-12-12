const express = require("express");
const c = require("../controllers/cartController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.use(protect);
router.get("/", c.overview);
router.patch("/:id", c.setStatus);
router.post("/:id/followup", c.followUp);
router.delete("/:id", c.remove);

module.exports = router;