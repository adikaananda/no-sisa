// Aplikasi No Sisa (/app/...). Dimuat terpisah dari situs publik.
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import CommandPalette from "./components/CommandPalette";
import Tour from "./components/Tour";
import { navigate, usePath } from "./lib/router";
import { useAuth } from "./lib/auth";
import { useStored } from "./lib/data";
import { KEYS, getJSON } from "./lib/storage";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Pos = lazy(() => import("./pages/Pos"));
const Inventory = lazy(() => import("./pages/Inventory"));
const Menus = lazy(() => import("./pages/Menus"));
const Forecast = lazy(() => import("./pages/Forecast"));
const LossAnalysis = lazy(() => import("./pages/LossAnalysis"));
const Reports = lazy(() => import("./pages/Reports"));
const Billing = lazy(() => import("./pages/Billing"));
const Settings = lazy(() => import("./pages/Settings"));
const Onboarding = lazy(() => import("./pages/Onboarding"));
const CircularOverview = lazy(() => import("./pages/circular/Overview"));
const WasteRecording = lazy(() => import("./pages/circular/WasteRecording"));
const WasteAnalysis = lazy(() => import("./pages/circular/WasteAnalysis"));
const PartnerNetwork = lazy(() => import("./pages/circular/PartnerNetwork"));
const PickupScheduling = lazy(() => import("./pages/circular/PickupScheduling"));
const RecoveryHistory = lazy(() => import("./pages/circular/RecoveryHistory"));
const CircularImpact = lazy(() => import("./pages/circular/CircularImpact"));

const ROUTES = {
  "/app": { title: "Ringkasan", C: Dashboard },
  "/app/kasir": { title: "Kasir", C: Pos },
  "/app/stok": { title: "Stok bahan", C: Inventory },
  "/app/menu": { title: "Menu & resep", C: Menus },
  "/app/prediksi": { title: "Prediksi", C: Forecast },
  "/app/kerugian": { title: "Analisis kerugian", C: LossAnalysis },
  "/app/laporan": { title: "Laporan", C: Reports },
  "/app/paket": { title: "Paket layanan", C: Billing },
  "/app/pengaturan": { title: "Pengaturan", C: Settings },
  "/app/sirkular": { title: "Circular Recovery", C: CircularOverview, legacy: true },
  "/app/sirkular/catat": { title: "Catat sisa organik", C: WasteRecording, legacy: true },
  "/app/sirkular/analisis": { title: "Analisis jalur", C: WasteAnalysis, legacy: true },
  "/app/sirkular/mitra": { title: "Jaringan mitra", C: PartnerNetwork, legacy: true },
  "/app/sirkular/jadwal": { title: "Jadwal angkut", C: PickupScheduling, legacy: true },
  "/app/sirkular/riwayat": { title: "Riwayat penyaluran", C: RecoveryHistory, legacy: true },
  "/app/sirkular/dampak": { title: "Dampak", C: CircularImpact, legacy: true },
};

// Nama halaman lama (modul Circular Recovery) dipetakan ke path baru
const LEGACY = {
  dashboard: "/app",
  kasir: "/app/kasir",
  "menu-planner": "/app/menu?tab=ai",
  "stock-predictor": "/app/stok",
  analytics: "/app/laporan",
  "loss-analysis": "/app/kerugian",
  settings: "/app/pengaturan",
  "cr-overview": "/app/sirkular",
  "cr-recording": "/app/sirkular/catat",
  "cr-analysis": "/app/sirkular/analisis",
  "cr-partners": "/app/sirkular/mitra",
  "cr-pickups": "/app/sirkular/jadwal",
  "cr-history": "/app/sirkular/riwayat",
  "cr-impact": "/app/sirkular/dampak",
};

function Loading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Memuat">
      <div className="skel h-10 w-64" />
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skel h-28" />
        ))}
      </div>
      <div className="skel h-72" />
    </div>
  );
}

function Splash() {
  return (
    <div className="min-h-dvh grid place-items-center bg-[var(--brand)]">
      <img src="/logo-256.webp" width="88" height="88" alt="" className="animate-pulse rounded-full bg-white p-2" />
    </div>
  );
}

