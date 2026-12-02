import React, { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiShoppingCart, FiTruck, FiBox, FiAlertTriangle, FiPlus, FiArrowRight } from "react-icons/fi";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { MyContext } from "../../App";
import { getData } from "../../utils/api";
import { inr, date, SHIP } from "../../lib";
import "../Category/style.css";

const Stat = ({ icon: Icon, label, value, sub, to }) => {
  const body = (
    <>
      <span className="catStat__icon"><Icon /></span>
      <span className="text-left min-w-0">
        <span className="block text-[12px] text-gray-500 font-[500]">{label}</span>
        <span className="block text-[20px] font-[700] text-gray-900 leading-tight">{value}</span>
        {sub && <span className="block text-[11px] text-gray-400 truncate">{sub}</span>}
      </span>
    </>
  );
  return to ? <Link to={to} className="catStat">{body}</Link> : <div className="catStat !cursor-default">{body}</div>;
};

const Dashboard = () => {
  const context = useContext(MyContext);
  const [d, setD] = useState(null);

  useEffect(() => {
    getData("/api/vendor/dashboard").then((r) => r?.data && setD(r.data));
  }, [context.isOpenFullScreenPanel?.open]);

  const v = context.vendor || {};
  const first = (context.userData?.name || "").split(" ")[0];

  return (
    <div className="flex flex-col gap-5 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-[700] tracking-tight">Hello{first ? `, ${first}` : ""}</h1>
          <div className="text-[14px] text-gray-500">Here's how {v.storeName} is doing.</div>
        </div>
        <button className="pdBtn pdBtn--dark" onClick={() => context.setIsOpenFullScreenPanel({ open: true, model: "Add Product" })}><FiPlus /> Add product</button>
      </div>

      {v.vacation && <div className="pdCard !py-3 !bg-[#fffbeb] !border-[#fde68a] text-[13px] text-[#92400e]">Vacation mode is on — customers can't see your products. <Link to="/store" className="font-[700] underline">Turn it off</Link></div>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat icon={FiShoppingCart} label="New orders" value={d ? d.orders.newOrders : "…"} sub="Waiting for you to accept" to="/orders" />
        <Stat icon={FiTruck} label="To ship" value={d ? d.orders.toShip : "…"} sub="Accepted or packed" to="/orders" />
        <Stat icon={FiBox} label="Live products" value={d ? d.products.approved : "…"} sub={d ? `${d.products.pending} in review · ${d.products.rejected} rejected` : ""} to="/products" />
        <Stat icon={FiAlertTriangle} label="Out of stock" value={d ? d.products.outOfStock : "…"} sub="Restock to keep selling" to="/products" />
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <section className="pdCard lg:col-span-2">
          <div className="pdCard__title">Sales · last 6 months</div>
          <div className="pdCard__sub">Value of your items in orders (cancelled not counted)</div>
          <div className="h-[240px] mt-4">
            {d && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={d.months} margin={{ left: -10, right: 4 }}>
                  <CartesianGrid vertical={false} stroke="#f3f4f6" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={(n) => (n >= 1000 ? `${Math.round(n / 1000)}k` : n)} />
                  <Tooltip formatter={(n, k) => (k === "sales" ? inr(n) : n)} cursor={{ fill: "#f9fafb" }} />
                  <Bar dataKey="sales" fill="#111827" radius={[3, 3, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="pdCard">
          <div className="pdCard__title">Earnings</div>
          <div className="pdCard__sub">From delivered orders</div>
          {d && (
            <div className="mt-4 flex flex-col gap-2.5 text-[13px]">
              <div className="flex justify-between"><span className="text-gray-500">Gross sales</span><b>{inr(d.money.gross)}</b></div>
              <div className="flex justify-between"><span className="text-gray-500">Commission ({d.money.rate}%)</span><b className="text-[#dc2626]">− {inr(d.money.commission)}</b></div>
              <div className="flex justify-between pt-2.5 border-t border-gray-100 text-[15px]"><span className="font-[700]">Your earnings</span><b>{inr(d.money.net)}</b></div>
              <div className="mt-2 p-3 rounded-md bg-[#f9fafb] text-[12px] text-gray-500">{inr(d.money.pipeline)} more in orders that aren't delivered yet.</div>
            </div>
          )}
        </section>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <section className="pdCard !p-0">
          <div className="px-4 py-3 flex items-center justify-between border-b border-gray-100"><span className="pdCard__title">Recent orders</span><Link to="/orders" className="text-[12px] font-[600] text-gray-500 hover:text-gray-900 flex items-center gap-1">All orders <FiArrowRight /></Link></div>
          {!d ? <div className="h-40" /> : d.recent.length === 0 ? <div className="py-12 text-center text-[13px] text-gray-500">No orders yet.</div> : (
            <div className="divide-y divide-gray-100">
              {d.recent.map((o) => {
                const s = o.orderStatus === "cancelled" ? SHIP.cancelled : SHIP[o.shipment.status] || SHIP.pending;
                return (
                  <div key={o._id} className="px-4 py-3 flex items-center gap-3 text-[13px]">
                    <div className="min-w-0 flex-1"><div className="font-[600] truncate">{o.items.map((i) => i.productTitle).join(", ")}</div><div className="text-[12px] text-gray-400">#{String(o._id).slice(-6).toUpperCase()} · {o.customer} · {date(o.createdAt)}</div></div>
                    <b>{inr(o.itemsTotal)}</b>
                    <span className={`pdBadge ${s[1]}`}><i />{s[0]}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="pdCard !p-0">
          <div className="px-4 py-3 flex items-center justify-between border-b border-gray-100"><span className="pdCard__title">Low stock</span><Link to="/products" className="text-[12px] font-[600] text-gray-500 hover:text-gray-900 flex items-center gap-1">Manage stock <FiArrowRight /></Link></div>
          {!d ? <div className="h-40" /> : d.lowStock.length === 0 ? <div className="py-12 text-center text-[13px] text-gray-500">All products are well stocked.</div> : (
            <div className="divide-y divide-gray-100">
              {d.lowStock.map((p) => (
                <div key={p._id} className="px-4 py-2.5 flex items-center gap-3 text-[13px]">
                  {p.images?.[0] ? <img src={p.images[0]} alt="" className="pdThumb !w-10 !h-10" /> : <span className="pdThumb !w-10 !h-10" />}
                  <span className="flex-1 truncate font-[600]">{p.name}</span>
                  <span className={`pdBadge ${p.countInStock <= 0 ? "pdBadge--red" : "pdBadge--amber"}`}><i />{p.countInStock <= 0 ? "Out of stock" : `${p.countInStock} left`}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {d?.top?.length > 0 && (
        <section className="pdCard">
          <div className="pdCard__title mb-3">Best sellers</div>
          <table className="pdTable"><thead><tr><th>Product</th><th className="!text-right">Units</th><th className="!text-right">Sales</th></tr></thead>
            <tbody>{d.top.map((t) => <tr key={t.name}><td><span className="flex items-center gap-3">{t.image && <img src={t.image} alt="" className="pdThumb !w-9 !h-9" />}<span className="truncate font-[600]">{t.name}</span></span></td><td className="!text-right">{t.units}</td><td className="!text-right font-[600]">{inr(t.sales)}</td></tr>)}</tbody>
          </table>
        </section>
      )}
    </div>
  );
};

export default Dashboard;
