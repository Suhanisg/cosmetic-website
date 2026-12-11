const express = require("express");
const c = require("../controllers/reelController");

const router = express.Router();
router.get("/", c.listPublic);

module.exports = router;