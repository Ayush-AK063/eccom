import React, { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { createBrowserRouter, RouterProvider, Navigate, Outlet } from "react-router-dom";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import Slide from "@mui/material/Slide";
import toast, { Toaster } from "react-hot-toast";
import { IoClose } from "react-icons/io5";
import "./App.css";
import "./Pages/Products/style.css";
import { getData } from "./utils/api";
import { clearSession } from "./utils/session";
import Sidebar from "./Components/Sidebar";
import Login from "./Pages/Auth/Login";
import Register from "./Pages/Auth/Register";
import Verify from "./Pages/Auth/Verify";
import Onboarding from "./Pages/Onboarding";
import Dashboard from "./Pages/Dashboard";
import Products from "./Pages/Products";
import ProductForm from "./Pages/Products/ProductForm";
import Orders from "./Pages/Orders";
import StoreProfile from "./Pages/Store";
import Promotions from "./Pages/Promotions";

export const MyContext = createContext();

const Transition = React.forwardRef(function Transition(props, ref) {
  return <Slide direction="up" ref={ref} {...props} />;
});

const Layout = () => (
  <div className="flex min-h-screen">
    <div className="w-[240px] shrink-0 hidden md:block"><Sidebar /></div>
    <main className="flex-1 min-w-0 px-4 md:px-8 py-6">
      <Outlet />
    </main>
  </div>
);

const Loader = () => <div className="h-screen flex items-center justify-center"><CircularProgress size={28} /></div>;

function App() {
  const [userData, setUserData] = useState(null);
  const [vendor, setVendor] = useState(null);
  const [checked, setChecked] = useState(false);
  const [isOpenFullScreenPanel, setIsOpenFullScreenPanel] = useState({ open: false, model: "", data: null });

  const openAlertBox = (status, msg) => (status === "success" ? toast.success(msg) : toast.error(msg));

  // Login user + uski dukaan
  const loadSession = useCallback(async () => {
    if (!localStorage.getItem("accesstoken")) {
      setUserData(null); setVendor(null); setChecked(true);
      return;
    }
    const res = await getData("/api/user/user-details");
    if (res?.error === false && res.user) {
      setUserData(res.user);
      const v = await getData("/api/vendor/me");
      setVendor(v?.data || null);
    } else {
      clearSession();
      setUserData(null); setVendor(null);
    }
    setChecked(true);
  }, []);

  useEffect(() => { loadSession(); }, [loadSession]);

  const logout = () => {
    getData("/api/user/logout").finally(() => {
      clearSession();
      setUserData(null); setVendor(null);
      toast.success("Logged out");
    });
  };

  const ctx = { userData, setUserData, vendor, setVendor, loadSession, openAlertBox, logout, isOpenFullScreenPanel, setIsOpenFullScreenPanel };

  // Login nahi → sirf auth pages. Dukaan approve nahi → onboarding. Approve → panel.
  const guard = (el) => {
    if (!checked) return <Loader />;
    if (!userData) return <Navigate to="/login" replace />;
    if (vendor?.status !== "approved") return <Navigate to="/onboarding" replace />;
    return el;
  };
  const guest = (el) => {
    if (!checked) return <Loader />;
    if (userData) return <Navigate to="/" replace />;
    return el;
  };

  const status = !checked ? "loading" : !userData ? "guest" : vendor?.status || "none";
  // Router sirf login / dukaan ka status badalne par naya bane (panel khulne par page reset na ho)
  const router = useMemo(() => createBrowserRouter([
    { path: "/login", element: guest(<Login />) },
    { path: "/register", element: guest(<Register />) },
    { path: "/verify", element: guest(<Verify />) },
    {
      path: "/onboarding",
      element: !checked ? <Loader /> : !userData ? <Navigate to="/login" replace /> : vendor?.status === "approved" ? <Navigate to="/" replace /> : <Onboarding />,
    },
    {
      path: "/",
      element: guard(<Layout />),
      children: [
        { index: true, element: <Dashboard /> },
        { path: "products", element: <Products /> },
        { path: "orders", element: <Orders /> },
        { path: "promotions", element: <Promotions /> },
        { path: "store", element: <StoreProfile /> },
      ],
    },
    { path: "*", element: <Navigate to="/" replace /> },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ]), [status]);

  const panel = isOpenFullScreenPanel;
  return (
    <MyContext.Provider value={ctx}>
      <RouterProvider router={router} />
      <Toaster position="top-right" toastOptions={{ style: { fontSize: 14 } }} />

      <Dialog fullScreen open={!!panel.open} onClose={() => setIsOpenFullScreenPanel({ open: false })} slots={{ transition: Transition }}>
        <div className="sticky top-0 z-20 h-14 px-4 flex items-center gap-3 bg-white border-b border-gray-200">
          <button className="pdIconBtn" aria-label="Close" onClick={() => setIsOpenFullScreenPanel({ open: false })}><IoClose size={20} /></button>
          <span className="text-[15px] font-[700]">{panel.model}</span>
        </div>
        {panel.model === "Add Product" && <ProductForm />}
        {panel.model === "Edit Product" && <ProductForm key={panel.data?._id} data={panel.data} />}
      </Dialog>
    </MyContext.Provider>
  );
}

export default App;
