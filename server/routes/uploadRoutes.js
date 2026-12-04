const express = require("express");
const multer = require("multer");
const { v2: cloudinary } = require("cloudinary");
const { protect } = require("../middleware/auth");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 6 },
  fileFilter: (_req, file, cb) => {
    if (["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      return cb(null, true);
    }
    const err = new Error("Only JPG, PNG or WEBP images are allowed.");
    err.statusCode = 400;
    cb(err);
  },
});

const toCloudinary = (file) =>
  new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder: "yoroma/products" }, (error, result) =>
        error ? reject(error) : resolve(result.secure_url)
      )
      .end(file.buffer);
  });

const router = express.Router();

router.post("/", protect, upload.array("images", 6), async (req, res) => {
  if (!req.files?.length) {
    return res.status(400).json({ message: "Please select at least one image." });
  }
  const urls = await Promise.all(req.files.map(toCloudinary));
  res.status(201).json({ urls });
});

module.exports = router;