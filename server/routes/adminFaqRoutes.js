const express = require("express");
const { protect } = require("../middleware/auth");
const {
  adminList,
  adminCreate,
  adminUpdate,
  adminRemove,
} = require("../controllers/faqController");

const router = express.Router();

router.use(protect);

router.route("/").get(adminList).post(adminCreate);
router.route("/:id").patch(adminUpdate).delete(adminRemove);

module.exports = router;