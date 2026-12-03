import { LayoutDashboard, ChefHat, PackageSearch, PieChart, Wallet, Settings, ArrowLeft, X, Recycle } from "lucide-react";
import { LogoLockup } from "./LogoMark";

const NAV = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "menu-planner", label: "AI Menu Planner", icon: ChefHat, badge: "AI" },
  { id: "stock-predictor", label: "Stock Predictor", icon: PackageSearch, badge: "AI" },
  { id: "analytics", label: "Analytics", icon: PieChart },
  { id: "loss-analysis", label: "Analisis Kerugian", icon: Wallet, badge: "POS" },
  {
    id: "circular",
    label: "Circular Recovery",
    icon: Recycle,
    badge: "BARU",
    children: [
      { id: "cr-overview", label: "Overview" },
      { id: "cr-recording", label: "Waste Recording" },
      { id: "cr-analysis", label: "AI Waste Analysis" },
      { id: "cr-partners", label: "Partner Network" },
      { id: "cr-pickups", label: "Pickup Scheduling" },
      { id: "cr-history", label: "Recovery History" },
      { id: "cr-impact", label: "Circular Impact" },
    ],
  },
  { id: "settings", label: "Pengaturan", icon: Settings },
];

export default function Sidebar({ active, onNavigate, open, onClose }) {
  return (
    <>
      {open && (
        <button
          aria-label="Tutup menu"
          onClick={onClose}
          className="fixed inset-0 bg-black/30 z-30 lg:hidden"
        />
      )}
      <aside
        className={`fixed lg:sticky top-0 left-0 h-screen w-72 shrink-0 bg-[var(--color-forest-900)] text-white z-40
        flex flex-col transition-transform duration-300 ease-[var(--ease-drawer)]
        ${open ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}
      >
        <div className="flex items-center justify-between px-6 pt-6 pb-5">
          <LogoLockup dark size={34} />
          <button className="lg:hidden text-white/70 hover:text-white" onClick={onClose} aria-label="Tutup">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 min-h-0 overflow-y-auto px-4 space-y-1 mt-2 pb-2" aria-label="Navigasi utama">
          {NAV.map((item) => {
            const Icon = item.icon;
            const inGroup = item.children?.some((c) => c.id === active);
            const isActive = active === item.id || inGroup;
            return (
              <div key={item.id}>
                <button
                  onClick={() => onNavigate(item.children ? item.children[0].id : item.id)}
                  aria-current={active === item.id ? "page" : undefined}
                  aria-expanded={item.children ? !!inGroup : undefined}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors
                    ${
                      isActive
                        ? "bg-white text-[var(--color-forest-900)] shadow-sm"
                        : "text-white/80 hover:bg-white/10 hover:text-white"
                    }`}
                >
                  <Icon size={18} strokeWidth={2.1} />
                  <span className="flex-1 text-left">{item.label}</span>
                  {item.badge && (
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                        isActive ? "bg-[var(--color-leaf-100)] text-[var(--color-forest-900)]" : "bg-[var(--color-gold-400)] text-[var(--color-forest-950)]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
                {inGroup && (
                  <ul className="ml-6 mt-1 mb-2 pl-3 border-l border-white/15 space-y-0.5">
                    {item.children.map((c) => (
                      <li key={c.id}>
                        <button
                          onClick={() => onNavigate(c.id)}
                          aria-current={active === c.id ? "page" : undefined}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[13px] transition-colors ${
                            active === c.id
                              ? "bg-white/15 text-white font-semibold"
                              : "text-white/70 hover:bg-white/10 hover:text-white"
                          }`}
                        >
                          {c.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </nav>

        <a
          href="#/"
          className="m-4 px-4 py-3 rounded-xl text-sm text-white/80 hover:text-white hover:bg-white/10 inline-flex items-center gap-2 transition-colors"
        >
          <ArrowLeft size={16} />
          Kembali ke beranda
        </a>
      </aside>
    </>
  );
}

export { NAV };
