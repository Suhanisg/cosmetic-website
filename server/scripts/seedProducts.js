const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Product = require("../models/Product");

const file = path.join(__dirname, "../../client/src/data/products.js");
const source = fs
  .readFileSync(file, "utf8")
  .replace(/^import .*$/m, 'const dummyPhoto = "";')
  .replace(/^export /gm, "");
const products = new Function(`${source}\nreturn products;`)();

const toDoc = ({ id, images = [], sizes = [], shades = [], ...rest }) => ({
  ...rest,
  slug: id,
  stockQty: 10,
  images: images.filter(Boolean),
  sizes: sizes.map((s) => ({ ...s, stockQty: 10 })),
  shades: shades.map((s) => ({ ...s, images: s.images.filter(Boolean) })),
});

(async () => {
  try {
    await connectDB();
    for (const item of products) {
      if (await Product.exists({ slug: item.id })) {
        console.log(`Skipped: ${item.id}`);
        continue;
      }
      await Product.create(toDoc(item));
      console.log(`Added: ${item.id}`);
    }
  } catch (err) {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();