import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiPlus, FiSearch, FiX, FiEdit2, FiTrash2, FiChevronLeft, FiChevronRight, FiBox, FiCheck, FiZap } from "react-icons/fi";
import { MyContext } from "../../App";
import { getData, putData, postData, deleteData } from "../../utils/api";
import { Check, ProductImage, StockBadge } from "./shared";
import { inr, APPROVAL } from "../../lib";
import "./style.css";

const TABS = [["", "All"], ["approved", "Live"], ["pending", "In review"], ["rejected", "Rejected"]];
const PER = 20;

// Stock seedha table mein badlo (variant wale product → har variant)
const StockCell = ({ p, onSaved }) => {
  const context = useContext(MyContext);
  const [open, setOpen] = useState(false);
  const [n, setN] = useState(p.countInStock);
  const [vs, setVs] = useState(() => (p.variants || []).map((v) => ({ _id: v._id, label: Object.values(v.options || {}).join(" / ") || v.sku, stock: v.stock })));
  const hasVariants = (p.variants || []).length > 0;

  const save = async () => {
    const body = hasVariants ? { variants: vs } : { countInStock: n };
    const res = await putData(`/api/vendor/products/${p._id}/stock`, body);
    if (res?.error) return context.openAlertBox("error", res.message);
    context.openAlertBox("success", "Stock updated");
    setOpen(false);
    onSaved(res.data);
  };

  if (!open) return <button type="button" className="text-left hover:opacity-70" title="Edit stock" onClick={() => setOpen(true)}><StockBadge n={p.countInStock} low={p.lowStockThreshold} /></button>;
  return (
    <div className="flex flex-col gap-1.5 min-w-[170px]">
      {hasVariants ? vs.map((v, i) => (
        <label key={v._id} className="flex items-center gap-2 text-[12px]"><span className="flex-1 truncate text-gray-600">{v.label}</span>
          <input type="number" min="0" className="pdInput pdNum !h-7 !w-16 !text-[12px] !px-2" value={v.stock} onChange={(e) => setVs(vs.map((x, j) => (j === i ? { ...x, stock: e.target.value } : x)))} /></label>
      )) : <input type="number" min="0" autoFocus className="pdInput pdNum !h-8 !w-24" value={n} onChange={(e) => setN(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()} />}
      <div className="flex gap-1">
        <button type="button" className="pdIconBtn !w-7 !h-7 !bg-[#111827] !text-white" onClick={save} aria-label="Save stock"><FiCheck /></button>
        <button type="button" className="pdIconBtn !w-7 !h-7" onClick={() => setOpen(false)} aria-label="Cancel"><FiX /></button>
      </div>
    </div>
  );
};

const Products = () => {
  const context = useContext(MyContext);
  const navigate = useNavigate();
  const [list, setList] = useState(null);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1, byApproval: {} });
  const [tab, setTab] = useState("");
  const [stock, setStock] = useState("");
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState([]);

  useEffect(() => { const t = setTimeout(() => { setSearch(q.trim()); setPage(1); }, 350); return () => clearTimeout(t); }, [q]);

  const load = () => {
    const p = new URLSearchParams({ page, perPage: PER });
    if (tab) p.set("approval", tab);
    if (stock) p.set("stock", stock);
    if (search) p.set("search", search);
    getData(`/api/vendor/products?${p}`).then((r) => {
      setList(r?.data || []);
      setMeta({ total: r?.total || 0, totalPages: r?.totalPages || 1, byApproval: r?.byApproval || {} });
      setSelected([]);
    });
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [tab, stock, search, page, context.isOpenFullScreenPanel?.open]);

  const open = (model, data) => context.setIsOpenFullScreenPanel({ open: true, model, data });
  const del = async (ids) => {
    if (!window.confirm(`Delete ${ids.length} product${ids.length === 1 ? "" : "s"}? This can't be undone.`)) return;
    const res = ids.length === 1 ? await deleteData(`/api/vendor/products/${ids[0]}`) : await postData("/api/vendor/products/delete-multiple", { ids });
    context.openAlertBox(res?.error ? "error" : "success", res?.message || "Deleted");
    load();
  };
  const all = list?.length && selected.length === list.length;
  const total = Object.values(meta.byApproval).reduce((a, b) => a + b, 0);

  return (
    <div className="flex flex-col gap-5 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-[700] tracking-tight">Products & stock</h1>
          <div className="text-[14px] text-gray-500">New products go live after a quick review. Click a stock badge to update it.</div>
        </div>
        <button className="pdBtn pdBtn--dark" onClick={() => open("Add Product")}><FiPlus /> Add product</button>
      </div>

      <div className="bg-white border border-gray-200 rounded-md">
        <div className="flex flex-wrap items-center gap-2 p-4 border-b border-gray-100">
          <div className="flex gap-1 overflow-x-auto">
            {TABS.map(([k, l]) => (
              <button key={k || "all"} className={`pdTab ${tab === k ? "is-active" : ""}`} onClick={() => { setTab(k); setPage(1); }}>
                {l}<b className={`text-[11px] px-1.5 rounded-full ${tab === k ? "bg-white/20" : "bg-black/[.07]"}`}>{k ? meta.byApproval[k] || 0 : total}</b>
              </button>
            ))}
          </div>
          <div className="flex-1" />
          <select className="pdSelect" value={stock} onChange={(e) => { setStock(e.target.value); setPage(1); }}>
            <option value="">Any stock</option><option value="low">Low stock</option><option value="out">Out of stock</option>
          </select>
          <label className="pdSearch w-full sm:w-[240px]"><FiSearch className="text-gray-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" />{q && <button onClick={() => setQ("")} aria-label="Clear"><FiX /></button>}</label>
        </div>

        {selected.length > 0 && (
          <div className="px-4 py-2 flex items-center gap-3 bg-[#f5f7ff] text-[13px]"><b>{selected.length} selected</b>
            <button className="pdBtn pdBtn--light !h-8" onClick={() => del(selected)}><FiTrash2 /> Delete</button></div>
        )}

        <div className="overflow-x-auto">
          <table className="pdTable">
            <thead><tr>
              <th className="w-10"><Check checked={!!all} onChange={() => setSelected(all ? [] : list.map((p) => p._id))} label="Select all" /></th>
              <th>Product</th><th>Price</th><th>Stock</th><th>Status</th><th className="w-24" />
            </tr></thead>
            <tbody>
              {list === null ? [...Array(6)].map((_, i) => <tr key={i}><td colSpan={6}><div className="h-10 rounded bg-gray-100 animate-pulse" /></td></tr>)
                : list.length === 0 ? (
                  <tr><td colSpan={6}><div className="py-14 text-center"><FiBox className="mx-auto text-[28px] text-gray-300" /><div className="mt-2 text-[14px] font-[600]">{total ? "No products match" : "No products yet"}</div>
                    {!total && <button className="pdBtn pdBtn--dark mt-3" onClick={() => open("Add Product")}><FiPlus /> Add your first product</button>}</div></td></tr>
                ) : list.map((p) => {
                  const a = APPROVAL[p.approval] || APPROVAL.approved;
                  const on = selected.includes(p._id);
                  return (
                    <tr key={p._id} className={on ? "is-selected" : ""}>
                      <td><Check checked={on} onChange={() => setSelected(on ? selected.filter((x) => x !== p._id) : [...selected, p._id])} /></td>
                      <td><div className="flex items-center gap-3 min-w-[240px]"><ProductImage src={p.images?.[0]} />
                        <div className="min-w-0"><div className="font-[600] text-gray-900 truncate max-w-[320px]">{p.name}</div><div className="text-[12px] text-gray-400">{p.catId?.name || "No category"}{p.sku ? ` · ${p.sku}` : ""}</div></div></div></td>
                      <td><div className="font-[600]">{inr(p.price)}</div>{p.oldprice > p.price && <div className="text-[12px] text-gray-400 line-through">{inr(p.oldprice)}</div>}</td>
                      <td><StockCell key={p.updatedAt} p={p} onSaved={(np) => setList((l) => l.map((x) => (x._id === np._id ? { ...x, ...np, catId: x.catId } : x)))} /></td>
                      <td>
                        <span className={`pdBadge ${a[1]}`}><i />{a[0]}</span>
                        {p.status === "draft" && <span className="pdBadge ml-1">Draft</span>}
                        {p.productFlags?.includes("featured") && <span className="pdBadge pdBadge--blue ml-1">Featured</span>}
                        {p.approval === "rejected" && p.approvalNote && <div className="text-[11px] text-[#dc2626] mt-1 max-w-[220px]">{p.approvalNote}</div>}
                      </td>
                      <td><div className="flex justify-end gap-1">
                        {p.approval === "approved" && <button className="pdIconBtn" title="Promote (Featured / Today's Deal)" onClick={() => navigate(`/promotions?product=${p._id}`)}><FiZap /></button>}
                        <button className="pdIconBtn" title="Edit" onClick={() => open("Edit Product", p)}><FiEdit2 /></button>
                        <button className="pdIconBtn pdIconBtn--danger" title="Delete" onClick={() => del([p._id])}><FiTrash2 /></button>
                      </div></td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        {meta.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 text-[13px] text-gray-500">
            <span>Page {page} of {meta.totalPages} · {meta.total} products</span>
            <div className="flex gap-1">
              <button className="pdPage" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous"><FiChevronLeft /></button>
              <button className="pdPage" disabled={page >= meta.totalPages} onClick={() => setPage(page + 1)} aria-label="Next"><FiChevronRight /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Products;
