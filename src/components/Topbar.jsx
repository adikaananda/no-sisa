import { useEffect, useRef, useState } from "react";
import { Menu, Search, Bell, LogOut, BadgeCheck, Settings, Cloud, CloudOff, HardDrive, Compass } from "lucide-react";
import { Link, navigate } from "../lib/router";
import { useAuth } from "../lib/auth";
import { useAlerts } from "../lib/alerts";
import { onSyncState } from "../lib/cloud";

function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return { open, setOpen, ref };
}

const TONE = { danger: "bg-[var(--danger)]", warn: "bg-[var(--amber)]", info: "bg-[var(--leaf)]" };

export default function Topbar({ onMenu, onSearch, onTour }) {
  const { session, signOut, cloud } = useAuth();
  const alerts = useAlerts();
  const bell = usePopover();
  const user = usePopover();
  const [sync, setSync] = useState("idle");
  useEffect(() => (cloud ? onSyncState(setSync) : undefined), [cloud]);
  const initials = (session?.name || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  return (
    <header className="top">
      <button type="button" className="btn btn-ghost btn-icon lg:hidden shrink-0" onClick={onMenu} aria-label="Buka menu navigasi">
        <Menu size={18} />
      </button>
      <button type="button" className="top-search min-w-0" data-tour="search" onClick={onSearch} aria-label="Cari halaman atau perintah">
        <Search size={16} aria-hidden="true" />
        <span className="flex-1 truncate">Cari halaman, bahan, atau perintah</span>
        <span className="kbd hidden sm:inline">Ctrl K</span>
      </button>
      <div className="ml-auto flex items-center gap-1.5">
        <span
          className="hidden md:inline-flex items-center gap-1.5 text-[12.5px] muted px-2"
          title={cloud ? "Data tersinkron ke cloud" : "Data tersimpan di perangkat ini"}
        >
          {cloud ? sync === "error" ? <CloudOff size={15} /> : <Cloud size={15} /> : <HardDrive size={15} />}
          {cloud ? (sync === "syncing" ? "Menyinkronkan" : sync === "error" ? "Offline, menunggu" : "Tersinkron") : "Perangkat ini"}
        </span>
        <button type="button" className="btn btn-quiet btn-icon hidden sm:inline-flex" onClick={onTour} aria-label="Mulai tur aplikasi" title="Tur aplikasi">
          <Compass size={18} />
        </button>
        <div className="relative" ref={bell.ref}>
          <button
            type="button"
            className="btn btn-quiet btn-icon"
            aria-label={`Notifikasi, ${alerts.length} perlu perhatian`}
            aria-expanded={bell.open}
            onClick={() => bell.setOpen((v) => !v)}
          >
            <Bell size={18} />
            {alerts.length > 0 && (
              <span className="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[var(--amber)] text-[10px] font-bold text-[var(--ink)] grid place-items-center">
                {alerts.length > 9 ? "9+" : alerts.length}
              </span>
            )}
          </button>
          {bell.open && (
            <div className="pop right-0 top-12 w-[min(360px,calc(100vw-24px))] p-2">
              <p className="px-3 pt-2 pb-1 font-semibold">Perlu perhatian</p>
              {alerts.length === 0 ? (
                <p className="px-3 py-6 text-center muted text-[14px]">Semua aman. Tidak ada yang mendesak.</p>
              ) : (
                <ul className="max-h-[60vh] overflow-auto">
                  {alerts.map((a) => (
                    <li key={a.id}>
                      <Link to={a.to} onClick={() => bell.setOpen(false)} className="flex gap-3 px-3 py-2.5 rounded-[10px] hover:bg-[var(--color-leaf-50)]">
                        <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${TONE[a.tone]}`} aria-hidden="true" />
                        <span className="min-w-0">
                          <span className="block text-[14px] font-semibold">{a.title}</span>
                          <span className="block text-[13px] muted">{a.text}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
        <div className="relative" ref={user.ref}>
          <button
            type="button"
            className="w-9 h-9 rounded-full bg-[var(--brand)] text-white text-[13px] font-bold grid place-items-center hover:ring-4 hover:ring-[var(--color-leaf-100)] transition-shadow"
            aria-label="Menu akun"
            aria-expanded={user.open}
            onClick={() => user.setOpen((v) => !v)}
          >
            {initials}
          </button>
          {user.open && (
            <div className="pop right-0 top-12 w-64 p-2">
              <div className="px-3 py-2">
                <p className="font-semibold truncate">{session?.name}</p>
                <p className="text-[13px] muted truncate">{session?.email}</p>
              </div>
              <hr className="my-1 border-[var(--line)]" />
              {[
                { to: "/app/paket", label: "Paket layanan", icon: BadgeCheck },
                { to: "/app/pengaturan", label: "Pengaturan", icon: Settings },
              ].map((x) => (
                <Link key={x.to} to={x.to} onClick={() => user.setOpen(false)} className="flex items-center gap-2.5 px-3 py-2 rounded-[10px] hover:bg-[var(--color-leaf-50)] text-[14px]">
                  <x.icon size={16} /> {x.label}
                </Link>
              ))}
              <button
                type="button"
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[10px] hover:bg-[var(--danger-bg)] text-[14px] text-[var(--danger)]"
                onClick={async () => {
                  await signOut();
                  navigate("/masuk", { replace: true });
                }}
              >
                <LogOut size={16} /> Keluar
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
