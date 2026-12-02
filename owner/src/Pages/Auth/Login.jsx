import React, { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import CircularProgress from "@mui/material/CircularProgress";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { MyContext } from "../../App";
import { postData } from "../../utils/api";
import { saveSession } from "../../utils/session";
import Shell from "./Shell";

const Login = () => {
  const context = useContext(MyContext);
  const navigate = useNavigate();
  const [f, setF] = useState({ email: localStorage.getItem("ownerEmail") || "", password: "" });
  const [remember, setRemember] = useState(localStorage.getItem("ownerRemember") !== "false");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!f.email || !f.password) return context.openAlertBox("error", "Enter your email and password");
    setBusy(true);
    const res = await postData("/api/user/login", { ...f, remember }, { withCredentials: true });
    setBusy(false);
    if (res?.error) {
      // Email verify nahi hua → OTP page
      if (/verify/i.test(res.message || "")) { localStorage.setItem("ownerVerifyEmail", f.email); navigate("/verify"); }
      return context.openAlertBox("error", res.message || "Login failed");
    }
    saveSession(res?.data?.accessToken, res?.data?.refreshToken, remember);
    localStorage.setItem("ownerRemember", String(remember));
    if (remember) localStorage.setItem("ownerEmail", f.email); else localStorage.removeItem("ownerEmail");
    context.openAlertBox("success", "Welcome back");
    await context.loadSession();
  };

  return (
    <Shell title="Log in to Seller Hub" sub="Use the same account you shop with, or create a new one.">
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <label><span className="pdLabel">Email</span><input className="pdInput" type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
        <label>
          <span className="pdLabel">Password</span>
          <span className="relative block">
            <input className="pdInput !pr-10" type={show ? "text" : "password"} autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
            <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>{show ? <FiEyeOff /> : <FiEye />}</button>
          </span>
        </label>
        <label className="flex items-center gap-2 text-[13px] text-gray-600 cursor-pointer select-none">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="accent-[#111827]" /> Remember me
        </label>
        <button className="pdBtn pdBtn--dark !h-11 w-full" disabled={busy}>{busy ? <CircularProgress size={18} color="inherit" /> : "Log in"}</button>
        <p className="text-[13px] text-gray-500 text-center">New seller? <Link to="/register" className="font-[700] text-gray-900 hover:text-[#ff5252]">Create an account</Link></p>
      </form>
    </Shell>
  );
};

export default Login;
