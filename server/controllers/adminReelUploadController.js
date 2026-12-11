const { uploadVideo, uploadPoster, autoPoster } = require("../utils/reelUpload");

exports.upload = async (req, res) => {
  const video = req.files && req.files.video && req.files.video[0];
  const cover = req.files && req.files.poster && req.files.poster[0];
  if (!video && !cover) return res.status(400).json({ message: "Choose a file to upload." });

  const out = {};
  if (video) {
    const r = await uploadVideo(video.buffer);
    out.src = r.secure_url;
    out.duration = Math.round(r.duration || 0);
    out.poster = autoPoster(r.secure_url);
  }
  if (cover) out.poster = await uploadPoster(cover.buffer);
  res.json(out);
};