import React, { useContext, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FiGrid, FiBox, FiShoppingBag, FiShoppingCart, FiExternalLink, FiLogOut, FiPlus, FiZap } from "react-icons/fi";
import { MyContext } from "../../App";
import { getData } from "../../utils/api";
import { STORE_URL } from "../../lib";
import "./style.css";

const NAV = [
  { title: "Overview", items: [{ to: "/", label: "Dashboard", icon: FiGrid, exact: true }] },
  { title: "Sell", items: [
    { to: "/products", label: "Products & stock", icon: FiBox, add: "Add Product" },
    { to: "/orders", label: "Orders", icon: FiShoppingCart, badge: "orders" },
    { to: "/promotions", label: "Promotions", icon: FiZap },
  ] },
  { title: "Store", items: [{ to: "/store", label: "Store profile", icon: FiShoppingBag }] },
];

const Sidebar = () => {
  const context = useContext(MyContext);
  const { pathname } = useLocation();
  const [toShip, setToShip] = useState(0);
  const v = context.vendor || {};
  const user = context.userData || {};

  // Naye orders (jo abhi accept nahi hue)
  useEffect(() => {
    getData("/api/vendor/orders").then((r) => setToShip(r?.counts?.pending || 0));
  }, [pathname, context.isOpenFullScreenPanel?.open]);

  const isActive = (i) => (i.exact ? pathname === i.to : pathname.startsWith(i.to));

  return (
    <aside className="sbx" aria-label="Seller navigation">
      <Link to="/" className="sbx__brand">
        {v.logo ? <img src={v.logo} alt="" className="w-[34px] h-[34px] rounded-md object-cover" /> : <span className="sbx__mark">{(v.storeName || "S")[0].toUpperCase()}</span>}
        <span className="min-w-0">
          <span className="block text-[14px] font-[800] text-gray-900 truncate">{v.storeName || "My store"}</span>
          <span className="block text-[11px] text-gray-400">Seller Hub{v.vacation ? " · On vacation" : ""}</span>
        </span>
      </Link>

      <nav className="sbx__nav">
        {NAV.map((g) => (
          <div key={g.title} className="sbx__group">
            <div className="sbx__title">{g.title}</div>
            {g.items.map((item) => {
              const active = isActive(item);
              const Icon = item.icon;
              const n = item.badge === "orders" ? toShip : 0;
              return (
                <div key={item.to} className={`sbx__row ${active ? "is-active" : ""}`}>
                  <Link to={item.to} className="sbx__link" aria-current={active ? "page" : undefined}>
                    <Icon className="sbx__icon" />
                    <span className="flex-1 truncate">{item.label}</span>
                    {n > 0 && <span className="sbx__badge" title={`${n} new order${n === 1 ? "" : "s"}`}>{n > 99 ? "99+" : n}</span>}
                  </Link>
                  {item.add && (
                    <button type="button" className="sbx__add" title="Add product" onClick={() => context.setIsOpenFullScreenPanel({ open: true, model: item.add })}><FiPlus /></button>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="sbx__foot">
        {v.slug && <a href={`${STORE_URL}/store/${v.slug}`} target="_blank" rel="noreferrer" className="sbx__store"><FiExternalLink /> View my store</a>}
        <div className="sbx__user">
          <span className="flex items-center gap-2.5 min-w-0 flex-1">
            {user.avatar
              ? <img src={user.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
              : <span className="w-8 h-8 rounded-full bg-[#111827] text-white text-[12px] font-[700] flex items-center justify-center shrink-0">{(user.name || "S")[0].toUpperCase()}</span>}
            <span className="min-w-0">
              <span className="block text-[13px] font-[600] text-gray-900 truncate">{user.name}</span>
              <span className="block text-[11px] text-gray-400 truncate">{user.email}</span>
            </span>
          </span>
          <button type="button" className="sbx__logout" title="Log out" onClick={context.logout}><FiLogOut /></button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
