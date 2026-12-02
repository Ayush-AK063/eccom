import mongoose from "mongoose";

// Owner ki request: product ko Featured ya Today's Deal (ek din) mein dikhao
const promoSchema = new mongoose.Schema(
  {
    vendorId: { type: mongoose.Schema.ObjectId, ref: "Vendor", required: true, index: true },
    productId: { type: mongoose.Schema.ObjectId, ref: "Product", required: true },
    type: { type: String, enum: ["featured", "deal"], required: true },
    date: { type: String, default: "" }, // deal: India date YYYY-MM-DD
    note: { type: String, default: "" }, // owner ka message
    status: { type: String, enum: ["pending", "approved", "rejected", "removed"], default: "pending" },
    adminNote: { type: String, default: "" },
    direct: { type: Boolean, default: false }, // permission se khud live kiya
    decidedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const PromoRequest = mongoose.model("PromoRequest", promoSchema);
export default PromoRequest;
