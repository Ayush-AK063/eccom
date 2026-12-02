import React, { useContext, useState } from "react";
import CircularProgress from "@mui/material/CircularProgress";
import { FiClock, FiXCircle, FiSlash, FiLogOut } from "react-icons/fi";
import { MyContext } from "../../App";
import { postData, putData } from "../../utils/api";
import StoreFields, { emptyStore, validateStore } from "../Store/StoreFields";

// Dukaan nahi → apply form. pending / rejected / suspended → status + (edit karke dobara bhejo)
const Onboarding = () => {
  const context = useContext(MyContext);
  const v = context.vendor;
  const [f, setF] = useState(() => emptyStore(v || { email: context.userData?.email }));
  const [editing, setEditing] = useState(!v || v.status === "rejected");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const err = validateStore(f);
    if (err) return context.openAlertBox("error", err);
    setBusy(true);
    const res = v ? await putData("/api/vendor/me", f) : await postData("/api/vendor/apply", f);
    setBusy(false);
    if (res?.error) return context.openAlertBox("error", res.message || "Could not save");
    context.openAlertBox("success", res.message || "Saved");
    context.setVendor(res.data);
    setEditing(false);
  };

  const STATUS = {
    pending: [FiClock, "#b45309", "#fffbeb", "Your application is under review", "We usually review new stores within 1–2 working days. You'll be able to add products as soon as it's approved."],
    rejected: [FiXCircle, "#dc2626", "#fef2f2", "Your application was not approved", "Please check the note below, update your details and submit again."],
    suspended: [FiSlash, "#dc2626", "#fef2f2", "Your store is suspended", "Your products are hidden from the store. Please contact support."],
  };
  const st = v && STATUS[v.status];

  return (
    <div className="min-h-screen bg-[#f9fafb]">
      <header className="h-16 px-6 bg-white border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5"><span className="w-8 h-8 rounded-md bg-[#111827] text-white flex items-center justify-center font-[800]">S</span><b className="text-[15px]">Seller Hub</b></div>
        <button className="pdBtn pdBtn--light" onClick={context.logout}><FiLogOut /> Log out</button>
      </header>

      <div className="max-w-[820px] mx-auto px-4 py-8 flex flex-col gap-5">
        {st ? (
          <div className="pdCard flex gap-4" style={{ background: st[2], borderColor: "transparent" }}>
            <span className="w-11 h-11 rounded-md bg-white flex items-center justify-center text-[20px] shrink-0" style={{ color: st[1] }}>{React.createElement(st[0])}</span>
            <div className="min-w-0">
              <div className="text-[16px] font-[800] text-gray-900">{st[3]}</div>
              <p className="text-[13px] text-gray-600 mt-0.5">{st[4]}</p>
              {v.statusNote && <p className="mt-2 text-[13px] text-gray-800"><b>Note from the team:</b> {v.statusNote}</p>}
              {!editing && v.status !== "suspended" && <button className="pdBtn pdBtn--light mt-3" onClick={() => setEditing(true)}>Edit application</button>}
            </div>
          </div>
        ) : (
          <div>
            <h1 className="text-[24px] font-[800] text-gray-900">Tell us about your store</h1>
            <p className="text-[14px] text-gray-500 mt-1">Step 2 of 2 — our team reviews every new store before it goes live.</p>
          </div>
        )}

        {editing && (
          <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
            <StoreFields f={f} setF={setF} />
            <div className="flex justify-end gap-2">
              {v && <button type="button" className="pdBtn pdBtn--light" onClick={() => { setF(emptyStore(v)); setEditing(false); }}>Cancel</button>}
              <button className="pdBtn pdBtn--dark min-w-[160px]" disabled={busy}>{busy ? <CircularProgress size={18} color="inherit" /> : v ? "Save & resubmit" : "Submit application"}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default Onboarding;
