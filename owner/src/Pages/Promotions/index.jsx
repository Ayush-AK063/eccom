import React, { useContext, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import CircularProgress from "@mui/material/CircularProgress";
import { FiStar, FiZap, FiX, FiCheckCircle, FiClock } from "react-icons/fi";
import { MyContext } from "../../App";
import { getData, postData, deleteData } from "../../utils/api";
import { inr, date } from "../../lib";

const TYPE = { featured: ["Featured", FiStar, "Featured Products on the home page"], deal: ["Today's Deal", FiZap, "Today's Best Deals for one day"] };
const ST = { pending: ["Waiting for approval", "pdBadge--amber"], approved: ["Live", "pdBadge--green"], rejected: ["Rejected", "pdBadge--red"], removed: ["Removed", ""] };
const addDays = (d, n) => { const x = new Date(d + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

const Promotions = () => {
  const context = useContext(MyContext);
  const [params] = useSearchParams();
  const [list, setList] = useState(null);
  const [direct, setDirect] = useState({});
  const [today, setToday] = useState("");
  const [products, setProducts] = useState([]);
  const [f, setF] = useState({ productId: params.get("product") || "", type: "deal", date: "", note: "" });
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("active");

  const load = () => getData("/api/vendor/promotions").then((r) => {
    setList(r?.data || []); setDirect(r?.direct || {}); setToday(r?.today || "");
    setF((x) => ({ ...x, date: x.date || r?.today || "" }));
  });
  useEffect(() => {
    load();
    getData("/api/vendor/products?approval=approved&perPage=100").then((r) => setProducts((r?.data || []).filter((p) => p.status !== "draft" && p.status !== "archived")));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!f.productId) return context.openAlertBox("error", "Choose a product");
    setBusy(true);
    const res = await postData("/api/vendor/promotions", f);
    setBusy(false);
    if (res?.error) return context.openAlertBox("error", res.message);
    context.openAlertBox("success", res.message);
    setF({ ...f, note: "" });
    load();
  };
  const cancel = async (r) => {
    if (!window.confirm(r.status === "approved" ? "Remove this promotion from the store?" : "Cancel this request?")) return;
    const res = await deleteData(`/api/vendor/promotions/${r._id}`);
    context.openAlertBox(res?.error ? "error" : "success", res?.message || "Done");
    load();
  };

  const shown = useMemo(() => (list || []).filter((r) => (tab === "active" ? ["pending", "approved"].includes(r.status) && (r.type !== "deal" || r.date >= today) : !["pending", "approved"].includes(r.status) || (r.type === "deal" && r.date < today))), [list, tab, today]);
  const sel = products.find((p) => p._id === f.productId);
  const isDirect = !!direct[f.type];

  return (
    <div className="flex flex-col gap-5 pb-8">
      <div>
        <h1 className="text-[22px] font-[700] tracking-tight">Promotions</h1>
        <div className="text-[14px] text-gray-500">Get more eyes on your products — feature them on the home page or run them as Today's Deal.</div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        {Object.entries(TYPE).map(([k, [l, I, sub]]) => (
          <div key={k} className="pdCard !py-3 flex items-center gap-3">
            <span className="w-9 h-9 rounded-md bg-[#f3f4f6] flex items-center justify-center"><I /></span>
            <div className="flex-1 min-w-0"><div className="text-[13px] font-[700]">{l}</div><div className="text-[12px] text-gray-500">{sub}</div></div>
            {direct[k] ? <span className="pdBadge pdBadge--green"><FiCheckCircle /> Instant</span> : <span className="pdBadge pdBadge--amber"><FiClock /> Needs approval</span>}
          </div>
        ))}
      </div>

      <form onSubmit={submit} className="pdCard flex flex-col gap-4">
        <div className="pdCard__title">New promotion</div>
        <div className="grid md:grid-cols-[1fr_200px_180px] gap-4">
          <label><span className="pdLabel">Product</span>
            <select className="pdInput" value={f.productId} onChange={(e) => setF({ ...f, productId: e.target.value })}>
              <option value="">{products.length ? "Choose a live product" : "No live products yet"}</option>
              {products.map((p) => <option key={p._id} value={p._id} disabled={p.countInStock <= 0}>{p.name} — {inr(p.price)}{p.countInStock <= 0 ? " (out of stock)" : ""}</option>)}
            </select></label>
          <label><span className="pdLabel">Where</span>
            <select className="pdInput" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
              <option value="deal">Today's Deal</option><option value="featured">Featured</option>
            </select></label>
          {f.type === "deal" && (
            <label><span className="pdLabel">Day</span>
              <input type="date" className="pdInput" min={today} max={today && addDays(today, 60)} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
          )}
        </div>
        {!isDirect && <label><span className="pdLabel">Message to admin <span className="text-gray-400 font-[500]">(optional)</span></span><input className="pdInput" maxLength={300} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="e.g. 30% off for Diwali" /></label>}
        {sel && f.type === "deal" && !sel.discount && <div className="text-[12px] text-[#b45309]">Tip: deals sell better with a discount — set an MRP higher than the price.</div>}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <span className="text-[12px] text-gray-500">{isDirect ? (f.type === "deal" ? "Goes live on the chosen day automatically, and ends at midnight." : "Goes live straight away.") : "The admin will review your request."}</span>
          <button className="pdBtn pdBtn--dark min-w-[150px]" disabled={busy}>{busy ? <CircularProgress size={18} color="inherit" /> : isDirect ? "Add now" : "Send request"}</button>
        </div>
      </form>

      <div className="bg-white border border-gray-200 rounded-md">
        <div className="flex gap-1 p-4 border-b border-gray-100">
          {[["active", "Upcoming & live"], ["past", "Past"]].map(([k, l]) => <button key={k} className={`pdTab ${tab === k ? "is-active" : ""}`} onClick={() => setTab(k)}>{l}</button>)}
        </div>
        <div className="overflow-x-auto">
          <table className="pdTable">
            <thead><tr><th>Product</th><th>Where</th><th>Day</th><th>Status</th><th /></tr></thead>
            <tbody>
              {list === null ? <tr><td colSpan={5}><div className="h-10 rounded bg-gray-100 animate-pulse" /></td></tr>
                : shown.length === 0 ? <tr><td colSpan={5}><div className="py-12 text-center text-[13px] text-gray-500">Nothing here yet.</div></td></tr>
                  : shown.map((r) => {
                    const [tl, TI] = TYPE[r.type];
                    const expired = r.type === "deal" && r.date < today && r.status === "approved";
                    const st = expired ? ["Ended", ""] : ST[r.status];
                    return (
                      <tr key={r._id}>
                        <td><div className="flex items-center gap-3 min-w-[220px]">{r.productId?.images?.[0] ? <img src={r.productId.images[0]} alt="" className="pdThumb" /> : <span className="pdThumb" />}<span className="font-[600] truncate max-w-[280px]">{r.productId?.name || "Deleted product"}</span></div></td>
                        <td><span className="flex items-center gap-1.5 whitespace-nowrap"><TI className="text-gray-400" />{tl}</span></td>
                        <td className="whitespace-nowrap">{r.type === "deal" ? (r.date === today ? "Today" : date(r.date)) : "Until removed"}</td>
                        <td><span className={`pdBadge ${st[1]}`}><i />{st[0]}</span>{r.direct && <span className="pdBadge ml-1">Instant</span>}{r.adminNote && <div className="text-[11px] text-gray-500 mt-1 max-w-[220px]">{r.adminNote}</div>}</td>
                        <td className="text-right">{["pending", "approved"].includes(r.status) && !expired && <button className="pdIconBtn pdIconBtn--danger ml-auto" title={r.status === "approved" ? "Remove" : "Cancel"} onClick={() => cancel(r)}><FiX /></button>}</td>
                      </tr>
                    );
                  })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Promotions;
