import React, { useContext, useEffect, useMemo, useState } from "react";
import CircularProgress from "@mui/material/CircularProgress";
import { FiSearch, FiX, FiShoppingBag, FiClock, FiCheckCircle, FiBox, FiPlus, FiMail, FiPhone, FiMapPin, FiCopy, FiExternalLink, FiCheck, FiSlash, FiStar, FiZap } from "react-icons/fi";
import { MyContext } from "../../App";
import { getData, postData, putData } from "../../utils/api";
import "../Users/style.css";
import "../Products/style.css";

const STORE_URL = import.meta.env.VITE_STORE_URL || "http://localhost:5173";
const inr = (v) => "₹" + Number(v || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—");
const STATUS = {
  approved: ["Approved", "usBadge--green"],
  pending: ["Pending review", "usBadge--amber"],
  rejected: ["Rejected", "usBadge--red"],
  suspended: ["Suspended", "usBadge--red"],
};
const TABS = [["all", "All"], ["pending", "Applications"], ["approved", "Approved"], ["suspended", "Suspended"], ["rejected", "Rejected"], ["approvals", "Product approvals"], ["promos", "Promotion requests"]];
const SHIP = { pending: "New", accepted: "Accepted", packed: "Packed", shipped: "Shipped", delivered: "Delivered" };

const StoreLogo = ({ v, size = 36 }) => v.logo
  ? <img src={v.logo} alt="" className="rounded-md object-cover shrink-0 border border-gray-100" style={{ width: size, height: size }} />
  : <span className="rounded-md shrink-0 bg-[#111827] text-white font-[800] flex items-center justify-center" style={{ width: size, height: size, fontSize: size * 0.4 }}>{(v.storeName || "S")[0].toUpperCase()}</span>;

const Stat = ({ icon, tint, label, value, sub, loading }) => (
  <div className="bg-white border border-gray-200 rounded-md p-4">
    <div className="flex items-center justify-between">
      <span className="text-[13px] font-[500] text-gray-500">{label}</span>
      <span className="w-8 h-8 rounded-md flex items-center justify-center" style={{ background: tint + "1a", color: tint }}>{icon}</span>
    </div>
    <div className="mt-2 text-[24px] font-[700] text-gray-900 leading-none">{loading ? <span className="inline-block w-12 h-6 rounded bg-gray-100 animate-pulse" /> : value}</div>
    {sub && !loading && <div className="mt-2 text-[12px] text-gray-400">{sub}</div>}
  </div>
);

const Owners = () => {
  const context = useContext(MyContext);
  const [list, setList] = useState(null);
  const [approvals, setApprovals] = useState(null);
  const [promos, setPromos] = useState(null);
  const [promoToday, setPromoToday] = useState("");
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const [viewing, setViewing] = useState(null);
  const [adding, setAdding] = useState(false);

  const load = () => {
    getData("/api/vendor/admin/all").then((r) => {
      const data = r?.data || [];
      setList(data);
      const want = new URLSearchParams(window.location.search).get("owner");
      const v = want && data.find((x) => x._id === want);
      if (v) setViewing(v);
    });
    getData("/api/vendor/admin/approvals").then((r) => setApprovals(r?.data || []));
    getData("/api/vendor/admin/promotions").then((r) => { setPromos(r?.data || []); setPromoToday(r?.today || ""); });
  };
  useEffect(load, []);

  const stats = useMemo(() => {
    const l = list || [];
    return { total: l.length, approved: l.filter((v) => v.status === "approved").length, pending: l.filter((v) => v.status === "pending").length, products: l.reduce((s, v) => s + (v.productCount || 0), 0) };
  }, [list]);

  const term = q.trim().toLowerCase();
  const shown = (list || []).filter((v) => tab === "all" || v.status === tab)
    .filter((v) => !term || [v.storeName, v.userId?.name, v.userId?.email, v.phone, v.pickupAddress?.city].some((x) => String(x || "").toLowerCase().includes(term)));
  const counts = Object.fromEntries(TABS.map(([k]) => [k, k === "approvals" ? approvals?.length || 0 : k === "promos" ? (promos || []).filter((x) => x.status === "pending").length : k === "all" ? list?.length || 0 : (list || []).filter((v) => v.status === k).length]));

  const decidePromo = async (r, status) => {
    let note = "";
    if (status === "rejected") { note = window.prompt("Reason (the owner will see this):") ?? null; if (note === null) return; }
    if (status === "removed" && !window.confirm("Take this product out of the promotion?")) return;
    const res = await putData(`/api/vendor/admin/promotions/${r._id}`, { status, note });
    if (res?.error) return context.openAlertBox("error", res.message);
    context.openAlertBox("success", res.message);
    setPromos((l) => l.map((x) => (x._id === r._id ? { ...x, status, adminNote: note } : x)));
  };

  const reviewProduct = async (p, approval) => {
    let note = "";
    if (approval === "rejected") { note = window.prompt(`Why is "${p.name}" rejected? The owner will see this.`) ?? null; if (note === null) return; }
    const res = await putData(`/api/vendor/admin/product/${p._id}`, { approval, note });
    if (res?.error) return context.openAlertBox("error", res.message);
    context.openAlertBox("success", approval === "approved" ? "Product is live" : "Product rejected");
    setApprovals((l) => l.filter((x) => x._id !== p._id));
    setList((l) => l?.map((v) => (v._id === p.vendorId?._id ? { ...v, pendingProducts: Math.max(0, (v.pendingProducts || 1) - 1) } : v)));
  };

  return (
    <div className="flex flex-col gap-5 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-[700] text-gray-900 tracking-tight">Owners</h1>
          <div className="text-[14px] text-gray-500">Sellers who list and ship their own products on your store.</div>
        </div>
        <button className="pdBtn pdBtn--dark" onClick={() => setAdding(true)}><FiPlus /> Add owner</button>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <Stat icon={<FiShoppingBag />} tint="#3b82f6" label="Total owners" value={stats.total} loading={!list} />
        <Stat icon={<FiCheckCircle />} tint="#10b981" label="Approved" value={stats.approved} sub="Selling right now" loading={!list} />
        <Stat icon={<FiClock />} tint="#f59e0b" label="Applications" value={stats.pending} sub="Waiting for your review" loading={!list} />
        <Stat icon={<FiBox />} tint="#ff5252" label="Owner products" value={stats.products} sub={approvals ? `${approvals.length} waiting for approval` : ""} loading={!list} />
      </div>

      <div className="bg-white border border-gray-200 rounded-md">
        <div className="flex flex-wrap items-center gap-3 px-4 pt-4">
          <div className="flex items-center gap-1 overflow-x-auto">
            {TABS.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`usTab ${tab === k ? "is-active" : ""}`}>{l} <b>{counts[k]}</b></button>)}
          </div>
          {!["approvals", "promos"].includes(tab) && (
            <div className="usSearch ml-auto w-full md:w-[280px]">
              <FiSearch className="text-gray-400 shrink-0" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search store, owner, email or city" />
              {q && <button onClick={() => setQ("")} aria-label="Clear"><FiX /></button>}
            </div>
          )}
        </div>

        <div className="mt-3 overflow-x-auto">
          {tab === "promos" ? (
            <table className="usTable">
              <thead><tr><th>Product</th><th>Owner</th><th>Where</th><th>Day</th><th>Status</th><th /></tr></thead>
              <tbody>
                {promos === null ? <tr><td colSpan="6"><div className="h-9 rounded bg-gray-100 animate-pulse" /></td></tr>
                  : promos.length === 0 ? <tr><td colSpan="6"><div className="py-12 text-center text-[13px] text-gray-500">No promotion requests yet. Owners send these from Seller Hub → Promotions.</div></td></tr>
                    : promos.map((r) => {
                      const ended = r.type === "deal" && r.date < promoToday;
                      const st = r.status === "approved" ? (ended ? ["Ended", ""] : ["Live", "usBadge--green"]) : r.status === "pending" ? (ended ? ["Expired", ""] : ["Pending", "usBadge--amber"]) : r.status === "rejected" ? ["Rejected", "usBadge--red"] : ["Removed", ""];
                      return (
                        <tr key={r._id} className="!cursor-default">
                          <td><div className="flex items-center gap-3 min-w-[220px]">{r.productId?.images?.[0] ? <img src={r.productId.images[0]} alt="" className="pdThumb" /> : <span className="pdThumb" />}
                            <div className="min-w-0"><div className="font-[600] text-gray-900 truncate max-w-[260px]">{r.productId?.name || "Deleted product"}</div>
                              <div className="text-[12px] text-gray-500">{inr(r.productId?.price)}{r.productId?.discount ? ` · ${r.productId.discount}% off` : ""} · {r.productId?.countInStock ?? 0} in stock</div>
                              {r.note && <div className="text-[12px] text-gray-600 italic truncate max-w-[260px]">“{r.note}”</div>}</div></div></td>
                          <td className="whitespace-nowrap">{r.vendorId?.storeName}</td>
                          <td className="whitespace-nowrap">{r.type === "deal" ? <span className="flex items-center gap-1.5"><FiZap className="text-gray-400" />Today's Deal</span> : <span className="flex items-center gap-1.5"><FiStar className="text-gray-400" />Featured</span>}</td>
                          <td className="whitespace-nowrap">{r.type === "deal" ? (r.date === promoToday ? "Today" : fmtDate(r.date)) : "Until removed"}</td>
                          <td><span className={`usBadge ${st[1]}`}><i />{st[0]}</span>{r.direct && <span className="usBadge ml-1" title="Added by the owner with your permission">Instant</span>}</td>
                          <td><div className="flex justify-end gap-1.5">
                            {r.status === "pending" && !ended && <>
                              <button className="pdBtn pdBtn--dark !h-8" onClick={() => decidePromo(r, "approved")}><FiCheck /> Approve</button>
                              <button className="pdBtn pdBtn--light !h-8" onClick={() => decidePromo(r, "rejected")}>Reject</button></>}
                            {r.status === "approved" && !ended && <button className="pdBtn pdBtn--light !h-8" onClick={() => decidePromo(r, "removed")}>Remove</button>}
                          </div></td>
                        </tr>
                      );
                    })}
              </tbody>
            </table>
          ) : tab === "approvals" ? (
            <table className="usTable">
              <thead><tr><th>Product</th><th>Owner</th><th>Category</th><th className="text-right">Price</th><th className="text-right">Stock</th><th>Sent</th><th /></tr></thead>
              <tbody>
                {approvals === null ? <tr><td colSpan="7"><div className="h-9 rounded bg-gray-100 animate-pulse" /></td></tr>
                  : approvals.length === 0 ? <tr><td colSpan="7"><div className="py-12 text-center text-[13px] text-gray-500">No products waiting for approval.</div></td></tr>
                    : approvals.map((p) => (
                      <tr key={p._id} className="!cursor-default">
                        <td><div className="flex items-center gap-3 min-w-[220px]">{p.images?.[0] ? <img src={p.images[0]} alt="" className="pdThumb" /> : <span className="pdThumb" />}
                          <button className="font-[600] text-gray-900 truncate max-w-[280px] text-left hover:text-[#ff5252]" onClick={() => context.setIsOpenFullScreenPanel({ open: true, model: "View Product", data: p })}>{p.name}</button></div></td>
                        <td className="whitespace-nowrap">{p.vendorId?.storeName}</td>
                        <td>{p.catId?.name || "—"}</td>
                        <td className="text-right font-[600]">{inr(p.price)}</td>
                        <td className="text-right">{p.countInStock}</td>
                        <td className="whitespace-nowrap text-gray-500">{fmtDate(p.updatedAt)}</td>
                        <td><div className="flex justify-end gap-1.5">
                          <button className="pdBtn pdBtn--dark !h-8" onClick={() => reviewProduct(p, "approved")}><FiCheck /> Approve</button>
                          <button className="pdBtn pdBtn--light !h-8" onClick={() => reviewProduct(p, "rejected")}>Reject</button>
                        </div></td>
                      </tr>
                    ))}
              </tbody>
            </table>
          ) : (
            <table className="usTable">
              <thead><tr><th>Store</th><th>Owner</th><th>Status</th><th>City</th><th className="text-right">Products</th><th className="text-right">Commission</th><th>Joined</th></tr></thead>
              <tbody>
                {list === null ? [...Array(4)].map((_, i) => <tr key={i}><td colSpan="7"><div className="h-9 rounded bg-gray-100 animate-pulse" /></td></tr>)
                  : shown.length === 0 ? <tr><td colSpan="7"><div className="py-12 flex flex-col items-center gap-2"><FiShoppingBag className="text-[26px] text-gray-300" /><div className="text-[13px] text-gray-500">{term ? `No owners match "${q}"` : "No owners in this list"}</div></div></td></tr>
                    : shown.map((v) => {
                      const s = STATUS[v.status] || STATUS.pending;
                      return (
                        <tr key={v._id} onClick={() => setViewing(v)}>
                          <td><div className="flex items-center gap-3 min-w-[200px]"><StoreLogo v={v} />
                            <div className="min-w-0"><div className="font-[600] text-gray-900 truncate">{v.storeName}</div><div className="text-[12px] text-gray-500 truncate">/{v.slug}{v.vacation ? " · On vacation" : ""}</div></div></div></td>
                          <td><div className="min-w-[160px]"><div className="text-gray-900 truncate">{v.userId?.name || "—"}</div><div className="text-[12px] text-gray-500 truncate">{v.userId?.email}</div></div></td>
                          <td><span className={`usBadge ${s[1]}`}><i />{s[0]}</span></td>
                          <td className="whitespace-nowrap">{v.pickupAddress?.city || "—"}</td>
                          <td className="text-right font-[600] text-gray-900">{v.productCount || 0}{v.pendingProducts ? <span className="usBadge usBadge--amber ml-1.5">{v.pendingProducts} new</span> : null}</td>
                          <td className="text-right">{v.commissionRate}%</td>
                          <td className="whitespace-nowrap">{fmtDate(v.createdAt)}</td>
                        </tr>
                      );
                    })}
              </tbody>
            </table>
          )}
        </div>
        <div className="px-4 py-3 border-t border-gray-100 text-[12px] text-gray-500">
          {tab === "promos" ? `${(promos || []).length} request(s)` : tab === "approvals" ? `${approvals?.length || 0} product(s) waiting` : `${shown.length} owner(s)`}
        </div>
      </div>

      {viewing && <OwnerDrawer key={viewing._id} owner={viewing} onClose={() => setViewing(null)}
        onUpdated={(v) => { setList((l) => l.map((x) => (x._id === v._id ? { ...x, ...v, userId: x.userId } : x))); setViewing((o) => ({ ...o, ...v, userId: o.userId })); }} />}
      {adding && <AddOwner onClose={() => setAdding(false)} onCreated={() => { setAdding(false); load(); }} />}
    </div>
  );
};

