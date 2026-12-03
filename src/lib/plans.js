// Paket layanan No Sisa. Harga sengaja belum diisi (price: null) sampai tim menetapkan tarif.
// Untuk mengisi harga nanti: ubah `price` menjadi teks, mis. "Rp299.000 / bulan".

export const PLANS = [
  {
    id: "benih",
    name: "Benih",
    for: "Warung, kedai, dan dapur satu outlet yang mulai rapi",
    price: null,
    features: [
      "Kasir dengan potong stok otomatis dari resep",
      "Stok bahan, pembelian, dan stock opname",
      "Menu, resep, food cost, dan margin",
      "Catat sisa organik dan riwayat penyaluran",
      "Laporan omzet dan ekspor CSV",
    ],
  },
  {
    id: "tunas",
    name: "Tunas",
    for: "Restoran dan kafe yang ingin memangkas kerugian bahan",
    price: null,
    highlight: true,
    features: [
      "Semua di Benih",
      "Prediksi porsi 7 hari dan rencana produksi",
      "Analisis kerugian per menu dalam rupiah",
      "Menu dari bahan berisiko kedaluwarsa (AI)",
      "Penjemputan sisa oleh mitra pengolah, termasuk yang membeli per kg",
      "Impor penjualan dari POS lain",
    ],
  },
  {
    id: "rimbun",
    name: "Rimbun",
    for: "Katering, hotel, dan grup dengan volume besar",
    price: null,
    features: [
      "Semua di Tunas",
      "Sinkron cloud untuk banyak perangkat dan staf",
      "Pendampingan onboarding di lokasi dan pelatihan staf",
      "Integrasi data lewat endpoint REST",
      "Laporan dampak untuk ESG, CSR, dan audit",
      "Prioritas dukungan",
    ],
  },
];

export const PARTNER_PROGRAM = {
  name: "Program mitra pengolah",
  for: "Bank pangan, peternak maggot BSF, pengelola biogas, dan pengompos",
  features: ["Permintaan penjemputan terjadwal dari dapur terdekat", "Data berat dan jenis sisa sebelum berangkat", "Tanpa biaya keanggotaan"],
};

export const COMPARE = [
  ["Kasir dan struk", true, true, true],
  ["Potong stok otomatis dari resep", true, true, true],
  ["Stok, pembelian, opname", true, true, true],
  ["Food cost dan margin per menu", true, true, true],
  ["Catat sisa organik", true, true, true],
  ["Prediksi porsi dan rencana produksi", false, true, true],
  ["Analisis kerugian per menu", false, true, true],
  ["Menu dari bahan berisiko (AI)", false, true, true],
  ["Jaringan mitra dan jadwal penjemputan", false, true, true],
  ["Impor penjualan POS lain", false, true, true],
  ["Sinkron cloud multi perangkat", false, false, true],
  ["Pendampingan di lokasi", false, false, true],
  ["Laporan dampak ESG", false, false, true],
];

const SALES_WA = import.meta.env.VITE_SALES_WHATSAPP || "";
const SALES_EMAIL = import.meta.env.VITE_SALES_EMAIL || "halo@nosisa.id";
const LEAD_ENDPOINT = import.meta.env.VITE_LEAD_ENDPOINT || "";

/** Simpan permintaan paket. Dikirim ke endpoint formulir bila dikonfigurasi (Formspree, Web3Forms, dsb.). */
export async function submitLead(lead) {
  const entry = { ...lead, at: new Date().toISOString() };
  try {
    const all = JSON.parse(localStorage.getItem("ns:leads") || "[]");
    localStorage.setItem("ns:leads", JSON.stringify([...all, entry]));
  } catch {
    /* abaikan */
  }
  let delivered = false;
  if (LEAD_ENDPOINT) {
    try {
      const r = await fetch(LEAD_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(entry) });
      delivered = r.ok;
    } catch {
      delivered = false;
    }
  }
  return { delivered, entry };
}

export function leadMessage(l) {
  const plan = PLANS.find((p) => p.id === l.plan)?.name || l.plan;
  return `Halo tim No Sisa, saya ${l.name} dari ${l.business} (${l.city || "-"}). Saya tertarik paket ${plan} untuk ${l.outlets || 1} outlet. ${l.message || ""}`.trim();
}

export function contactLinks(l) {
  const msg = leadMessage(l);
  return {
    whatsapp: SALES_WA ? `https://wa.me/${SALES_WA.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}` : null,
    email: `mailto:${SALES_EMAIL}?subject=${encodeURIComponent(`Paket ${PLANS.find((p) => p.id === l.plan)?.name || ""} No Sisa`)}&body=${encodeURIComponent(msg)}`,
  };
}

export { SALES_EMAIL };
