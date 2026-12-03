import { StrictMode, Suspense, lazy, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
// Prototipe (recharts dll.) dimuat terpisah agar landing page ringan.
const App = lazy(() => import("./App.jsx"));
import Landing from "./pages/Landing.jsx";

// Hash router: "#/app" dan "#/app/<halaman>" membuka prototipe; selain itu landing page.
const isApp = () => window.location.hash.startsWith("#/app");

function Root() {
  const [app, setApp] = useState(isApp);
  useEffect(() => {
    const on = () => {
      const next = isApp();
      setApp((prev) => {
        if (prev !== next) window.scrollTo(0, 0);
        return next;
      });
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return app ? (
    <Suspense fallback={<div className="min-h-screen" />}>
      <App />
    </Suspense>
  ) : (
    <Landing />
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
