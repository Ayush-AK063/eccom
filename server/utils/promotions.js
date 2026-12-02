import Product from "../models/Product.js";
import { getSettings } from "../models/Setting.js";

// India ki aaj ki date (YYYY-MM-DD)
export const istToday = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);

// Request live karo: featured → product flag; deal → us din ke deals schedule mein
export const applyPromo = async (r) => {
  if (r.type === "featured") {
    await Product.updateOne({ _id: r.productId }, { $addToSet: { productFlags: "featured" } }).setOptions({ includeHidden: true });
    return;
  }
  const s = await getSettings();
  const sched = s.home?.deals?.schedule || [];
  const pid = String(r.productId);
  const day = sched.find((d) => d.date === r.date);
  if (day) { if (!day.productIds.includes(pid)) day.productIds.push(pid); }
  else sched.push({ date: r.date, productIds: [pid] });
  sched.sort((a, b) => a.date.localeCompare(b.date));
  s.set("home.deals.schedule", sched);
  await s.save();
};

// Live se hatao
export const removePromo = async (r) => {
  if (r.type === "featured") {
    await Product.updateOne({ _id: r.productId }, { $pull: { productFlags: "featured" } }).setOptions({ includeHidden: true });
    return;
  }
  const s = await getSettings();
  const pid = String(r.productId);
  const sched = (s.home?.deals?.schedule || []).map((d) => ({ date: d.date, productIds: d.date === r.date ? d.productIds.filter((x) => x !== pid) : d.productIds })).filter((d) => d.productIds.length);
  s.set("home.deals.schedule", sched);
  await s.save();
};
