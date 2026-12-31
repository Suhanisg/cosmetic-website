const express = require("express");
const multer = require("multer");
const { v2: cloudinary } = require("cloudinary");
const { protect } = require("../middleware/auth");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const MAX_FILES = 8;
const MAX_IMAGE_MB = 5;
const MAX_VIDEO_MB = 50;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

const badRequest = (message) => Object.assign(new Error(message), { statusCode: 400 });

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_VIDEO_MB * 1024 * 1024, files: MAX_FILES },
  fileFilter: (_req, file, cb) => {
    if ([...IMAGE_TYPES, ...VIDEO_TYPES].includes(file.mimetype)) return cb(null, true);
    cb(badRequest("Only JPG, PNG, WEBP images or MP4, WEBM, MOV videos are allowed."));
  },
});

const receive = (req, res, next) =>
  upload.array("images", MAX_FILES)(req, res, (err) => {
    if (!err) return next();
    const messages = {
      LIMIT_FILE_SIZE: `Video must be under ${MAX_VIDEO_MB} MB.`,
      LIMIT_FILE_COUNT: `You can upload up to ${MAX_FILES} files at a time.`,
      LIMIT_UNEXPECTED_FILE: `You can upload up to ${MAX_FILES} files at a time.`,
    };
    res.status(400).json({ message: messages[err.code] || err.message });
  });

const toCloudinary = (file) =>
  new Promise((resolve, reject) => {
    const resourceType = VIDEO_TYPES.includes(file.mimetype) ? "video" : "image";
    cloudinary.uploader
      .upload_stream(
        { folder: "yoroma/products", resource_type: resourceType },
        (error, result) => (error ? reject(error) : resolve(result.secure_url))
      )
      .end(file.buffer);
  });

const router = express.Router();

router.post("/", protect, receive, async (req, res, next) => {
  if (!req.files?.length) {
    return res.status(400).json({ message: "Please select at least one file." });
  }
  const bigImage = req.files.some(
    (f) => IMAGE_TYPES.includes(f.mimetype) && f.size > MAX_IMAGE_MB * 1024 * 1024
  );
  if (bigImage) {
    return res.status(400).json({ message: `Each image must be under ${MAX_IMAGE_MB} MB.` });
  }
  try {
    const urls = await Promise.all(req.files.map(toCloudinary));
    res.status(201).json({ urls });
  } catch (err) {
    next(err);
  }
});

module.exports = router;