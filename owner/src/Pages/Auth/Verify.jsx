import React, { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import CircularProgress from "@mui/material/CircularProgress";
import { MyContext } from "../../App";
import { postData } from "../../utils/api";
import OtpBox from "../../Components/OtpBox";
import Shell from "./Shell";

const Verify = () => {
  const context = useContext(MyContext);
  const navigate = useNavigate();
  const email = localStorage.getItem("ownerVerifyEmail") || "";
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (otp.length < 6) return context.openAlertBox("error", "Enter the 6-digit code");
    setBusy(true);
    const res = await postData("/api/user/verifyemail", { email, otp });
    setBusy(false);
    if (res?.error) return context.openAlertBox("error", res.message || "Wrong code");
    localStorage.removeItem("ownerVerifyEmail");
    localStorage.setItem("ownerEmail", email);
    context.openAlertBox("success", "Email verified. Please log in.");
    navigate("/login");
  };

  const resend = async () => {
    const res = await postData("/api/user/resend-otp", { email });
    context.openAlertBox(res?.error ? "error" : "success", res?.message || "Code sent");
  };

  return (
    <Shell title="Verify your email" sub={email ? `Enter the code we sent to ${email}` : "Enter the code we sent to your email"}>
      <form onSubmit={submit} className="flex flex-col gap-5 otpBox">
        <OtpBox length={6} onChange={setOtp} />
        <button className="pdBtn pdBtn--dark !h-11 w-full" disabled={busy || !email}>{busy ? <CircularProgress size={18} color="inherit" /> : "Verify"}</button>
        <button type="button" className="text-[13px] font-[600] text-gray-500 hover:text-gray-900" onClick={resend} disabled={!email}>Resend code</button>
      </form>
    </Shell>
  );
};

export default Verify;
