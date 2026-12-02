// Owner panel ke chhote helpers
export const inr = (v) => "₹" + Number(v || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });
export const date = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");
export const STORE_URL = import.meta.env.VITE_STORE_URL || "http://localhost:5173";

export const SHIP = {
  pending: ["New", "pdBadge--blue"],
  accepted: ["Accepted", "pdBadge--amber"],
  packed: ["Packed", "pdBadge--amber"],
  shipped: ["Shipped", "pdBadge--green"],
  delivered: ["Delivered", "pdBadge--green"],
  cancelled: ["Cancelled", "pdBadge--red"],
};
export const APPROVAL = {
  approved: ["Live", "pdBadge--green"],
  pending: ["In review", "pdBadge--amber"],
  rejected: ["Rejected", "pdBadge--red"],
};
