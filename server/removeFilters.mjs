import "dotenv/config";
import mongoose from "mongoose";

await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);

const products = mongoose.connection.db.collection("products");

for (const product of await products.find().toArray()) {
  const update = { filter: "none" };
  for (const key of ["shades", "pack"]) {
    if (product[key]?.length) {
      update[key] = product[key].map((item) => ({ ...item, filter: "none" }));
    }
  }
  await products.updateOne({ _id: product._id }, { $set: update });
}

console.log("Filters removed");
await mongoose.disconnect();