import { useEffect } from "react";
import {
  LayoutDashboard, ScanLine, Package, ChefHat, TrendingUp, Wallet, BarChart3, Recycle, BadgeCheck, Settings, X,
} from "lucide-react";
import { Link, usePath } from "../lib/router";
import LogoMark from "./LogoMark";
import { useProfile } from "../lib/data";
import { useAuth } from "../lib/auth";

export const NAV = [
  {
    group: "Operasional",
    items: [
      { to: "/app", label: "Ringkasan", icon: LayoutDashboard, tour: "nav-ringkasan" },
      { to: "/app/kasir", label: "Kasir", icon: ScanLine, tour: "nav-kasir" },
      { to: "/app/stok", label: "Stok bahan", icon: Package, tour: "nav-stok" },
      { to: "/app/menu", label: "Menu & resep", icon: ChefHat, badge: "AI" },
    ],
  },
  {
    group: "Analisis",
    items: [
      { to: "/app/prediksi", label: "Prediksi", icon: TrendingUp, badge: "AI", tour: "nav-prediksi" },
      { to: "/app/kerugian", label: "Kerugian", icon: Wallet },
      { to: "/app/laporan", label: "Laporan", icon: BarChart3 },
    ],
  },
  {
    group: "Lingkaran",
    items: [
      {
        to: "/app/sirkular",
        label: "Circular Recovery",
        icon: Recycle,
        tour: "nav-sirkular",
        children: [
          { to: "/app/sirkular", label: "Ringkasan" },
          { to: "/app/sirkular/catat", label: "Catat sisa" },
          { to: "/app/sirkular/analisis", label: "Analisis jalur" },
          { to: "/app/sirkular/mitra", label: "Jaringan mitra" },
          { to: "/app/sirkular/jadwal", label: "Jadwal angkut" },
          { to: "/app/sirkular/riwayat", label: "Riwayat" },
          { to: "/app/sirkular/dampak", label: "Dampak" },
        ],
      },
    ],
  },
  {
    group: "Akun",
    items: [
      { to: "/app/paket", label: "Paket layanan", icon: BadgeCheck },
      { to: "/app/pengaturan", label: "Pengaturan", icon: Settings },
    ],
  },
];

export const ALL_LINKS = NAV.flatMap((g) => g.items.flatMap((i) => (i.children ? i.children.map((c) => ({ ...c, label: `${i.label}: ${c.label}`, icon: i.icon })) : [i])));

export default function Sidebar({ open, onClose }) {
  const path = usePath();
  const profile = useProfile();
  const { session } = useAuth();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <>
      {open && <div className="side-scrim lg:hidden" onClick={onClose} aria-hidden="true" />}
      <aside className="side" data-open={open} aria-label="Navigasi aplikasi">
        <div className="side-brand">
          <Link to="/app" className="inline-flex items-center gap-2.5" onClick={onClose}>
            <LogoMark size={34} />
            <b>No Sisa</b>
          </Link>
          <button type="button" className="ml-auto lg:hidden p-2 rounded-full hover:bg-white/10" onClick={onClose} aria-label="Tutup menu">
            <X size={18} />
          </button>
        </div>
        <div className="side-ws">
          <strong>{profile.business || session?.business || "Dapur saya"}</strong>
          <span>{profile.city || "Lokasi belum diisi"}</span>
        </div>
        <nav>
          {NAV.map((g) => (
            <div key={g.group} className="side-group">
              <p>{g.group}</p>
              <ul>
                {g.items.map((item) => {
                  const Icon = item.icon;
                  const inGroup = item.children && path.startsWith(item.to);
                  const current = item.children ? false : path === item.to;
                  return (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        className="side-link"
                        aria-current={current || (inGroup && !item.children) ? "page" : undefined}
                        data-tour={item.tour}
                        onClick={onClose}
                        style={inGroup ? { background: "rgba(255,255,255,0.1)", color: "#fff" } : undefined}
                      >
                        <Icon size={18} strokeWidth={2} aria-hidden="true" />
                        <span>{item.label}</span>
                        {item.badge && <span className="side-badge">{item.badge}</span>}
                      </Link>
                      {inGroup && (
                        <ul className="side-sub">
                          {item.children.map((c) => (
                            <li key={c.to}>
                              <Link to={c.to} className="side-link" aria-current={path === c.to ? "page" : undefined} onClick={onClose}>
                                {c.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="side-foot text-[12px] text-white/70 px-5">Predict better. Waste less.</div>
      </aside>
    </>
  );
}
