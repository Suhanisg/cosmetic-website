const express = require("express");
const c = require("../controllers/productController");

const router = express.Router();

router.get("/", c.listPublic);
router.get("/:slug", c.getPublic);

module.exports = router;