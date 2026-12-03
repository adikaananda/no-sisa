import { useEffect, useLayoutEffect, useState } from "react";
import { setJSON, KEYS } from "../lib/storage";

const STEPS = [
  { sel: '[data-tour="nav-ringkasan"]', title: "Ringkasan harian", text: "Setiap pagi, mulai dari sini: penjualan kemarin, prediksi besok, dan tindakan yang paling berdampak hari ini." },
  { sel: '[data-tour="nav-kasir"]', title: "Kasir yang tahu isi dapur", text: "Setiap transaksi memotong stok sesuai resep. Menu yang menghabiskan bahan berisiko ditandai supaya bisa didorong ke pelanggan." },
  { sel: '[data-tour="nav-stok"]', title: "Stok bahan", text: "Lihat bahan yang menipis, yang akan kedaluwarsa, dan daftar belanja yang dihitung dari prediksi penjualan." },
  { sel: '[data-tour="nav-prediksi"]', title: "Prediksi porsi", text: "Rencana produksi besok dihitung dari pola penjualan Anda. Simpan rencananya, lalu kerugian dihitung otomatis keesokan hari." },
  { sel: '[data-tour="nav-sirkular"]', title: "Sisa yang tetap terjadi", text: "Timbang, catat, lalu salurkan ke bank pangan, peternak maggot, biogas, atau kompos. Sebagian mitra membeli per kg." },
  { sel: '[data-tour="search"]', title: "Cari apa saja", text: "Tekan Ctrl K untuk membuka halaman, bahan, atau perintah dengan cepat." },
];

export default function Tour({ open, onClose }) {
  const [i, setI] = useState(0);
  const [rect, setRect] = useState(null);
  const step = STEPS[i];

  useLayoutEffect(() => {
    if (!open) return;
    const measure = () => {
      const el = [...document.querySelectorAll(step.sel)].find((e) => e.offsetParent !== null);
      if (!el) {
        setRect(null);
        return;
      }
      el.scrollIntoView({ block: "nearest" });
      const r = el.getBoundingClientRect();
      setRect({ top: r.top - 6, left: r.left - 6, width: r.width + 12, height: r.height + 12 });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [open, step]);

  useEffect(() => {
    if (!open) return;
    setI(0);
    const onKey = (e) => e.key === "Escape" && finish();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function finish() {
    setJSON(KEYS.TOUR_DONE, true);
    onClose();
  }

  if (!open) return null;
  const vw = window.innerWidth;
  const cardLeft = rect ? Math.min(vw - 356, rect.left + rect.width + 14) : vw / 2 - 170;
  const cardTop = rect ? Math.max(16, Math.min(window.innerHeight - 240, rect.top)) : window.innerHeight / 2 - 100;
  const narrow = vw < 700 || (rect && rect.left + rect.width + 370 > vw);

  return (
    <>
      {rect ? <div className="tour-ring" style={rect} /> : <div className="fixed inset-0 z-[95] bg-[rgba(15,51,32,0.55)]" />}
      <div
        className="tour-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        style={narrow ? { left: 16, right: 16, bottom: 16, top: "auto", width: "auto" } : { left: cardLeft, top: cardTop }}
      >
        <p className="text-[12px] font-semibold muted tabular">
          {i + 1} dari {STEPS.length}
        </p>
        <h2 id="tour-title" className="mt-1 text-[18px] font-bold tracking-[-0.02em]">
          {step.title}
        </h2>
        <p className="mt-2 text-[14px] muted">{step.text}</p>
        <div className="mt-4 flex items-center gap-2">
          <button type="button" className="btn btn-quiet btn-sm" onClick={finish}>
            Lewati
          </button>
          <div className="ml-auto flex gap-2">
            {i > 0 && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setI(i - 1)}>
                Kembali
              </button>
            )}
            <button type="button" className="btn btn-sm" autoFocus onClick={() => (i === STEPS.length - 1 ? finish() : setI(i + 1))}>
              {i === STEPS.length - 1 ? "Selesai" : "Lanjut"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
