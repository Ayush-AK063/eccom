import React, { useContext, useRef, useState } from "react";
import CircularProgress from "@mui/material/CircularProgress";
import { FiUploadCloud, FiExternalLink } from "react-icons/fi";
import { MyContext } from "../../App";
import { postData, putData } from "../../utils/api";
import { STORE_URL } from "../../lib";
import StoreFields, { Card, emptyStore, validateStore } from "./StoreFields";

const StoreProfile = () => {
  const context = useContext(MyContext);
  const v = context.vendor || {};
  const [f, setF] = useState(() => emptyStore(v));
  const [vacation, setVacation] = useState(!!v.vacation);
  const [busy, setBusy] = useState(false);
  const [up, setUp] = useState("");
  const logoRef = useRef(null), bannerRef = useRef(null);

  const upload = async (key, file) => {
    if (!file) return;
    setUp(key);
    const fd = new FormData();
    fd.append("images", file);
    const res = await postData("/api/vendor/upload-images", fd);
    setUp("");
    if (res?.images?.[0]) setF((x) => ({ ...x, [key]: res.images[0] }));
    else context.openAlertBox("error", res?.message || "Upload failed");
  };

  const save = async (e) => {
    e?.preventDefault();
    const err = validateStore(f);
    if (err) return context.openAlertBox("error", err);
    setBusy(true);
    const res = await putData("/api/vendor/me", { ...f, vacation });
    setBusy(false);
    if (res?.error) return context.openAlertBox("error", res.message || "Could not save");
    context.setVendor(res.data);
    context.openAlertBox("success", "Store updated");
  };

  const toggleVacation = async () => {
    const next = !vacation;
    setVacation(next);
    const res = await putData("/api/vendor/me", { vacation: next });
    if (res?.error) { setVacation(!next); return context.openAlertBox("error", res.message); }
    context.setVendor(res.data);
    context.openAlertBox("success", next ? "Vacation mode on — your products are hidden" : "Your store is open again");
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-5 pb-10 max-w-[900px]" noValidate>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-[700] tracking-tight">Store profile</h1>
          <div className="text-[14px] text-gray-500">How customers see your store, and where we send your money.</div>
        </div>
        <a className="pdBtn pdBtn--light" href={`${STORE_URL}/store/${v.slug}`} target="_blank" rel="noreferrer"><FiExternalLink /> View store page</a>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        <div className="pdCard !py-3"><div className="text-[12px] text-gray-500">Status</div><div className="text-[15px] font-[700] text-[#047857]">Approved</div></div>
        <div className="pdCard !py-3"><div className="text-[12px] text-gray-500">Platform commission</div><div className="text-[15px] font-[700]">{v.commissionRate ?? 0}% per sale</div></div>
        <div className="pdCard !py-3 flex items-center justify-between gap-3">
          <div><div className="text-[12px] text-gray-500">Vacation mode</div><div className="text-[13px] font-[600]">{vacation ? "Products hidden" : "Store open"}</div></div>
          <button type="button" className={`pdSwitch ${vacation ? "is-on" : ""}`} onClick={toggleVacation} aria-pressed={vacation} aria-label="Vacation mode" />
        </div>
      </div>

      <Card title="Logo & banner" sub="Square logo (at least 200×200) and a wide banner (1600×400).">
        <div className="flex flex-wrap gap-5 items-start">
          <div className="flex flex-col gap-2">
            <button type="button" className="w-[110px] h-[110px] rounded-md border border-dashed border-gray-300 bg-[#f9fafb] overflow-hidden flex items-center justify-center hover:border-gray-900" onClick={() => logoRef.current?.click()}>
              {up === "logo" ? <CircularProgress size={20} /> : f.logo ? <img src={f.logo} alt="" className="w-full h-full object-cover" /> : <span className="text-[12px] text-gray-500 flex flex-col items-center gap-1"><FiUploadCloud size={18} />Logo</span>}
            </button>
            <input ref={logoRef} type="file" accept="image/*" hidden onChange={(e) => upload("logo", e.target.files?.[0])} />
          </div>
          <div className="flex-1 min-w-[240px]">
            <button type="button" className="w-full h-[110px] rounded-md border border-dashed border-gray-300 bg-[#f9fafb] overflow-hidden flex items-center justify-center hover:border-gray-900" onClick={() => bannerRef.current?.click()}>
              {up === "banner" ? <CircularProgress size={20} /> : f.banner ? <img src={f.banner} alt="" className="w-full h-full object-cover" /> : <span className="text-[12px] text-gray-500 flex flex-col items-center gap-1"><FiUploadCloud size={18} />Banner</span>}
            </button>
            <input ref={bannerRef} type="file" accept="image/*" hidden onChange={(e) => upload("banner", e.target.files?.[0])} />
          </div>
        </div>
      </Card>

      <StoreFields f={f} setF={setF} />

      <div className="sticky bottom-0 py-3 bg-[#f9fafb] flex justify-end border-t border-gray-200">
        <button className="pdBtn pdBtn--dark min-w-[140px]" disabled={busy}>{busy ? <CircularProgress size={18} color="inherit" /> : "Save changes"}</button>
      </div>
    </form>
  );
};

export default StoreProfile;
