const bcrypt = require("bcryptjs");
const Admin = require("../models/Admin");
const generateToken = require("../utils/generateToken");

// email galat ho tab bhi same time lage (attacker ko pata na chale)
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

const publicAdmin = (a) => ({
  id: a._id,
  name: a.name,
  email: a.email,
  role: a.role,
  lastLoginAt: a.lastLoginAt,
});

// POST /api/admin/auth/login
exports.login = async (req, res, next) => {
  try {
    const body = req.body || {};
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const admin = await Admin.findOne({ email }).select("+password");
    const ok = await bcrypt.compare(password, admin ? admin.password : DUMMY_HASH);

    if (!admin || !ok || !admin.isActive) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    admin.lastLoginAt = new Date();
    await admin.save();

    res.json({ token: generateToken(admin._id), admin: publicAdmin(admin) });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/auth/me
exports.me = (req, res) => {
  res.json({ admin: publicAdmin(req.admin) });
};