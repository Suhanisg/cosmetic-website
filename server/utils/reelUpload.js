const multer = require("multer");
const cloudinary = require("cloudinary").v2;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 60 * 1024 * 1024, files: 2 },
  fileFilter: (_req, file, cb) => {
    if (file.fieldname === "video" && /^video\/(mp4|quicktime|webm)$/.test(file.mimetype)) {
      return cb(null, true);
    }
    if (file.fieldname === "poster" && /^image\/(jpeg|png|webp)$/.test(file.mimetype)) {
      return cb(null, true);
    }
    cb(new Error("Video must be MP4, MOV or WEBM (max 60 MB). Cover must be JPG, PNG or WEBP."));
  },
}).fields([
  { name: "video", maxCount: 1 },
  { name: "poster", maxCount: 1 },
]);

const toCloudinary = (buffer, options) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (err, result) =>
      err ? reject(err) : resolve(result)
    );
    stream.end(buffer);
  });

const uploadVideo = (buffer) =>
  toCloudinary(buffer, {
    folder: "yoroma/reels",
    resource_type: "video",
    eager_async: false,
  });

const uploadPoster = async (buffer) => {
  const r = await toCloudinary(buffer, {
    folder: "yoroma/reels/covers",
    resource_type: "image",
    transformation: [{ width: 720, crop: "limit", quality: "auto", fetch_format: "auto" }],
  });
  return r.secure_url;
};

const autoPoster = (videoUrl) =>
  videoUrl
    .replace("/video/upload/", "/video/upload/so_1,w_540,c_limit,q_auto/")
    .replace(/\.[a-z0-9]+$/i, ".jpg");

module.exports = { upload, uploadVideo, uploadPoster, autoPoster };