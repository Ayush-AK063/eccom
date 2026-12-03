import fs from "fs";
import bcrypt from "bcryptjs";
import { v2 as cloudinary } from "cloudinary";
import Vendor from "../models/Vendor.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import User from "../models/User.js";
import { buildProductData } from "./productController.js";
import { resetBlockedVendors } from "../utils/blockedVendors.js";
import PromoRequest from "../models/PromoRequest.js";
import { Review } from "../models/Review.js";
import { applyPromo, removePromo, istToday } from "../utils/promotions.js";

const ok = (res, data, extra = {}) => res.status(200).json({ success: true, error: false, data, ...extra });
const bad = (res, message, code = 400) => res.status(code).json({ success: false, error: true, message });
const str = (v, n = 200) => String(v ?? "").trim().slice(0, n);
const slugify = (s) => String(s || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "store";
const ALL = { includeHidden: true };

const uniqueSlug = async (name, selfId) => {
  const base = slugify(name);
  let slug = base;
  for (let i = 2; await Vendor.exists({ slug, ...(selfId ? { _id: { $ne: selfId } } : {}) }); i++) slug = `${base}-${i}`;
  return slug;
};

// Owner ke editable fields (status / commission sirf admin)
const profileData = (b = {}) => {
  const a = b.pickupAddress || {}, bz = b.business || {}, bk = b.bank || {};
  return {
    storeName: str(b.storeName, 80),
    logo: str(b.logo, 500),
    banner: str(b.banner, 500),
    description: str(b.description, 2000),
    email: str(b.email, 120),
    phone: str(b.phone, 20),
    pickupAddress: { line1: str(a.line1), line2: str(a.line2), city: str(a.city, 80), state: str(a.state, 80), pincode: str(a.pincode, 10) },
    business: { legalName: str(bz.legalName, 120), gstin: str(bz.gstin, 20).toUpperCase(), pan: str(bz.pan, 12).toUpperCase() },
    bank: { holder: str(bk.holder, 120), account: str(bk.account, 30), ifsc: str(bk.ifsc, 15).toUpperCase(), upi: str(bk.upi, 80) },
    dispatchDays: Math.max(0, Math.min(30, Number(b.dispatchDays) || 0)),
    returnPolicy: str(b.returnPolicy, 2000),
    tagline: str(b.tagline, 120),
    warrantyPolicy: str(b.warrantyPolicy, 1000),
    supportHours: str(b.supportHours, 80),
    showContact: !!b.showContact,
    social: Object.fromEntries(["website", "instagram", "facebook", "youtube"].map((k) => {
      const u = str(b.social?.[k], 200);
      return [k, !u || /^https?:\/\//i.test(u) ? u : `https://${u}`];
    })),
  };
};

// ───────────── Owner: dukaan ─────────────

// GET /api/vendor/me → dukaan (ya null agar abhi apply nahi kiya)
export const myStore = async (req, res) => {
  try {
    const vendor = await Vendor.findOne({ userId: req.userId });
    return ok(res, vendor);
  } catch (e) { return bad(res, e.message, 500); }
};

// POST /api/vendor/apply — naya seller (admin approve karega)
export const applyVendor = async (req, res) => {
  try {
    if (await Vendor.exists({ userId: req.userId })) return bad(res, "You have already applied");
    const data = profileData(req.body);
    if (!data.storeName) return bad(res, "Store name is required");
    if (!data.phone) return bad(res, "Phone number is required");
    if (!data.pickupAddress.city || !data.pickupAddress.pincode) return bad(res, "Pickup city and pincode are required");
    const user = await User.findById(req.userId).select("email");
    const vendor = await Vendor.create({ ...data, email: data.email || user?.email || "", userId: req.userId, slug: await uniqueSlug(data.storeName), status: "pending" });
    resetBlockedVendors();
    return ok(res, vendor, { message: "Application submitted. We'll review it shortly." });
  } catch (e) { return bad(res, e.message, 500); }
};

// PUT /api/vendor/me — profile badlo
export const updateMyStore = async (req, res) => {
  try {
    const v = req.vendor;
    const data = profileData({ ...v.toObject(), ...req.body, pickupAddress: { ...v.pickupAddress, ...(req.body.pickupAddress || {}) }, business: { ...v.business, ...(req.body.business || {}) }, bank: { ...v.bank, ...(req.body.bank || {}) }, social: { ...(v.social?.toObject?.() || v.social || {}), ...(req.body.social || {}) } });
    if (!data.storeName) return bad(res, "Store name is required");
    if (data.storeName !== v.storeName) data.slug = await uniqueSlug(data.storeName, v._id);
    // Rejected the to dobara bhejne par phir se review
    if (v.status === "rejected") { data.status = "pending"; data.statusNote = ""; }
    if (req.body.vacation !== undefined) data.vacation = !!req.body.vacation;
    v.set(data);
    await v.save();
    resetBlockedVendors();
    return ok(res, v, { message: "Store updated" });
  } catch (e) { return bad(res, e.message, 500); }
};

// ───────────── Owner: products ─────────────

const mine = (req) => ({ vendorId: req.vendor._id });

// GET /api/vendor/products?page&perPage&search&status&stock&approval
export const myProducts = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const perPage = Math.min(100, parseInt(req.query.perPage) || 20);
    const q = mine(req);
    if (req.query.search) q.name = { $regex: String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    if (["active", "draft", "archived"].includes(req.query.status)) q.status = req.query.status === "active" ? { $nin: ["draft", "archived"] } : req.query.status;
    if (["approved", "pending", "rejected"].includes(req.query.approval)) q.approval = req.query.approval;
    if (req.query.stock === "out") q.countInStock = { $lte: 0 };
    else if (req.query.stock === "low") q.$expr = { $and: [{ $gt: ["$countInStock", 0] }, { $lte: ["$countInStock", { $ifNull: ["$lowStockThreshold", 5] }] }] };
    const [total, products, counts] = await Promise.all([
      Product.countDocuments(q).setOptions(ALL),
      Product.find(q).setOptions(ALL).populate("catId", "name").sort({ updatedAt: -1 }).skip((page - 1) * perPage).limit(perPage),
      Product.aggregate([{ $match: mine(req) }, { $group: { _id: "$approval", n: { $sum: 1 } } }]),
    ]);
    const byApproval = Object.fromEntries(counts.map((c) => [c._id, c.n]));
    return ok(res, products, { total, page, totalPages: Math.ceil(total / perPage), byApproval });
  } catch (e) { return bad(res, e.message, 500); }
};

const findMine = (req) => Product.findOne({ _id: req.params.id, ...mine(req) }).setOptions(ALL);

export const myProduct = async (req, res) => {
  try {
    const p = await findMine(req).populate("catId");
    return p ? ok(res, p) : bad(res, "Product not found", 404);
  } catch (e) { return bad(res, e.message, 500); }
};

export const createMyProduct = async (req, res) => {
  try {
    const data = buildProductData(req.body);
    if (!data.name) return bad(res, "Product name is required");
    const product = await new Product({
      ...data,
      productFlags: [], // featured / deals sirf admin
      vendorId: req.vendor._id,
      approval: req.vendor.autoApproveProducts ? "approved" : "pending",
    }).save();
    return res.status(201).json({ success: true, error: false, product, message: product.approval === "pending" ? "Product sent for approval" : "Product created" });
  } catch (e) { return bad(res, e.message, 500); }
};

export const updateMyProduct = async (req, res) => {
  try {
    const product = await findMine(req);
    if (!product) return bad(res, "Product not found", 404);
    const data = buildProductData(req.body);
    if (!data.name) return bad(res, "Product name is required");
    delete data.productFlags; // admin ke flags owner na badle
    product.set(data);
    if (product.approval === "rejected") { product.approval = "pending"; product.approvalNote = ""; }
    await product.save();
    return res.status(200).json({ success: true, error: false, product, message: "Product updated" });
  } catch (e) { return bad(res, e.message, 500); }
};

// PUT /api/vendor/products/:id/stock { countInStock } ya { variants: [{ _id, stock, price? }] }
export const updateMyStock = async (req, res) => {
  try {
    const product = await findMine(req);
    if (!product) return bad(res, "Product not found", 404);
    if (Array.isArray(req.body.variants) && product.variants?.length) {
      req.body.variants.forEach((u) => {
        const v = product.variants.id(u._id);
        if (!v) return;
        if (u.stock !== undefined) v.stock = Math.max(0, parseInt(u.stock) || 0);
      });
    } else if (req.body.countInStock !== undefined) {
      product.countInStock = Math.max(0, parseInt(req.body.countInStock) || 0);
    }
    await product.save();
    return ok(res, product, { message: "Stock updated" });
  } catch (e) { return bad(res, e.message, 500); }
};

const destroyImages = async (urls = []) => {
  for (const u of urls) {
    const name = String(u).split("/").pop().split(".")[0];
    if (name) await cloudinary.uploader.destroy(name).catch(() => {});
  }
};

export const deleteMyProducts = async (req, res) => {
  try {
    const ids = req.params.id ? [req.params.id] : Array.isArray(req.body.ids) ? req.body.ids : [];
    if (!ids.length) return bad(res, "No products selected");
    const list = await Product.find({ _id: { $in: ids }, ...mine(req) }).setOptions(ALL);
    for (const p of list) await destroyImages(p.images);
    // Live promotions (deals calendar) se bhi hatao
    const promos = await PromoRequest.find({ productId: { $in: list.map((p) => p._id) }, status: "approved" });
    for (const r of promos) await removePromo(r);
    await PromoRequest.deleteMany({ productId: { $in: list.map((p) => p._id) } });
    await Product.deleteMany({ _id: { $in: list.map((p) => p._id) } });
    return ok(res, null, { message: `${list.length} product${list.length === 1 ? "" : "s"} deleted` });
  } catch (e) { return bad(res, e.message, 500); }
};

// POST /api/vendor/upload-images (multipart "images")
export const uploadVendorImages = async (req, res) => {
  try {
    const images = [];
    for (const f of req.files || []) {
      const r = await cloudinary.uploader.upload(f.path, { use_filename: true, unique_filename: true, overwrite: false, folder: `vendors/${req.vendor._id}` });
      images.push(r.secure_url);
      fs.unlink(f.path, () => {});
    }
    return res.status(200).json({ success: true, images, message: "Image uploaded successfully" });
  } catch (e) { return bad(res, e.message || e, 500); }
};

// DELETE /api/vendor/deleteimage?img= — sirf apne folder ki image
export const deleteVendorImage = async (req, res) => {
  try {
    const url = String(req.query.img || "");
    const m = url.match(/\/upload\/(?:v\d+\/)?(vendors\/[^/]+\/[^.]+)\./);
    if (!m || !m[1].startsWith(`vendors/${req.vendor._id}/`)) return bad(res, "Not allowed", 403);
    await cloudinary.uploader.destroy(m[1]).catch(() => {});
    return ok(res, null);
  } catch (e) { return bad(res, e.message, 500); }
};

// ───────────── Owner: orders ─────────────

// Order ka sirf owner wala hissa: uske items, uska shipment, customer ka naam + delivery address
const vendorView = (o, vid) => {
  const items = (o.products || []).filter((p) => String(p.vendorId) === String(vid));
  const ship = (o.vendorShipments || []).find((s) => String(s.vendorId) === String(vid)) || { status: "pending" };
  const a = o.deliveryAddress || {};
  return {
    _id: o._id,
    createdAt: o.createdAt,
    orderStatus: o.orderStatus,
    paymentMethod: o.paymentMethod,
    customer: a.name || "",
    deliveryAddress: { name: a.name, mobile: a.mobile, flatHouse: a.flatHouse, areaStreet: a.areaStreet, landmark: a.landmark, townCity: a.townCity, state: a.state, pincode: a.pincode, country: a.country },
    items,
    itemsTotal: items.reduce((s, i) => s + (i.subTotal || 0), 0),
    units: items.reduce((s, i) => s + (i.quantity || 0), 0),
    shipment: ship,
    returnRequest: o.returnRequest?.status ? { status: o.returnRequest.status, type: o.returnRequest.type, reason: o.returnRequest.reason } : null,
  };
};

// GET /api/vendor/orders?status=
export const myOrders = async (req, res) => {
  try {
    const vid = req.vendor._id;
    const orders = await Order.find({ "products.vendorId": vid }).sort({ createdAt: -1 }).limit(1000).lean();
    let list = orders.map((o) => vendorView(o, vid));
    const counts = list.reduce((m, o) => { const k = o.orderStatus === "cancelled" ? "cancelled" : o.shipment.status; m[k] = (m[k] || 0) + 1; return m; }, {});
    const st = req.query.status;
    if (st) list = list.filter((o) => (st === "cancelled" ? o.orderStatus === "cancelled" : o.orderStatus !== "cancelled" && o.shipment.status === st));
    return ok(res, list, { counts });
  } catch (e) { return bad(res, e.message, 500); }
};

const SHIP_FLOW = ["pending", "accepted", "packed", "shipped", "delivered"];

// PUT /api/vendor/orders/:id { status, courier, number, url, note }
export const updateMyShipment = async (req, res) => {
  try {
    const vid = req.vendor._id;
    const order = await Order.findOne({ _id: req.params.id, "products.vendorId": vid });
    if (!order) return bad(res, "Order not found", 404);
    if (order.orderStatus === "cancelled") return bad(res, "This order was cancelled");
    let ship = order.vendorShipments.find((s) => String(s.vendorId) === String(vid));
    if (!ship) { order.vendorShipments.push({ vendorId: vid, status: "pending" }); ship = order.vendorShipments[order.vendorShipments.length - 1]; }
    const { status } = req.body;
    if (status) {
      // Owner delivered khud mark nahi karta (admin / courier); sirf aage badho
      if (!["accepted", "packed", "shipped"].includes(status)) return bad(res, "Invalid status");
      if (SHIP_FLOW.indexOf(status) < SHIP_FLOW.indexOf(ship.status)) return bad(res, `Already ${ship.status}`);
      if (status === "shipped" && !str(req.body.number || ship.number)) return bad(res, "Add the tracking number before marking shipped");
      ship.status = status;
    }
    ["courier", "number", "url", "note"].forEach((k) => { if (req.body[k] !== undefined) ship[k] = str(req.body[k], k === "url" ? 300 : 120); });
    ship.updatedAt = new Date();
    // Sirf ek hi owner ka order → main order bhi aage badhe (customer ko tracking dikhe)
    const vendors = new Set(order.products.map((p) => String(p.vendorId || "platform")));
    if (vendors.size === 1) {
      if (ship.status === "accepted" && order.orderStatus === "pending") { order.orderStatus = "confirmed"; order.statusHistory.push({ status: "confirmed", at: new Date() }); }
      if (ship.status === "shipped" && ["pending", "confirmed"].includes(order.orderStatus)) { order.orderStatus = "shipped"; order.statusHistory.push({ status: "shipped", at: new Date() }); }
      if (ship.number) order.tracking = { courier: ship.courier, number: ship.number, url: ship.url };
    }
    await order.save();
    return ok(res, vendorView(order.toObject(), vid), { message: "Order updated" });
  } catch (e) { return bad(res, e.message, 500); }
};

// ───────────── Owner: dashboard ─────────────

export const myDashboard = async (req, res) => {
  try {
    const v = req.vendor;
    const vid = v._id;
    const [orders, productCounts, lowStock] = await Promise.all([
      Order.find({ "products.vendorId": vid }).sort({ createdAt: -1 }).lean(),
      Product.aggregate([{ $match: { vendorId: vid } }, { $group: { _id: "$approval", n: { $sum: 1 }, out: { $sum: { $cond: [{ $lte: ["$countInStock", 0] }, 1, 0] } } } }]),
      Product.find({ vendorId: vid, $expr: { $lte: ["$countInStock", { $ifNull: ["$lowStockThreshold", 5] }] } }).setOptions(ALL).select("name images countInStock lowStockThreshold").sort({ countInStock: 1 }).limit(8).lean(),
    ]);
    const views = orders.map((o) => vendorView(o, vid));
    const live = views.filter((o) => o.orderStatus !== "cancelled");
    const delivered = live.filter((o) => o.orderStatus === "delivered");
    const gross = delivered.reduce((s, o) => s + o.itemsTotal, 0);
    const commission = Math.round(gross * (v.commissionRate || 0)) / 100;
    const now = new Date();
    const months = [...Array(6)].map((_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1); return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleString("en-IN", { month: "short" }), sales: 0, orders: 0 }; });
    live.forEach((o) => { const d = new Date(o.createdAt); const m = months.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`); if (m) { m.sales += o.itemsTotal; m.orders += 1; } });
    const pc = Object.fromEntries(productCounts.map((c) => [c._id, c]));
    const topMap = {};
    live.forEach((o) => o.items.forEach((i) => { const k = String(i.productId); topMap[k] = topMap[k] || { name: i.productTitle, image: i.image, units: 0, sales: 0 }; topMap[k].units += i.quantity; topMap[k].sales += i.subTotal; }));
    return ok(res, {
      products: { total: productCounts.reduce((s, c) => s + c.n, 0), approved: pc.approved?.n || 0, pending: pc.pending?.n || 0, rejected: pc.rejected?.n || 0, outOfStock: productCounts.reduce((s, c) => s + c.out, 0) },
      orders: { total: live.length, toShip: live.filter((o) => ["pending", "accepted", "packed"].includes(o.shipment.status)).length, newOrders: live.filter((o) => o.shipment.status === "pending").length, delivered: delivered.length, cancelled: views.length - live.length },
      money: { gross, commission, net: gross - commission, rate: v.commissionRate, pipeline: live.filter((o) => o.orderStatus !== "delivered").reduce((s, o) => s + o.itemsTotal, 0) },
      months: months.map(({ key, ...m }) => m),
      top: Object.values(topMap).sort((a, b) => b.sales - a.sales).slice(0, 5),
      lowStock,
      recent: views.slice(0, 6),
    });
  } catch (e) { return bad(res, e.message, 500); }
};

// ───────────── Admin ─────────────

// GET /api/vendor/admin/all
export const adminVendors = async (req, res) => {
  try {
    const list = await Vendor.find().populate("userId", "name email").sort({ createdAt: -1 }).lean();
    const counts = await Product.aggregate([{ $match: { vendorId: { $ne: null } } }, { $group: { _id: { v: "$vendorId", a: "$approval" }, n: { $sum: 1 } } }]);
    list.forEach((v) => {
      const mineC = counts.filter((c) => String(c._id.v) === String(v._id));
      v.productCount = mineC.reduce((s, c) => s + c.n, 0);
      v.pendingProducts = mineC.find((c) => c._id.a === "pending")?.n || 0;
    });
    return ok(res, list);
  } catch (e) { return bad(res, e.message, 500); }
};

// GET /api/vendor/admin/:id — dukaan + owner + products + orders ka hisaab
export const adminVendorDetails = async (req, res) => {
  try {
    const v = await Vendor.findById(req.params.id).populate("userId", "name email mobile avatar last_login_date createdAt status").lean();
    if (!v) return bad(res, "Seller not found", 404);
    const [products, orders] = await Promise.all([
      Product.find({ vendorId: v._id }).setOptions(ALL).select("name images price countInStock approval approvalNote status updatedAt").sort({ updatedAt: -1 }).lean(),
      Order.find({ "products.vendorId": v._id }).sort({ createdAt: -1 }).lean(),
    ]);
    const views = orders.map((o) => vendorView(o, v._id));
    const live = views.filter((o) => o.orderStatus !== "cancelled");
    const gross = live.filter((o) => o.orderStatus === "delivered").reduce((s, o) => s + o.itemsTotal, 0);
    const commission = Math.round(gross * (v.commissionRate || 0)) / 100;
    return ok(res, {
      vendor: v,
      products,
      orders: views.slice(0, 20),
      stats: { orders: live.length, toShip: live.filter((o) => ["pending", "accepted", "packed"].includes(o.shipment.status)).length, gross, commission, net: gross - commission, pipeline: live.filter((o) => o.orderStatus !== "delivered").reduce((s, o) => s + o.itemsTotal, 0) },
    });
  } catch (e) { return bad(res, e.message, 500); }
};

// POST /api/vendor/admin/create — admin khud owner banaye (naya user ya maujooda user)
// { name, email, password?, storeName, phone, city, pincode, state?, commissionRate?, autoApproveProducts? }
export const adminCreateVendor = async (req, res) => {
  try {
    const b = req.body || {};
    const email = str(b.email, 120).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad(res, "Enter a valid email");
    const data = profileData({ storeName: b.storeName, phone: b.phone, email, description: b.description, pickupAddress: { city: b.city, state: b.state, pincode: b.pincode, line1: b.line1 } });
    if (!data.storeName) return bad(res, "Store name is required");
    if (!data.phone) return bad(res, "Phone is required");
    let user = await User.findOne({ email });
    const existing = !!user;
    if (user) {
      if (user.role === "admin") return bad(res, "This email belongs to an admin");
      if (await Vendor.exists({ userId: user._id })) return bad(res, "This user already has a store");
    } else {
      if (!str(b.name)) return bad(res, "Owner name is required");
      if (String(b.password || "").length < 6) return bad(res, "Password must be at least 6 characters");
      const password = await bcrypt.hash(String(b.password), await bcrypt.genSalt(10));
      user = await User.create({ name: str(b.name, 80), email, password, hasPassword: true, verify_email: true, mobile: Number(String(b.phone).replace(/\D/g, "").slice(-10)) || null });
    }
    const vendor = await Vendor.create({
      ...data,
      userId: user._id,
      slug: await uniqueSlug(data.storeName),
      status: "approved",
      approvedAt: new Date(),
      commissionRate: b.commissionRate === undefined || b.commissionRate === "" ? 10 : Math.max(0, Math.min(100, Number(b.commissionRate) || 0)),
      autoApproveProducts: !!b.autoApproveProducts,
    });
    resetBlockedVendors();
    return ok(res, vendor, { message: existing ? "Store added to the existing account" : "Owner account created" });
  } catch (e) { return bad(res, e.message, 500); }
};

// GET /api/vendor/admin/approvals — owners ke review wale products
export const adminPendingProducts = async (req, res) => {
  try {
    const list = await Product.find({ vendorId: { $ne: null }, approval: "pending" }).setOptions(ALL)
      .populate("vendorId", "storeName slug").populate("catId", "name").sort({ updatedAt: 1 }).lean();
    return ok(res, list);
  } catch (e) { return bad(res, e.message, 500); }
};

// PUT /api/vendor/admin/:id { status, statusNote, commissionRate, autoApproveProducts }
export const adminUpdateVendor = async (req, res) => {
  try {
    const v = await Vendor.findById(req.params.id);
    if (!v) return bad(res, "Seller not found", 404);
    const b = req.body;
    if (["pending", "approved", "rejected", "suspended"].includes(b.status)) {
      if (b.status === "approved" && v.status !== "approved") v.approvedAt = new Date();
      v.status = b.status;
    }
    if (b.statusNote !== undefined) v.statusNote = str(b.statusNote, 500);
    if (b.commissionRate !== undefined) v.commissionRate = Math.max(0, Math.min(100, Number(b.commissionRate) || 0));
    if (b.autoApproveProducts !== undefined) v.autoApproveProducts = !!b.autoApproveProducts;
    if (b.promoDirect && typeof b.promoDirect === "object") {
      if (b.promoDirect.featured !== undefined) v.set("promoDirect.featured", !!b.promoDirect.featured);
      if (b.promoDirect.deal !== undefined) v.set("promoDirect.deal", !!b.promoDirect.deal);
    }
    await v.save();
    resetBlockedVendors();
    return ok(res, v, { message: "Seller updated" });
  } catch (e) { return bad(res, e.message, 500); }
};

// PUT /api/vendor/admin/product/:id { approval: "approved"|"rejected", note }
export const adminReviewProduct = async (req, res) => {
  try {
    const { approval, note } = req.body;
    if (!["approved", "rejected", "pending"].includes(approval)) return bad(res, "Invalid approval");
    const p = await Product.findOneAndUpdate({ _id: req.params.id }, { approval, approvalNote: str(note, 500) }, { new: true }).setOptions(ALL);
    return p ? ok(res, p, { message: approval === "approved" ? "Product approved" : "Product updated" }) : bad(res, "Product not found", 404);
  } catch (e) { return bad(res, e.message, 500); }
};

// ───────────── Promotions (Featured / Today's Deal) ─────────────

const PROMO_POP = [{ path: "productId", select: "name images price oldprice discount countInStock approval productFlags", options: { includeHidden: true } }];
const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "");

// GET /api/vendor/promotions → meri requests + permissions
export const myPromotions = async (req, res) => {
  try {
    const list = await PromoRequest.find({ vendorId: req.vendor._id }).populate(PROMO_POP).sort({ createdAt: -1 }).limit(300).lean();
    return ok(res, list, { direct: req.vendor.promoDirect || { featured: false, deal: false }, today: istToday() });
  } catch (e) { return bad(res, e.message, 500); }
};

// POST /api/vendor/promotions { productId, type, date?, note? }
// Permission ho → seedha live; warna admin ke paas request
export const requestPromotion = async (req, res) => {
  try {
    const { productId, type } = req.body;
    const date = type === "deal" ? String(req.body.date || "") : "";
    if (!["featured", "deal"].includes(type)) return bad(res, "Choose Featured or Today's Deal");
    const product = await Product.findOne({ _id: productId, vendorId: req.vendor._id }).setOptions(ALL);
    if (!product) return bad(res, "Product not found", 404);
    if (product.approval !== "approved" || ["draft", "archived"].includes(product.status)) return bad(res, "Only live products can be promoted");
    if (product.countInStock <= 0) return bad(res, "This product is out of stock");
    if (type === "deal") {
      const today = istToday();
      const max = new Date(Date.now() + 5.5 * 3600e3 + 60 * 864e5).toISOString().slice(0, 10);
      if (!isDate(date) || date < today || date > max) return bad(res, "Pick a date between today and the next 60 days");
    }
    if (type === "featured" && product.productFlags?.includes("featured")) return bad(res, "This product is already featured");
    const dup = await PromoRequest.exists({ productId, type, date, status: { $in: ["pending", "approved"] } });
    if (dup) return bad(res, type === "deal" ? "Already requested for this day" : "Already requested");
    const direct = !!req.vendor.promoDirect?.[type];
    const r = await PromoRequest.create({ vendorId: req.vendor._id, productId, type, date, note: str(req.body.note, 300), status: direct ? "approved" : "pending", direct, decidedAt: direct ? new Date() : null });
    if (direct) await applyPromo(r);
    return ok(res, r, { message: direct ? (type === "deal" ? `Added to Today's Deals for ${date}` : "Product is now featured") : "Request sent to the admin" });
  } catch (e) { return bad(res, e.message, 500); }
};

// DELETE /api/vendor/promotions/:id — pending cancel / live se hatao
export const cancelPromotion = async (req, res) => {
  try {
    const r = await PromoRequest.findOne({ _id: req.params.id, vendorId: req.vendor._id });
    if (!r) return bad(res, "Request not found", 404);
    if (!["pending", "approved"].includes(r.status)) return bad(res, "Nothing to cancel");
    if (r.status === "approved") await removePromo(r);
    r.status = "removed";
    await r.save();
    return ok(res, r, { message: "Removed" });
  } catch (e) { return bad(res, e.message, 500); }
};

// GET /api/vendor/admin/promotions?status=pending
export const adminPromotions = async (req, res) => {
  try {
    const q = ["pending", "approved", "rejected", "removed"].includes(req.query.status) ? { status: req.query.status } : {};
    const list = await PromoRequest.find(q).populate(PROMO_POP).populate("vendorId", "storeName slug logo promoDirect").sort({ status: 1, createdAt: -1 }).limit(500).lean();
    return ok(res, list, { today: istToday() });
  } catch (e) { return bad(res, e.message, 500); }
};

// PUT /api/vendor/admin/promotions/:id { status: approved|rejected|removed, note }
export const adminDecidePromotion = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["approved", "rejected", "removed"].includes(status)) return bad(res, "Invalid status");
    const r = await PromoRequest.findById(req.params.id);
    if (!r) return bad(res, "Request not found", 404);
    if (status === "approved" && r.status !== "approved") await applyPromo(r);
    if (status !== "approved" && r.status === "approved") await removePromo(r);
    r.status = status;
    r.adminNote = str(req.body.note, 300);
    r.decidedAt = new Date();
    await r.save();
    return ok(res, r, { message: status === "approved" ? "Promotion is live" : status === "rejected" ? "Request rejected" : "Promotion removed" });
  } catch (e) { return bad(res, e.message, 500); }
};

