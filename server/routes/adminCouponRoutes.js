const express = require("express");
const { protect } = require("../middleware/auth");
const c = require("../controllers/couponController");

const router = express.Router();

router.use(protect);

router.get("/", c.list);
router.post("/", c.create);
router.patch("/:id", c.update); // edit + active/banner toggle
router.delete("/:id", c.remove);

module.exports = router;