const multer = require("multer");
const cloudinary = require("cloudinary").v2;

const MAX_FILES = 2;
const MAX_BYTES = 5 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: MAX_FILES },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|png|webp)$/.test(file.mimetype)) return cb(null, true);
    cb(new Error("Only JPG, PNG or WEBP images are allowed."));
  },
});

const toCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "yoroma/reviews",
        resource_type: "image",
        transformation: [{ width: 1200, crop: "limit", quality: "auto", fetch_format: "auto" }],
      },
      (err, result) => (err ? reject(err) : resolve(result.secure_url))
    );
    stream.end(buffer);
  });

const uploadPhotos = (files = []) => Promise.all(files.map((f) => toCloudinary(f.buffer)));

module.exports = { upload: upload.array("photos", MAX_FILES), uploadPhotos };