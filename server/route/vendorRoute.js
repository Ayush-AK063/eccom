import { Router } from "express";
import auth from "../middleware/auth.js";
import isAdmin from "../middleware/isAdmin.js";
import isVendor from "../middleware/isVendor.js";
import upload from "../middleware/multer.js";
import {
  myStore, applyVendor, updateMyStore, myProducts, myProduct, createMyProduct, updateMyProduct, updateMyStock,
  deleteMyProducts, uploadVendorImages, deleteVendorImage, myOrders, updateMyShipment, myDashboard,
  adminVendors, adminUpdateVendor, adminVendorDetails, adminCreateVendor, adminPendingProducts, myPromotions, requestPromotion, cancelPromotion, adminPromotions, adminDecidePromotion, adminReviewProduct, publicStore,
} from "../controllers/vendorController.js";

const r = Router();
const owner = [auth, isVendor(true)];

// Owner — dukaan
r.get("/me", auth, myStore);
r.post("/apply", auth, applyVendor);
r.put("/me", auth, isVendor(false), updateMyStore);
r.post("/upload-images", auth, isVendor(false), upload.array("images"), uploadVendorImages);
r.delete("/deleteimage", auth, isVendor(false), deleteVendorImage);

// Owner — products, stock, orders (sirf approved dukaan)
r.get("/dashboard", ...owner, myDashboard);
r.get("/products", ...owner, myProducts);
r.post("/products", ...owner, createMyProduct);
r.post("/products/delete-multiple", ...owner, deleteMyProducts);
r.get("/products/:id", ...owner, myProduct);
r.put("/products/:id", ...owner, updateMyProduct);
r.put("/products/:id/stock", ...owner, updateMyStock);
r.delete("/products/:id", ...owner, deleteMyProducts);
r.get("/orders", ...owner, myOrders);
r.put("/orders/:id", ...owner, updateMyShipment);
r.get("/promotions", ...owner, myPromotions);
r.post("/promotions", ...owner, requestPromotion);
r.delete("/promotions/:id", ...owner, cancelPromotion);

// Admin
r.get("/admin/all", auth, isAdmin, adminVendors);
r.get("/admin/approvals", auth, isAdmin, adminPendingProducts);
r.get("/admin/promotions", auth, isAdmin, adminPromotions);
r.put("/admin/promotions/:id", auth, isAdmin, adminDecidePromotion);
r.post("/admin/create", auth, isAdmin, adminCreateVendor);
r.get("/admin/:id", auth, isAdmin, adminVendorDetails);
r.put("/admin/product/:id", auth, isAdmin, adminReviewProduct);
r.put("/admin/:id", auth, isAdmin, adminUpdateVendor);

// Public
r.get("/store/:slug", publicStore);

export default r;
