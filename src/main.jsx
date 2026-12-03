import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "./index.css";
import { AuthProvider } from "./lib/auth";
import { ToastProvider } from "./components/ui";
import { usePath } from "./lib/router";
import Landing from "./site/Landing";

const App = lazy(() => import("./App.jsx"));
const Packages = lazy(() => import("./site/Packages"));
const Auth = lazy(() => import("./site/Auth"));
const Legal = lazy(() => import("./site/Legal"));
const NotFound = lazy(() => import("./site/NotFound"));

function Root() {
  const path = usePath();
  let page;
  if (path === "/app" || path.startsWith("/app/")) page = <App />;
  else if (path === "/") page = <Landing />;
  else if (path === "/paket") page = <Packages />;
  else if (path === "/masuk" || path === "/daftar" || path === "/lupa-sandi") page = <Auth mode={path.slice(1)} />;
  else if (path === "/privasi" || path === "/ketentuan") page = <Legal kind={path.slice(1)} />;
  else page = <NotFound />;
  return <Suspense fallback={<div className="min-h-dvh bg-[var(--color-leaf-50)]" />}>{page}</Suspense>;
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthProvider>
      <ToastProvider>
        <Root />
      </ToastProvider>
    </AuthProvider>
  </StrictMode>
);
