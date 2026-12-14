// Usage (server folder se):  node scripts/resetAdmin.js
// .env ke ADMIN_NAME / ADMIN_EMAIL / ADMIN_PASSWORD ko DB mein set karta hai.
require("dotenv").config();
const mongoose = require("mongoose");
const Admin = require("../models/Admin");

(async () => {
  const name = (process.env.ADMIN_NAME || "Admin").trim();
  const email = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || "");

  if (!email || password.length < 8) {
    console.error("ADMIN_EMAIL aur ADMIN_PASSWORD (min 8 characters) .env mein hona chahiye.");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);

  // 1) same email wala admin  2) nahi mila to pehla owner  3) warna naya
  let admin =
    (await Admin.findOne({ email }).select("+password")) ||
    (await Admin.findOne({ role: "owner" }).sort({ createdAt: 1 }).select("+password"));

  if (admin) {
    const oldEmail = admin.email;
    admin.name = name;
    admin.email = email;
    admin.password = password; // save() par automatically hash ho jayega
    admin.isActive = true;
    await admin.save();
    console.log(`Admin updated: ${oldEmail} -> ${email}`);
  } else {
    await Admin.create({ name, email, password, role: "owner" });
    console.log(`Admin created: ${email}`);
  }

  await mongoose.disconnect();
  process.exit(0);
})().catch((err) => {
  console.error("Failed:", err.message);
  process.exit(1);
});