const path = require("path");
const { pathToFileURL } = require("url");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Faq = require("../models/Faq");

(async () => {
  try {
    await connectDB();

    if ((await Faq.countDocuments()) > 0) {
      console.log("FAQs database me pehle se hain, kuch nahi kiya.");
      return;
    }

    const file = path.join(__dirname, "..", "..", "client", "src", "data", "faqs.js");
    const { faqs } = await import(pathToFileURL(file).href);

    const docs = faqs.items.map((f, i) => ({
      question: f.q,
      answer: f.a,
      group: f.group,
      tags: f.tags,
      status: "approved",
      source: "admin",
      order: i + 1,
    }));

    await Faq.insertMany(docs);
    console.log(`✓ ${docs.length} FAQs database me daal diye.`);
  } catch (err) {
    console.error("Failed:", err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();