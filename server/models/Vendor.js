import mongoose from "mongoose";

// Owner / seller ki dukaan. Ek user = ek dukaan. Admin approve kare tabhi bech sakta hai.
const vendorSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.ObjectId, ref: "User", required: true, unique: true },
    storeName: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    logo: { type: String, default: "" },
    banner: { type: String, default: "" },
    description: { type: String, default: "" },
    email: { type: String, default: "" },
    phone: { type: String, default: "" },
    pickupAddress: {
      line1: { type: String, default: "" },
      line2: { type: String, default: "" },
      city: { type: String, default: "" },
      state: { type: String, default: "" },
      pincode: { type: String, default: "" },
    },
    // KYC / payout (sirf owner + admin ko dikhta)
    business: {
      legalName: { type: String, default: "" },
      gstin: { type: String, default: "" },
      pan: { type: String, default: "" },
    },
    bank: {
      holder: { type: String, default: "" },
      account: { type: String, default: "" },
      ifsc: { type: String, default: "" },
      upi: { type: String, default: "" },
    },
    dispatchDays: { type: Number, default: 2 },
    returnPolicy: { type: String, default: "" },
    // Store page ke liye extra (sab public)
    tagline: { type: String, default: "" },
    warrantyPolicy: { type: String, default: "" },
    supportHours: { type: String, default: "" },
    showContact: { type: Boolean, default: false }, // true = phone / email store page par dikhe
    social: {
      website: { type: String, default: "" },
      instagram: { type: String, default: "" },
      facebook: { type: String, default: "" },
      youtube: { type: String, default: "" },
    },
    vacation: { type: Boolean, default: false }, // true = store par products nahi dikhte
    // Admin controls
    status: { type: String, enum: ["pending", "approved", "rejected", "suspended"], default: "pending" },
    statusNote: { type: String, default: "" },
    commissionRate: { type: Number, default: 10 }, // % har sale par platform ka
    autoApproveProducts: { type: Boolean, default: false },
    // Admin ki permission: owner khud product ko Featured / Today's Deal mein daal sake (bina request)
    promoDirect: {
      featured: { type: Boolean, default: false },
      deal: { type: Boolean, default: false },
    },
    approvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const Vendor = mongoose.model("Vendor", vendorSchema);
export default Vendor;
