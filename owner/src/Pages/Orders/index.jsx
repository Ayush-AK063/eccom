import React, { useContext, useEffect, useState } from "react";
import { FiSearch, FiX, FiPackage, FiTruck, FiCheck, FiChevronDown, FiChevronUp, FiPrinter } from "react-icons/fi";
import { MyContext } from "../../App";
import { getData, putData } from "../../utils/api";
import { inr, date, SHIP } from "../../lib";

const TABS = [["", "All"], ["pending", "New"], ["accepted", "Accepted"], ["packed", "Packed"], ["shipped", "Shipped"], ["delivered", "Delivered"], ["cancelled", "Cancelled"]];
const code = (id) => "#" + String(id).slice(-6).toUpperCase();

// Packing slip (sirf owner ke items)
const printSlip = (o, store) => {
  const a = o.deliveryAddress;
  const w = window.open("", "_blank", "width=720,height=900");
  if (!w) return;
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  w.document.write(`<html><head><title>Packing slip ${code(o._id)}</title><style>body{font-family:system-ui,sans-serif;padding:32px;color:#111}table{width:100%;border-collapse:collapse;margin-top:16px}td,th{border-bottom:1px solid #ddd;padding:8px;text-align:left;font-size:13px}h1{font-size:20px;margin:0}small{color:#666}</style></head><body>
  <h1>${esc(store)}</h1><small>Packing slip · Order ${code(o._id)} · ${esc(date(o.createdAt))}</small>
  <h3 style="margin-top:24px">Ship to</h3><div>${esc(a.name)}<br>${esc(a.flatHouse)}, ${esc(a.areaStreet)}${a.landmark ? ", " + esc(a.landmark) : ""}<br>${esc(a.townCity)}, ${esc(a.state)} ${esc(a.pincode)}<br>Phone: ${esc(a.mobile)}</div>
  <table><tr><th>Item</th><th>SKU</th><th>Qty</th></tr>${o.items.map((i) => `<tr><td>${esc(i.productTitle)} ${Object.values(i.options || {}).length ? "<small>(" + esc(Object.values(i.options).join(" / ")) + ")</small>" : ""}</td><td>${esc(i.sku)}</td><td>${i.quantity}</td></tr>`).join("")}</table>
  <p style="margin-top:16px"><b>Payment:</b> ${esc(o.paymentMethod)}${o.paymentMethod === "COD" ? " — collect on delivery" : ""}</p>
  <script>window.print()</script></body></html>`);
  w.document.close();
};