// ───────────── Public ─────────────

// GET /api/vendor/store/:slug → dukaan ki public info
export const publicStore = async (req, res) => {
  try {
    const v = await Vendor.findOne({ slug: req.params.slug, status: "approved" }).select("storeName slug logo banner description dispatchDays returnPolicy vacation createdAt pickupAddress.city pickupAddress.state business.gstin tagline warrantyPolicy supportHours showContact social email phone").lean();
    if (!v) return bad(res, "Store not found", 404);
    const live = await Product.find({ vendorId: v._id, approval: "approved", status: { $nin: ["draft", "archived"] } }).select("_id catName").setOptions(ALL).lean();
    const ids = live.map((p) => p._id);
    const [rev] = ids.length ? await Review.aggregate([
      { $match: { productId: { $in: ids }, status: "approved" } },
      { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]) : [];
    // Delivered: owner ki shipment delivered, ya order hi delivered (jisme iska item ho)
    const deliveredOrders = await Order.countDocuments({ $or: [
      { vendorShipments: { $elemMatch: { vendorId: v._id, status: "delivered" } } },
      { orderStatus: "delivered", "products.vendorId": v._id },
    ] });
    // Categories: sabse zyada products wali pehle
    const catCount = {};
    for (const p of live) if (p.catName) catCount[p.catName] = (catCount[p.catName] || 0) + 1;
    const out = {
      ...v,
      productCount: live.length,
      rating: rev?.count ? Math.round(rev.avg * 10) / 10 : 0,
      reviewCount: rev?.count || 0,
      deliveredOrders,
      verified: !!v.business?.gstin, // GST wala approved seller (GST number public nahi bhejte)
      categories: Object.entries(catCount).sort((a, b) => b[1] - a[1]).map(([name]) => name),
    };
    delete out.business;
    // Contact sirf tab jab owner ne "show on store page" chuna ho
    if (!v.showContact) { delete out.email; delete out.phone; }
    return ok(res, out);
  } catch (e) { return bad(res, e.message, 500); }
};
