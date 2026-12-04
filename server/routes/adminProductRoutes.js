const express = require("express");
const c = require("../controllers/productController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.use(protect);
router.route("/").get(c.listAll).post(c.create);
router.route("/:id").get(c.getOne).patch(c.update).delete(c.remove);

module.exports = router;