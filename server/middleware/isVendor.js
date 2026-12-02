import Vendor from "../models/Vendor.js";

// `auth` ke baad: login user ki dukaan req.vendor mein. approved=true → sirf approved owner aage.
const isVendor = (approved = true) => async (req, res, next) => {
  try {
    const vendor = await Vendor.findOne({ userId: req.userId });
    if (!vendor) return res.status(403).json({ message: "Seller account not found", error: true, success: false, noVendor: true });
    if (approved && vendor.status !== "approved") {
      return res.status(403).json({ message: vendor.status === "suspended" ? "Your store is suspended. Please contact support." : "Your store is not approved yet", error: true, success: false, vendorStatus: vendor.status });
    }
    req.vendor = vendor;
    next();
  } catch (error) {
    return res.status(500).json({ message: error.message, error: true, success: false });
  }
};

export default isVendor;
