import "./compat.js";
import { createRoot } from "react-dom/client";
import { lazy, Suspense } from "react";
import { isNative } from "./platform.js";
import { App } from "./App.js";
import { initGA } from "./lib/analytics.js";
import "./styles.css";
const AdminApp = lazy(() => import("./admin/AdminApp.js").then(({ AdminApp }) => ({ default: AdminApp })));
const admin = !isNative() && /^\/admin(?:\/|$)/.test(location.pathname);
if (!admin) initGA();
createRoot(document.getElementById("root")!).render(
  admin
    ? <Suspense fallback={<p role="status">Đang tải trang quản trị…</p>}><AdminApp /></Suspense>
    : <App />,
);
