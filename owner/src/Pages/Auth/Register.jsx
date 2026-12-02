import React, { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import CircularProgress from "@mui/material/CircularProgress";
import { MyContext } from "../../App";
import { postData } from "../../utils/api";
import Shell from "./Shell";

const Register = () => {
  const context = useContext(MyContext);
  const navigate = useNavigate();
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!f.name.trim() || !f.email || f.password.length < 6) return context.openAlertBox("error", "Fill all fields (password at least 6 characters)");
    setBusy(true);
    const res = await postData("/api/user/register", f);
    setBusy(false);
    if (res?.error) return context.openAlertBox("error", res.message || "Could not register");
    localStorage.setItem("ownerVerifyEmail", f.email);
    context.openAlertBox("success", "We sent a code to your email");
    navigate("/verify");
  };

  return (
    <Shell title="Create your seller account" sub="Step 1 of 2 — then tell us about your store.">
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <label><span className="pdLabel">Your name</span><input className="pdInput" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></label>
        <label><span className="pdLabel">Email</span><input className="pdInput" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" /></label>
        <label><span className="pdLabel">Password</span><input className="pdInput" type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="new-password" /><span className="pdHint">At least 6 characters</span></label>
        <button className="pdBtn pdBtn--dark !h-11 w-full" disabled={busy}>{busy ? <CircularProgress size={18} color="inherit" /> : "Continue"}</button>
        <p className="text-[13px] text-gray-500 text-center">Already have an account? <Link to="/login" className="font-[700] text-gray-900 hover:text-[#ff5252]">Log in</Link></p>
      </form>
    </Shell>
  );
};

export default Register;
