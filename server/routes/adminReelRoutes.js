const express = require("express");
const c = require("../controllers/reelController");
const u = require("../controllers/adminReelUploadController");
const { upload } = require("../utils/reelUpload");
const { protect } = require("../middleware/auth");

const router = express.Router();

const withUpload = (req, res, next) =>
  upload(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.message });
    next();
  });

router.use(protect);
router.get("/", c.listAdmin);
router.put("/section", c.saveSection);
router.patch("/order", c.reorder);
router.post("/import", c.importDefaults);
router.post("/upload", withUpload, u.upload);
router.post("/", c.create);
router.put("/:id", c.update);
router.delete("/:id", c.remove);

module.exports = router;