export default function App() {
  const path = usePath();
  const { session, ready } = useAuth();
  const onboarding = useStored(KEYS.ONBOARDING, null);
  const [sideOpen, setSideOpen] = useState(false);
  const [cmd, setCmd] = useState(false);
  const [tour, setTour] = useState(false);
  const [params, setParams] = useState({});
  const mainRef = useRef(null);

  // Penjaga akses: belum masuk -> /masuk; belum onboarding -> /app/mulai
  useEffect(() => {
    if (!ready) return;
    if (!session) {
      navigate(`/masuk?next=${encodeURIComponent(path)}`, { replace: true });
      return;
    }
    if (!onboarding?.done && path !== "/app/mulai") navigate("/app/mulai", { replace: true });
  }, [ready, session, onboarding, path]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmd((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const route = ROUTES[path];
  useEffect(() => {
    document.title = `${route?.title || (path === "/app/mulai" ? "Mulai" : "Halaman tidak ditemukan")} · No Sisa`;
    if (mainRef.current) mainRef.current.focus({ preventScroll: true });
  }, [path, route]);

  // Tur pertama kali setelah onboarding selesai
  useEffect(() => {
    if (onboarding?.done && path === "/app" && !getJSON(KEYS.TOUR_DONE, false) && window.innerWidth >= 1024) {
      const t = setTimeout(() => setTour(true), 900);
      return () => clearTimeout(t);
    }
  }, [onboarding, path]);

  const legacyNavigate = useCallback((page, next = {}) => {
    setParams(next);
    navigate(LEGACY[page] || "/app");
  }, []);

  if (!ready || !session) return <Splash />;

  if (path === "/app/mulai") {
    return (
      <Suspense fallback={<Splash />}>
        <Onboarding />
      </Suspense>
    );
  }
  if (!onboarding?.done) return <Splash />;

  const C = route?.C;
  return (
    <div className="app">
      <a href="#konten" className="skip">
        Lewati ke konten
      </a>
      <Sidebar open={sideOpen} onClose={() => setSideOpen(false)} />
      <div className="main-col">
        <Topbar onMenu={() => setSideOpen(true)} onSearch={() => setCmd(true)} onTour={() => setTour(true)} />
        <main id="konten" ref={mainRef} tabIndex={-1} className="content outline-none">
          <Suspense fallback={<Loading />}>
            {C ? (
              <div key={path} className="page-enter">
                {route.legacy ? (
                  <>
                    <LegacyHead path={path} />
                    <C onNavigate={legacyNavigate} params={params} />
                  </>
                ) : (
                  <C />
                )}
              </div>
            ) : (
              <div className="py-24 text-center">
                <h1 className="text-[28px] font-bold">Halaman ini tidak ada</h1>
                <p className="muted mt-2">Alamatnya mungkin salah ketik atau halaman sudah dipindah.</p>
                <button type="button" className="btn mt-6" onClick={() => navigate("/app")}>
                  Kembali ke ringkasan
                </button>
              </div>
            )}
          </Suspense>
        </main>
      </div>
      <CommandPalette open={cmd} onClose={() => setCmd(false)} />
      <Tour open={tour} onClose={() => setTour(false)} />
    </div>
  );
}

const LEGACY_HEAD = {
  "/app/sirkular": ["Circular Recovery", "Sisa yang tetap terjadi setelah pencegahan: catat, analisis jalurnya, lalu salurkan ke mitra pengolah."],
  "/app/sirkular/catat": ["Catat sisa organik", "Timbang, pilih kategori dan sumber. Berat selalu dari timbangan atau input staf, bukan tebakan AI."],
  "/app/sirkular/analisis": ["Analisis jalur", "Rekomendasi jalur penyaluran mengikuti hierarki pangan: manusia, pakan, energi, lalu kompos."],
  "/app/sirkular/mitra": ["Jaringan mitra", "Cocokkan sisa Anda dengan mitra berdasarkan jenis, jarak, kapasitas, jadwal, dan harga beli per kg."],
  "/app/sirkular/jadwal": ["Jadwal angkut", "Ajukan penjemputan dan pantau statusnya sampai sisa diterima dan ditimbang ulang."],
  "/app/sirkular/riwayat": ["Riwayat penyaluran", "Berat awal dibanding berat diterima, selisih, dan pembayaran dari mitra."],
  "/app/sirkular/dampak": ["Dampak", "Hanya penyaluran berstatus Diterima yang dihitung."],
};

function LegacyHead({ path }) {
  const [t, d] = LEGACY_HEAD[path] || [];
  if (!t) return null;
  return (
    <div className="page-head">
      <div>
        <h1>{t}</h1>
        <p>{d}</p>
      </div>
    </div>
  );
}