const OrderCard = ({ o, onSaved }) => {
  const context = useContext(MyContext);
  const [open, setOpen] = useState(o.shipment.status === "pending");
  const [t, setT] = useState({ courier: o.shipment.courier || "", number: o.shipment.number || "", url: o.shipment.url || "" });
  const [busy, setBusy] = useState("");
  const cancelled = o.orderStatus === "cancelled";
  const s = cancelled ? SHIP.cancelled : SHIP[o.shipment.status] || SHIP.pending;
  const a = o.deliveryAddress;

  const update = async (status) => {
    setBusy(status || "save");
    const res = await putData(`/api/vendor/orders/${o._id}`, { ...(status ? { status } : {}), ...t });
    setBusy("");
    if (res?.error) return context.openAlertBox("error", res.message);
    context.openAlertBox("success", status ? `Marked ${SHIP[status][0].toLowerCase()}` : "Tracking saved");
    onSaved(res.data);
  };

  const next = { pending: ["accepted", FiCheck, "Accept order"], accepted: ["packed", FiPackage, "Mark packed"], packed: ["shipped", FiTruck, "Mark shipped"] }[o.shipment.status];

  return (
    <div className="bg-white border border-gray-200 rounded-md">
      <button type="button" className="w-full px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-left" onClick={() => setOpen(!open)}>
        <span className="font-[700] text-[14px]">{code(o._id)}</span>
        <span className="text-[12px] text-gray-400">{date(o.createdAt)}</span>
        <span className={`pdBadge ${s[1]}`}><i />{s[0]}</span>
        {o.returnRequest && <span className="pdBadge pdBadge--amber">Return {o.returnRequest.status}</span>}
        <span className="flex-1" />
        <span className="text-[13px] text-gray-500">{o.units} item{o.units === 1 ? "" : "s"} · <b className="text-gray-900">{inr(o.itemsTotal)}</b></span>
        {open ? <FiChevronUp className="text-gray-400" /> : <FiChevronDown className="text-gray-400" />}
      </button>

      {open && (
        <div className="border-t border-gray-100 grid lg:grid-cols-[1fr_300px]">
          <div className="p-4 flex flex-col gap-3">
            {o.items.map((i, k) => (
              <div key={k} className="flex items-center gap-3 text-[13px]">
                {i.image ? <img src={i.image} alt="" className="pdThumb" /> : <span className="pdThumb" />}
                <div className="flex-1 min-w-0"><div className="font-[600] truncate">{i.productTitle}</div>
                  <div className="text-[12px] text-gray-400">{[Object.values(i.options || {}).join(" / "), i.sku && `SKU ${i.sku}`].filter(Boolean).join(" · ")}</div></div>
                <span className="text-gray-500">{i.quantity} × {inr(i.price)}</span>
                <b className="w-20 text-right">{inr(i.subTotal)}</b>
              </div>
            ))}
            {!cancelled && o.shipment.status !== "delivered" && (
              <div className="mt-2 pt-4 border-t border-gray-100">
                <div className="pdLabel">Courier & tracking</div>
                <div className="grid sm:grid-cols-3 gap-2">
                  <input className="pdInput !h-9" placeholder="Courier (e.g. Delhivery)" value={t.courier} onChange={(e) => setT({ ...t, courier: e.target.value })} />
                  <input className="pdInput !h-9" placeholder="Tracking number" value={t.number} onChange={(e) => setT({ ...t, number: e.target.value })} />
                  <input className="pdInput !h-9" placeholder="Tracking link (optional)" value={t.url} onChange={(e) => setT({ ...t, url: e.target.value })} />
                </div>
              </div>
            )}
          </div>
          <div className="p-4 border-t lg:border-t-0 lg:border-l border-gray-100 flex flex-col gap-3 text-[13px]">
            <div><div className="pdLabel">Ship to</div>
              <div className="text-gray-700 leading-relaxed">{a.name}<br />{a.flatHouse}, {a.areaStreet}{a.landmark ? `, ${a.landmark}` : ""}<br />{a.townCity}, {a.state} {a.pincode}<br />{a.mobile}</div></div>
            <div className="text-gray-500">Payment: <b className="text-gray-900">{o.paymentMethod}</b></div>
            {!cancelled && (
              <div className="flex flex-col gap-2 mt-auto">
                {next && <button className="pdBtn pdBtn--dark w-full" disabled={!!busy} onClick={() => update(next[0])}>{React.createElement(next[1])} {next[2]}</button>}
                {o.shipment.status !== "delivered" && <button className="pdBtn pdBtn--light w-full" disabled={!!busy} onClick={() => update()}>Save tracking</button>}
                <button className="pdBtn pdBtn--light w-full" onClick={() => printSlip(o, context.vendor?.storeName)}><FiPrinter /> Packing slip</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const Orders = () => {
  const [list, setList] = useState(null);
  const [counts, setCounts] = useState({});
  const [tab, setTab] = useState("");
  const [q, setQ] = useState("");

  useEffect(() => {
    setList(null);
    getData(`/api/vendor/orders${tab ? `?status=${tab}` : ""}`).then((r) => { setList(r?.data || []); setCounts(r?.counts || {}); });
  }, [tab]);

  const term = q.trim().toLowerCase();
  const shown = (list || []).filter((o) => !term || code(o._id).toLowerCase().includes(term) || o.customer.toLowerCase().includes(term) || o.items.some((i) => i.productTitle.toLowerCase().includes(term)));
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div className="flex flex-col gap-5 pb-8">
      <div>
        <h1 className="text-[22px] font-[700] tracking-tight">Orders</h1>
        <div className="text-[14px] text-gray-500">Only the items you sell are shown. Accept → pack → ship with a tracking number.</div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 overflow-x-auto">
          {TABS.map(([k, l]) => (
            <button key={k || "all"} className={`pdTab ${tab === k ? "is-active" : ""}`} onClick={() => setTab(k)}>
              {l}<b className={`text-[11px] px-1.5 rounded-full ${tab === k ? "bg-white/20" : "bg-black/[.07]"}`}>{k ? counts[k] || 0 : total}</b>
            </button>
          ))}
        </div>
        <div className="flex-1" />
        <label className="pdSearch w-full sm:w-[260px] bg-white"><FiSearch className="text-gray-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order no., customer or product" />{q && <button onClick={() => setQ("")} aria-label="Clear"><FiX /></button>}</label>
      </div>
      <div className="flex flex-col gap-3">
        {list === null ? [...Array(4)].map((_, i) => <div key={i} className="h-14 rounded-md bg-white border border-gray-200 animate-pulse" />)
          : shown.length === 0 ? <div className="py-16 text-center text-[13px] text-gray-500 bg-white border border-gray-200 rounded-md">No orders here.</div>
            : shown.map((o) => <OrderCard key={o._id} o={o} onSaved={(n) => setList((l) => l.map((x) => (x._id === n._id ? n : x)))} />)}
      </div>
    </div>
  );
};

export default Orders;
