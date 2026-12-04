const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Admin = require("../models/Admin");

(async () => {
  const name = (process.env.ADMIN_NAME || "Owner").trim();
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";
  const reset = process.argv.includes("--reset");

  if (!email || password.length < 8) {
    console.error("server/.env me ADMIN_EMAIL aur ADMIN_PASSWORD (8+ characters) daalo.");
    process.exit(1);
  }

  try {
    await connectDB();
    const existing = await Admin.findOne({ email }).select("+password");

    if (existing && reset) {
      existing.password = password;
      await existing.save();
      console.log(`✓ Password reset ho gaya: ${email}`);
    } else if (existing) {
      console.log(`Admin already exists: ${email} (password badalna ho to --reset lagao)`);
    } else {
      await Admin.create({ name, email, password });
      console.log(`✓ Admin ban gaya: ${email}`);
    }
  } catch (err) {
    console.error("Failed:", err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();