// ───────── Drawer: ek owner ki poori jaankari + controls ─────────
const OwnerDrawer = ({ owner, onClose, onUpdated }) => {
  const context = useContext(MyContext);
  const [d, setD] = useState(null);
  const [busy, setBusy] = useState(false);
  const [rate, setRate] = useState(owner.commissionRate ?? 10);
  const [note, setNote] = useState(owner.statusNote || "");

  useEffect(() => { getData(`/api/vendor/admin/${owner._id}`).then((r) => setD(r?.data || {})); }, [owner._id]);
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  const update = async (body, confirmText, msg) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    const res = await putData(`/api/vendor/admin/${owner._id}`, body);
    setBusy(false);
    if (res?.error) return context.openAlertBox("error", res.message || "Could not update");
    onUpdated(res.data);
    context.openAlertBox("success", msg || "Saved");
  };
  const copy = (t) => { navigator.clipboard?.writeText(t); context.openAlertBox("success", "Copied"); };

  const v = { ...owner, ...(d?.vendor || {}) };
  const u = v.userId || {};
  const s = STATUS[owner.status] || STATUS.pending;
  const a = v.pickupAddress || {};
  const rows = [
    [<FiMail />, "Email", v.email || u.email, true],
    [<FiPhone />, "Phone", v.phone, true],
    [<FiMapPin />, "Pickup", [a.line1, a.line2, a.city, a.state, a.pincode].filter(Boolean).join(", ")],
  ];
  const kyc = [["Legal name", v.business?.legalName], ["GSTIN", v.business?.gstin], ["PAN", v.business?.pan], ["Account holder", v.bank?.holder], ["Account no.", v.bank?.account], ["IFSC", v.bank?.ifsc], ["UPI", v.bank?.upi]];

  return (
    <div className="usDrawer" onClick={onClose}>
      <aside className="usDrawer__panel !w-[460px]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 h-14 border-b border-gray-100">
          <span className="text-[14px] font-[700] text-gray-900">Owner details</span>
          <button onClick={onClose} className="w-8 h-8 rounded-md flex items-center justify-center text-gray-500 hover:bg-gray-100" aria-label="Close"><FiX /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5">
          <div className="flex items-center gap-4">
            <StoreLogo v={v} size={60} />
            <div className="min-w-0">
              <div className="text-[17px] font-[700] text-gray-900 truncate">{v.storeName}</div>
              <div className="text-[12px] text-gray-500 truncate">by {u.name || "—"} · since {fmtDate(v.createdAt)}</div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <span className={`usBadge ${s[1]}`}><i />{s[0]}</span>
                {v.vacation && <span className="usBadge usBadge--amber">On vacation</span>}
                {v.autoApproveProducts && <span className="usBadge">Trusted</span>}
              </div>
            </div>
          </div>

          {owner.status === "pending" && (
            <div className="border border-[#fde68a] bg-[#fffbeb] rounded-md p-4 flex flex-col gap-3">
              <div className="text-[13px] font-[700] text-gray-900">New application</div>
              <div className="text-[12px] text-gray-600">Check the details and bank/KYC below before approving.</div>
              <textarea className="pdInput !min-h-[60px] !text-[13px]" placeholder="Note to the owner (shown if you reject)" value={note} onChange={(e) => setNote(e.target.value)} />
              <div className="flex gap-2">
                <button className="pdBtn pdBtn--dark flex-1" disabled={busy} onClick={() => update({ status: "approved", statusNote: "" }, null, "Store approved")}><FiCheck /> Approve</button>
                <button className="pdBtn pdBtn--light flex-1" disabled={busy} onClick={() => (note.trim() ? update({ status: "rejected", statusNote: note }, null, "Application rejected") : context.openAlertBox("error", "Write a note so the owner knows what to fix"))}>Reject</button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            {[["Orders", d ? d.stats?.orders ?? 0 : "…"], ["Sales", d ? inr(d.stats?.gross) : "…"], ["Commission", d ? inr(d.stats?.commission) : "…"]].map(([l, x]) => (
              <div key={l} className="p-3 rounded-md bg-gray-50 border border-gray-100"><div className="text-[11px] text-gray-500">{l}</div><div className="mt-1 text-[15px] font-[700] text-gray-900">{x}</div></div>
            ))}
          </div>
          {d?.stats && <div className="-mt-3 text-[12px] text-gray-500">Owner earns {inr(d.stats.net)} from delivered orders · {inr(d.stats.pipeline)} still in transit · {d.stats.toShip} to ship</div>}

          <div className="border border-gray-100 rounded-md">
            {rows.map(([icon, label, value, canCopy]) => (
              <div key={label} className="flex items-center gap-3 px-4 py-3 border-t border-gray-100 first:border-0">
                <span className="text-gray-400">{icon}</span>
                <span className="text-[12px] text-gray-500 w-[60px]">{label}</span>
                <span className="text-[13px] text-gray-900 flex-1 min-w-0 break-words">{value || <span className="text-gray-300">—</span>}</span>
                {canCopy && value && <button onClick={() => copy(value)} className="text-gray-400 hover:text-gray-900" aria-label={`Copy ${label}`}><FiCopy /></button>}
              </div>
            ))}
          </div>

          {owner.status !== "pending" && (
            <div className="border border-gray-100 rounded-md p-4 flex flex-col gap-3">
              <div className="text-[13px] font-[700] text-gray-900">Store access</div>
              <button disabled={busy || owner.status === "rejected"} className="flex items-center gap-3 text-left disabled:opacity-60"
                onClick={() => (owner.status === "approved"
                  ? update({ status: "suspended" }, `Suspend ${v.storeName}? Their products disappear from the store and they can't manage orders until you activate them.`, "Store suspended")
                  : update({ status: "approved", statusNote: "" }, null, "Store activated"))}>
                <span className={`usSwitch ${owner.status === "approved" ? "is-on" : ""}`} />
                <span><span className="block text-[13px] font-[600] text-gray-900">{owner.status === "approved" ? "Selling" : owner.status === "rejected" ? "Rejected" : "Suspended"}</span>
                  <span className="block text-[12px] text-gray-500">{owner.status === "approved" ? "Products are visible on the store" : "Products are hidden from the store"}</span></span>
              </button>
              <button disabled={busy} className="flex items-center gap-3 text-left disabled:opacity-60"
                onClick={() => update({ autoApproveProducts: !owner.autoApproveProducts }, null, owner.autoApproveProducts ? "New products need approval again" : "New products go live without review")}>
                <span className={`usSwitch ${owner.autoApproveProducts ? "is-on" : ""}`} />
                <span><span className="block text-[13px] font-[600] text-gray-900">Trusted owner</span><span className="block text-[12px] text-gray-500">{owner.autoApproveProducts ? "New products go live straight away" : "New products wait for your approval"}</span></span>
              </button>
              {[["featured", "Add to Featured directly", "Featured Products on the home page"], ["deal", "Add to Today's Deals directly", "Picks any day — goes live that day"]].map(([k, l, sub]) => {
                const on = !!owner.promoDirect?.[k];
                return (
                  <button key={k} disabled={busy} className="flex items-center gap-3 text-left disabled:opacity-60"
                    onClick={() => update({ promoDirect: { [k]: !on } }, null, on ? "Owner must request again" : "Owner can now add directly")}>
                    <span className={`usSwitch ${on ? "is-on" : ""}`} />
                    <span><span className="block text-[13px] font-[600] text-gray-900">{l}</span><span className="block text-[12px] text-gray-500">{on ? `No request needed · ${sub}` : `Sends you a request · ${sub}`}</span></span>
                  </button>
                );
              })}
              {owner.status === "rejected" && <button className="pdBtn pdBtn--light" disabled={busy} onClick={() => update({ status: "approved", statusNote: "" }, null, "Store approved")}>Approve anyway</button>}
            </div>
          )}

          <div className="border border-gray-100 rounded-md p-4">
            <div className="text-[13px] font-[700] text-gray-900">Commission</div>
            <div className="text-[12px] text-gray-500 mb-3">Your cut of every sale this owner makes.</div>
            <div className="flex gap-2">
              <div className="relative flex-1"><input type="number" min="0" max="100" step="0.5" className="pdInput pdNum !pr-8" value={rate} onChange={(e) => setRate(e.target.value)} /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-[13px]">%</span></div>
              <button className="pdBtn pdBtn--dark" disabled={busy || Number(rate) === Number(owner.commissionRate)} onClick={() => update({ commissionRate: rate }, null, "Commission updated")}>Save</button>
            </div>
          </div>

          <div>
            <div className="text-[13px] font-[700] text-gray-900 mb-2">Business & payout</div>
            <div className="border border-gray-100 rounded-md grid grid-cols-2">
              {kyc.map(([l, x]) => <div key={l} className="px-3 py-2 border-b border-gray-100 odd:border-r"><div className="text-[11px] text-gray-500">{l}</div><div className="text-[13px] text-gray-900 truncate">{x || <span className="text-gray-300">—</span>}</div></div>)}
            </div>
          </div>

          {d === null ? <div className="h-24 rounded-md bg-gray-50 animate-pulse" /> : (
            <>
              <div>
                <div className="text-[13px] font-[700] text-gray-900 mb-2">Products ({d.products?.length || 0})</div>
                {d.products?.length ? (
                  <div className="border border-gray-100 rounded-md divide-y divide-gray-100 max-h-[300px] overflow-y-auto">
                    {d.products.map((p) => (
                      <div key={p._id} className="flex items-center gap-3 px-3 py-2">
                        {p.images?.[0] ? <img src={p.images[0]} alt="" className="w-9 h-9 rounded object-cover bg-gray-100" /> : <span className="w-9 h-9 rounded bg-gray-100" />}
                        <span className="flex-1 min-w-0"><span className="block text-[12px] font-[600] text-gray-900 truncate">{p.name}</span><span className="block text-[11px] text-gray-500">{inr(p.price)} · {p.countInStock} in stock</span></span>
                        <span className={`usBadge ${p.approval === "approved" ? "usBadge--green" : p.approval === "pending" ? "usBadge--amber" : "usBadge--red"}`}>{p.approval === "approved" ? "Live" : p.approval === "pending" ? "In review" : "Rejected"}</span>
                      </div>
                    ))}
                  </div>
                ) : <div className="text-[12px] text-gray-400">No products yet.</div>}
              </div>
              <div>
                <div className="text-[13px] font-[700] text-gray-900 mb-2">Recent orders</div>
                {d.orders?.length ? (
                  <div className="border border-gray-100 rounded-md divide-y divide-gray-100">
                    {d.orders.slice(0, 8).map((o) => (
                      <div key={o._id} className="flex items-center gap-3 px-3 py-2 text-[12px]">
                        <b className="text-gray-900">#{String(o._id).slice(-8).toUpperCase()}</b>
                        <span className="text-gray-500 flex-1">{fmtDate(o.createdAt)}</span>
                        <span className="text-gray-600">{o.orderStatus === "cancelled" ? "Cancelled" : SHIP[o.shipment?.status] || "New"}</span>
                        <span className="font-[600] text-gray-900">{inr(o.itemsTotal)}</span>
                      </div>
                    ))}
                  </div>
                ) : <div className="text-[12px] text-gray-400">No orders yet.</div>}
              </div>
            </>
          )}
        </div>
        <div className="p-4 border-t border-gray-100 flex gap-2">
          <a href={`mailto:${v.email || u.email}`} className="flex-1 h-10 rounded-md bg-[#111827] text-white text-[13px] font-[600] flex items-center justify-center gap-2 hover:bg-[#ff5252]"><FiMail /> Send email</a>
          {owner.status === "approved" && <a href={`${STORE_URL}/store/${v.slug}`} target="_blank" rel="noreferrer" className="h-10 px-4 rounded-md border border-gray-200 text-[13px] font-[600] text-gray-700 flex items-center gap-2 hover:border-gray-900"><FiExternalLink /> Store page</a>}
          {owner.status === "approved" && <button disabled={busy} onClick={() => update({ status: "suspended" }, `Suspend ${v.storeName}?`, "Store suspended")} className="h-10 px-4 rounded-md border border-gray-200 text-[13px] font-[600] text-[#dc2626] flex items-center gap-2 hover:border-[#dc2626] hover:bg-[#fef2f2]"><FiSlash /> Suspend</button>}
        </div>
      </aside>
    </div>
  );
};

// ───────── Admin khud owner banaye ─────────
const AddOwner = ({ onClose, onCreated }) => {
  const context = useContext(MyContext);
  const [f, setF] = useState({ name: "", email: "", password: "", storeName: "", phone: "", city: "", state: "", pincode: "", commissionRate: 10, autoApproveProducts: false });
  const [busy, setBusy] = useState(false);
  const set = (k, x) => setF({ ...f, [k]: x });

  const genPass = () => {
    const c = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    const arr = new Uint32Array(12); crypto.getRandomValues(arr);
    set("password", [...arr].map((n) => c[n % c.length]).join(""));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!f.storeName.trim() || !f.email.trim() || !f.phone.trim()) return context.openAlertBox("error", "Store name, email and phone are required");
    setBusy(true);
    const res = await postData("/api/vendor/admin/create", f);
    setBusy(false);
    if (res?.error) return context.openAlertBox("error", res.message || "Could not create owner");
    context.openAlertBox("success", res.message || "Owner created");
    onCreated();
  };

  return (
    <div className="usDrawer" onClick={onClose}>
      <form className="usDrawer__panel" onClick={(e) => e.stopPropagation()} onSubmit={submit} noValidate>
        <div className="flex items-center justify-between px-5 h-14 border-b border-gray-100">
          <span className="text-[14px] font-[700] text-gray-900">Add owner</span>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-md flex items-center justify-center text-gray-500 hover:bg-gray-100" aria-label="Close"><FiX /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          <div className="text-[12px] text-gray-500 -mt-1">The store is approved straight away. If the email already has a customer account, the store is added to it and their password stays the same.</div>
          <div className="text-[13px] font-[700] text-gray-900">Login</div>
          <label><span className="pdLabel">Owner name</span><input className="pdInput" value={f.name} onChange={(e) => set("name", e.target.value)} /></label>
          <label><span className="pdLabel">Email <em>*</em></span><input className="pdInput" type="email" value={f.email} onChange={(e) => set("email", e.target.value)} /></label>
          <label><span className="pdLabel">Password</span>
            <span className="flex gap-2"><input className="pdInput" value={f.password} onChange={(e) => set("password", e.target.value)} autoComplete="new-password" /><button type="button" className="pdBtn pdBtn--light shrink-0" onClick={genPass}>Generate</button></span>
            <span className="pdHint block">Only for a new account. Share it with the owner — they can change it later.</span></label>
          <div className="text-[13px] font-[700] text-gray-900 mt-2">Store</div>
          <label><span className="pdLabel">Store name <em>*</em></span><input className="pdInput" value={f.storeName} onChange={(e) => set("storeName", e.target.value)} /></label>
          <label><span className="pdLabel">Phone <em>*</em></span><input className="pdInput" inputMode="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} /></label>
          <div className="grid grid-cols-3 gap-3">
            <label><span className="pdLabel">City</span><input className="pdInput" value={f.city} onChange={(e) => set("city", e.target.value)} /></label>
            <label><span className="pdLabel">State</span><input className="pdInput" value={f.state} onChange={(e) => set("state", e.target.value)} /></label>
            <label><span className="pdLabel">Pincode</span><input className="pdInput" maxLength={6} inputMode="numeric" value={f.pincode} onChange={(e) => set("pincode", e.target.value.replace(/\D/g, ""))} /></label>
          </div>
          <label><span className="pdLabel">Commission %</span><input className="pdInput pdNum" type="number" min="0" max="100" value={f.commissionRate} onChange={(e) => set("commissionRate", e.target.value)} /></label>
          <button type="button" className="flex items-center gap-3 text-left" onClick={() => set("autoApproveProducts", !f.autoApproveProducts)}>
            <span className={`usSwitch ${f.autoApproveProducts ? "is-on" : ""}`} />
            <span><span className="block text-[13px] font-[600] text-gray-900">Trusted owner</span><span className="block text-[12px] text-gray-500">Products go live without your review</span></span>
          </button>
        </div>
        <div className="p-4 border-t border-gray-100 flex gap-2">
          <button type="button" className="pdBtn pdBtn--light flex-1" onClick={onClose}>Cancel</button>
          <button className="pdBtn pdBtn--dark flex-1" disabled={busy}>{busy ? <CircularProgress size={16} color="inherit" /> : "Create owner"}</button>
        </div>
      </form>
    </div>
  );
};

export default Owners;
