import { useEffect, useMemo, useRef, useState } from "react";
import { Search, Package, CornerDownLeft } from "lucide-react";
import { navigate } from "../lib/router";
import { ALL_LINKS } from "./Sidebar";
import { useInventory, useMenus } from "../lib/data";

const ACTIONS = [
  { label: "Transaksi baru di kasir", to: "/app/kasir", kw: "jual bayar order pos" },
  { label: "Tambah bahan baru", to: "/app/stok?new=1", kw: "stok inventori" },
  { label: "Catat pembelian bahan", to: "/app/stok?receive=1", kw: "belanja terima barang" },
  { label: "Tambah menu dan resep", to: "/app/menu?new=1", kw: "resep bom" },
  { label: "Susun menu dari bahan berisiko", to: "/app/menu?tab=ai", kw: "ai rekomendasi kedaluwarsa" },
  { label: "Daftar belanja hari ini", to: "/app/stok?filter=belanja", kw: "restock beli" },
  { label: "Catat sisa organik", to: "/app/sirkular/catat", kw: "limbah food waste timbang" },
  { label: "Ajukan penjemputan sisa", to: "/app/sirkular/mitra", kw: "pickup mitra maggot kompos" },
  { label: "Unduh laporan penjualan", to: "/app/laporan", kw: "export csv" },
];

export default function CommandPalette({ open, onClose }) {
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const input = useRef(null);
  const inventory = useInventory();
  const menus = useMenus();

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    const pages = ALL_LINKS.map((l) => ({ label: l.label, to: l.to, kind: "Halaman" }));
    const acts = ACTIONS.map((a) => ({ ...a, kind: "Perintah" }));
    const items = inventory.map((it) => ({ label: `${it.name} (${it.qty} ${it.unit})`, to: `/app/stok?q=${encodeURIComponent(it.name)}`, kind: "Bahan" }));
    const ms = menus.map((m) => ({ label: m.name, to: `/app/menu?q=${encodeURIComponent(m.name)}`, kind: "Menu" }));
    const all = [...acts, ...pages, ...items, ...ms];
    if (!s) return [...acts.slice(0, 5), ...pages.slice(0, 6)];
    return all.filter((r) => `${r.label} ${r.kw || ""}`.toLowerCase().includes(s)).slice(0, 12);
  }, [q, inventory, menus]);

  useEffect(() => {
    if (open) {
      setQ("");
      setI(0);
      setTimeout(() => input.current?.focus(), 10);
    }
  }, [open]);

  if (!open) return null;

  function go(r) {
    onClose();
    navigate(r.to);
  }

  return (
    <div className="modal-scrim !place-items-start pt-[12vh]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal !max-w-[600px] !rounded-[18px]" role="dialog" aria-modal="true" aria-label="Palet perintah">
        <div className="flex items-center gap-3 px-4 h-14 border-b border-[var(--line)]">
          <Search size={18} className="muted" aria-hidden="true" />
          <input
            ref={input}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setI(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setI((x) => Math.min(results.length - 1, x + 1));
              }
              if (e.key === "ArrowUp") {
                e.preventDefault();
                setI((x) => Math.max(0, x - 1));
              }
              if (e.key === "Enter" && results[i]) go(results[i]);
            }}
            className="flex-1 bg-transparent outline-none text-[16px]"
            placeholder="Ketik nama halaman, bahan, menu, atau perintah"
            aria-label="Cari"
            role="combobox"
            aria-expanded="true"
            aria-controls="cmd-list"
          />
          <span className="kbd">Esc</span>
        </div>
        <ul id="cmd-list" className="cmd-list max-h-[50vh] overflow-auto p-2" role="listbox">
          {results.length === 0 && <li className="px-3 py-8 text-center muted">Tidak ada yang cocok dengan “{q}”.</li>}
          {results.map((r, k) => (
            <li key={`${r.kind}-${r.to}-${r.label}`}>
              <button
                type="button"
                role="option"
                aria-selected={k === i}
                onMouseEnter={() => setI(k)}
                onClick={() => go(r)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-left text-[14.5px]"
              >
                {r.kind === "Bahan" ? <Package size={16} className="muted" /> : <CornerDownLeft size={16} className="muted" />}
                <span className="flex-1 truncate">{r.label}</span>
                <span className="text-[12px] muted">{r.kind}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
