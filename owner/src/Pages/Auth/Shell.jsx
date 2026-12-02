import React from "react";
import { FiBox, FiTruck, FiPieChart } from "react-icons/fi";

// Login / signup ka do-hissa layout
const Shell = ({ title, sub, children }) => (
  <div className="min-h-screen grid lg:grid-cols-2 bg-white">
    <div className="hidden lg:flex flex-col justify-between p-12 bg-[#111827] text-white">
      <div className="flex items-center gap-2.5">
        <span className="w-9 h-9 rounded-md bg-[#ff5252] flex items-center justify-center font-[800]">S</span>
        <span className="text-[16px] font-[800]">Seller Hub</span>
      </div>
      <div>
        <h2 className="text-[32px] font-[800] leading-tight max-w-[420px]">Sell to customers across the country.</h2>
        <div className="mt-8 flex flex-col gap-5 text-[14px] text-white/80">
          {[[FiBox, "List products and manage stock in one place"], [FiTruck, "See every order and ship it with tracking"], [FiPieChart, "Track sales, commission and your earnings"]].map(([I, t]) => (
            <div key={t} className="flex items-center gap-3"><span className="w-9 h-9 rounded-md bg-white/10 flex items-center justify-center"><I /></span>{t}</div>
          ))}
        </div>
      </div>
      <div className="text-[12px] text-white/40">© {new Date().getFullYear()} Seller Hub</div>
    </div>
    <div className="flex items-center justify-center p-6">
      <div className="w-full max-w-[400px]">
        <h1 className="text-[24px] font-[800] text-gray-900">{title}</h1>
        {sub && <p className="mt-1 text-[14px] text-gray-500">{sub}</p>}
        <div className="mt-7">{children}</div>
      </div>
    </div>
  </div>
);

export default Shell;
