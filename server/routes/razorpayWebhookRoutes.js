const express = require("express");
const { handle } = require("../controllers/razorpayWebhookController");

const router = express.Router();

router.post("/", express.raw({ type: "application/json", limit: "1mb" }), handle);

module.exports = router;