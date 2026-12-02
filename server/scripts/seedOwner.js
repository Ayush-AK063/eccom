// Test owner (seller) account: OWNER_EMAIL / OWNER_PASSWORD (.env) se user + approved dukaan banata hai.
// node scripts/seedOwner.js  — dobara chalao to password + dukaan reset ho jaate hain
import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Vendor from "../models/Vendor.js";

const { OWNER_EMAIL, OWNER_PASSWORD, MONGO_URI } = process.env;
if (!OWNER_EMAIL || !OWNER_PASSWORD) { console.log("OWNER_EMAIL / OWNER_PASSWORD missing in .env"); process.exit(1); }

await mongoose.connect(MONGO_URI);
const password = await bcrypt.hash(OWNER_PASSWORD, await bcrypt.genSalt(10));
const user = await User.findOneAndUpdate(
  { email: OWNER_EMAIL },
  { $set: { password, hasPassword: true, verify_email: true, status: "active" }, $setOnInsert: { name: "Demo Seller", role: "user" } },
  { upsert: true, new: true }
);
await Vendor.findOneAndUpdate(
  { userId: user._id },
  {
    $set: { status: "approved", approvedAt: new Date() },
    $setOnInsert: {
      storeName: "Demo Seller Store", slug: "demo-seller-store", email: OWNER_EMAIL, phone: "9876543210",
      description: "Test seller account for the owner panel.",
      pickupAddress: { line1: "12 Market Road", city: "Jaipur", state: "Rajasthan", pincode: "302001" },
      commissionRate: 10,
    },
  },
  { upsert: true, new: true }
);
console.log("owner ready:", user._id.toString());
await mongoose.disconnect();
