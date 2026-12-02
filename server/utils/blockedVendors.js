import Vendor from "../models/Vendor.js";

// Jin owners ke products store par nahi dikhne chahiye (approved nahi / vacation). 60 sec cache.
let cache = null;
let at = 0;
export const blockedVendorIds = async () => {
  if (cache && Date.now() - at < 60000) return cache;
  const list = await Vendor.find({ $or: [{ status: { $ne: "approved" } }, { vacation: true }] }).select("_id").lean();
  cache = list.map((v) => v._id);
  at = Date.now();
  return cache;
};
export const resetBlockedVendors = () => { cache = null; };
