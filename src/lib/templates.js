// Template dapur untuk onboarding. Mengisi bahan, menu + resep (BOM), dan
// riwayat penjualan 4 minggu agar prediksi dan laporan langsung berjalan.
// Semua bisa dihapus dari Pengaturan > Data.
import { isoDate, addDays } from "./format";

// shelf: umur simpan (hari) dari pembelian terakhir, dipakai untuk tanggal kedaluwarsa awal
const ITEMS = {
  beras: { name: "Beras", category: "Pokok", unit: "kg", cost: 14000, shelf: 120 },
  ayam: { name: "Ayam fillet", category: "Protein", unit: "kg", cost: 52000, shelf: 3 },
  ayam_utuh: { name: "Ayam potong", category: "Protein", unit: "kg", cost: 38000, shelf: 3 },
  telur: { name: "Telur", category: "Protein", unit: "butir", cost: 2200, shelf: 18 },
  tahu: { name: "Tahu", category: "Protein", unit: "pcs", cost: 1500, shelf: 3 },
  tempe: { name: "Tempe", category: "Protein", unit: "pcs", cost: 6000, shelf: 3 },
  ikan: { name: "Ikan tongkol", category: "Protein", unit: "kg", cost: 45000, shelf: 2 },
  kangkung: { name: "Kangkung", category: "Sayur", unit: "ikat", cost: 4000, shelf: 2 },
  sawi: { name: "Sawi hijau", category: "Sayur", unit: "kg", cost: 15000, shelf: 3 },
  kol: { name: "Kol", category: "Sayur", unit: "kg", cost: 9000, shelf: 7 },
  wortel: { name: "Wortel", category: "Sayur", unit: "kg", cost: 14000, shelf: 10 },
  tomat: { name: "Tomat", category: "Sayur", unit: "kg", cost: 16000, shelf: 5 },
  timun: { name: "Timun", category: "Sayur", unit: "kg", cost: 10000, shelf: 5 },
  tauge: { name: "Tauge", category: "Sayur", unit: "kg", cost: 12000, shelf: 2 },
  bawang_merah: { name: "Bawang merah", category: "Bumbu", unit: "kg", cost: 42000, shelf: 21 },
  bawang_putih: { name: "Bawang putih", category: "Bumbu", unit: "kg", cost: 38000, shelf: 30 },
  cabai: { name: "Cabai merah", category: "Bumbu", unit: "kg", cost: 55000, shelf: 6 },
  santan: { name: "Santan", category: "Bumbu", unit: "L", cost: 28000, shelf: 2 },
  minyak: { name: "Minyak goreng", category: "Pokok", unit: "L", cost: 18000, shelf: 180 },
  mie: { name: "Mie telur", category: "Pokok", unit: "kg", cost: 26000, shelf: 60 },
  kacang: { name: "Kacang tanah", category: "Bumbu", unit: "kg", cost: 32000, shelf: 60 },
  lontong: { name: "Lontong", category: "Pokok", unit: "pcs", cost: 3000, shelf: 2 },
  kopi: { name: "Biji kopi", category: "Minuman", unit: "kg", cost: 180000, shelf: 60 },
  susu: { name: "Susu segar", category: "Minuman", unit: "L", cost: 21000, shelf: 5 },
  gula_aren: { name: "Gula aren cair", category: "Minuman", unit: "L", cost: 45000, shelf: 45 },
  teh: { name: "Teh tubruk", category: "Minuman", unit: "kg", cost: 60000, shelf: 180 },
  jeruk: { name: "Jeruk peras", category: "Buah", unit: "kg", cost: 22000, shelf: 7 },
  pisang: { name: "Pisang kepok", category: "Buah", unit: "kg", cost: 18000, shelf: 4 },
  roti: { name: "Roti tawar", category: "Pokok", unit: "pcs", cost: 1200, shelf: 4 },
  tepung: { name: "Tepung terigu", category: "Pokok", unit: "kg", cost: 12000, shelf: 120 },
  mentega: { name: "Mentega", category: "Pokok", unit: "kg", cost: 70000, shelf: 30 },
  coklat: { name: "Cokelat bubuk", category: "Minuman", unit: "kg", cost: 95000, shelf: 120 },
};

const MENUS = {
  nasi_goreng: { name: "Nasi goreng kampung", category: "Makanan", price: 25000, base: 34, recipe: { beras: 0.12, telur: 1, ayam: 0.05, bawang_merah: 0.01, cabai: 0.006, minyak: 0.02 } },
  ayam_bakar: { name: "Ayam bakar madu", category: "Makanan", price: 32000, base: 26, recipe: { beras: 0.1, ayam_utuh: 0.22, bawang_putih: 0.008, timun: 0.03, tomat: 0.02 } },
  gado_gado: { name: "Gado-gado", category: "Makanan", price: 22000, base: 18, recipe: { kangkung: 0.2, kol: 0.05, tauge: 0.05, tahu: 1, tempe: 0.25, kacang: 0.05, lontong: 1, telur: 0.5 } },
  sayur_lodeh: { name: "Sayur lodeh", category: "Makanan", price: 18000, base: 15, recipe: { santan: 0.08, kol: 0.06, wortel: 0.04, tahu: 1, tempe: 0.2, bawang_merah: 0.008 } },
  mie_goreng: { name: "Mie goreng jawa", category: "Makanan", price: 23000, base: 22, recipe: { mie: 0.11, sawi: 0.05, ayam: 0.04, telur: 1, bawang_putih: 0.006, minyak: 0.02 } },
  ikan_balado: { name: "Ikan tongkol balado", category: "Makanan", price: 27000, base: 14, recipe: { beras: 0.1, ikan: 0.15, cabai: 0.02, tomat: 0.03, bawang_merah: 0.01 } },
  cah_kangkung: { name: "Cah kangkung", category: "Makanan", price: 15000, base: 20, recipe: { kangkung: 0.5, bawang_putih: 0.008, cabai: 0.005, minyak: 0.015 } },
  es_jeruk: { name: "Es jeruk", category: "Minuman", price: 10000, base: 30, recipe: { jeruk: 0.18 } },
  es_teh: { name: "Es teh manis", category: "Minuman", price: 6000, base: 46, recipe: { teh: 0.006 } },
  pisang_goreng: { name: "Pisang goreng", category: "Camilan", price: 12000, base: 16, recipe: { pisang: 0.2, tepung: 0.04, minyak: 0.03 } },
  kopi_susu: { name: "Kopi susu aren", category: "Minuman", price: 22000, base: 52, recipe: { kopi: 0.018, susu: 0.15, gula_aren: 0.025 } },
  americano: { name: "Americano", category: "Minuman", price: 20000, base: 24, recipe: { kopi: 0.018 } },
  cokelat: { name: "Cokelat panas", category: "Minuman", price: 24000, base: 14, recipe: { coklat: 0.025, susu: 0.2 } },
  roti_bakar: { name: "Roti bakar mentega", category: "Camilan", price: 18000, base: 20, recipe: { roti: 2, mentega: 0.015, susu: 0.03 } },
  nasi_box: { name: "Nasi box ayam", category: "Paket", price: 30000, base: 85, recipe: { beras: 0.13, ayam_utuh: 0.18, sawi: 0.05, tahu: 1, cabai: 0.005, minyak: 0.02 } },
  nasi_box_ikan: { name: "Nasi box ikan", category: "Paket", price: 28000, base: 48, recipe: { beras: 0.13, ikan: 0.12, kangkung: 0.15, tempe: 0.2, cabai: 0.006 } },
  snack_box: { name: "Snack box", category: "Paket", price: 15000, base: 60, recipe: { pisang: 0.1, tepung: 0.05, roti: 1, telur: 0.5 } },
};

export const TEMPLATES = {
  restoran: {
    label: "Restoran & warung makan",
    blurb: "Nasi, lauk, sayur, minuman. Pola ramai makan siang dan akhir pekan.",
    menus: ["nasi_goreng", "ayam_bakar", "gado_gado", "sayur_lodeh", "mie_goreng", "ikan_balado", "cah_kangkung", "es_jeruk", "es_teh", "pisang_goreng"],
    weekday: [1.25, 0.85, 0.9, 0.9, 1.0, 1.15, 1.35], // Min..Sab
  },
  kafe: {
    label: "Kafe & kedai kopi",
    blurb: "Kopi susu, minuman, roti dan camilan. Puncak sore dan akhir pekan.",
    menus: ["kopi_susu", "americano", "cokelat", "es_teh", "roti_bakar", "pisang_goreng", "es_jeruk", "mie_goreng"],
    weekday: [1.4, 0.8, 0.85, 0.9, 0.95, 1.2, 1.5],
  },
  katering: {
    label: "Katering & cloud kitchen",
    blurb: "Nasi box dan snack box pesanan. Volume besar di hari kerja.",
    menus: ["nasi_box", "nasi_box_ikan", "snack_box", "sayur_lodeh", "ayam_bakar", "es_teh"],
    weekday: [0.45, 1.15, 1.1, 1.1, 1.15, 1.25, 0.7],
  },
};

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Bangun isi workspace dari template. */
export function buildTemplate(kind, { now = new Date(), seed = 42 } = {}) {
  const t = TEMPLATES[kind] || TEMPLATES.restoran;
  const rand = rng(seed);
  const today = isoDate(now);

  const menus = t.menus.map((key) => {
    const m = MENUS[key];
    return {
      id: `m_${key}`,
      name: m.name,
      category: m.category,
      price: m.price,
      active: true,
      recipe: Object.entries(m.recipe).map(([itemKey, qty]) => ({ itemId: `i_${itemKey}`, qty })),
      _base: m.base,
    };
  });

  // Pemakaian harian rata-rata per bahan (untuk menentukan stok awal yang realistis)
  const avgWeek = t.weekday.reduce((a, b) => a + b, 0) / 7;
  const usage = {};
  for (const m of menus) {
    for (const r of m.recipe) usage[r.itemId] = (usage[r.itemId] || 0) + r.qty * m._base * avgWeek;
  }

  const itemKeys = Object.keys(usage).map((id) => id.slice(2));
  const riskPick = new Set(itemKeys.filter((k) => ITEMS[k].shelf <= 5).slice(0, 4));
  const lowPick = new Set(itemKeys.filter((k) => !riskPick.has(k)).slice(2, 4));

  const inventory = itemKeys.map((key) => {
    const it = ITEMS[key];
    const daily = usage[`i_${key}`];
    let coverDays = 3 + rand() * 4;
    if (riskPick.has(key)) coverDays = 4 + rand() * 2; // stok lebih banyak dari yang terpakai sebelum kedaluwarsa
    if (lowPick.has(key)) coverDays = 0.6 + rand() * 0.6;
    const roundTo = it.unit === "pcs" || it.unit === "butir" || it.unit === "ikat" ? 1 : 0.1;
    const qty = Math.max(roundTo, Math.round((daily * coverDays) / roundTo) * roundTo);
    const expDays = riskPick.has(key) ? 1 + Math.floor(rand() * 2) : Math.min(it.shelf, Math.max(2, Math.round(it.shelf * (0.4 + rand() * 0.5))));
    return {
      id: `i_${key}`,
      name: it.name,
      category: it.category,
      unit: it.unit,
      qty: +qty.toFixed(2),
      par: +(Math.max(roundTo, daily * 2)).toFixed(2),
      cost: it.cost,
      expiresAt: isoDate(addDays(now, expDays)),
      updatedAt: now.toISOString(),
    };
  });

  // Riwayat 28 hari: transaksi per jam buka 10.00 sampai 21.00
  const orders = [];
  const plans = {};
  let seq = 0;
  for (let d = 28; d >= 1; d--) {
    const day = addDays(now, -d);
    const dayIso = isoDate(day);
    const wf = t.weekday[day.getDay()];
    const plan = {};
    const sold = {};
    for (const m of menus) {
      const noise = 0.75 + rand() * 0.5;
      sold[m.id] = Math.max(0, Math.round(m._base * wf * noise));
      // Rencana produksi lama: cenderung berlebih 8 sampai 25%
      plan[m.id] = Math.round(m._base * wf * (1.08 + rand() * 0.17));
    }
    plans[dayIso] = plan;
    // Pecah penjualan harian menjadi transaksi
    const pool = [];
    for (const m of menus) for (let i = 0; i < sold[m.id]; i++) pool.push(m);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    let n = 0;
    while (pool.length) {
      const size = 1 + Math.floor(rand() * 4);
      const linesMap = {};
      for (let k = 0; k < size && pool.length; k++) {
        const m = pool.pop();
        linesMap[m.id] = linesMap[m.id] || { menuId: m.id, name: m.name, price: m.price, qty: 0 };
        linesMap[m.id].qty++;
      }
      const lines = Object.values(linesMap);
      const total = lines.reduce((s, l) => s + l.price * l.qty, 0);
      const hour = 10 + Math.floor(rand() * 11);
      const at = new Date(day);
      at.setHours(hour, Math.floor(rand() * 60), 0, 0);
      n++;
      seq++;
      const r = rand();
      orders.push({
        id: `o_${dayIso}_${n}`,
        no: `${dayIso.slice(2).replace(/-/g, "")}-${String(n).padStart(3, "0")}`,
        at: at.toISOString(),
        lines,
        subtotal: total,
        discount: 0,
        tax: 0,
        service: 0,
        total,
        method: r < 0.45 ? "tunai" : r < 0.85 ? "qris" : r < 0.95 ? "transfer" : "kartu",
        paid: total,
        change: 0,
        cashier: "Kasir 1",
        source: "kasir",
        status: "paid",
      });
    }
  }
  orders.sort((a, b) => a.at.localeCompare(b.at));

  for (const m of menus) delete m._base;
  return { inventory, menus, orders, plans, today, seq };
}

/** Kamus kecil gizi per 100 g (perkiraan umum), dipakai mesin menu lokal. */
export const NUTRITION_100G = {
  beras: [130, 2.7, 28, 0.3], // kkal, protein, karbo, lemak (nasi matang)
  ayam: [165, 31, 0, 3.6],
  ikan: [132, 28, 0, 1],
  telur: [155, 13, 1.1, 11],
  tahu: [76, 8, 1.9, 4.8],
  tempe: [193, 19, 9, 11],
  sayur: [25, 2, 4, 0.3],
  santan: [230, 2.3, 6, 24],
  mie: [138, 4.5, 25, 2],
  minyak: [884, 0, 0, 100],
  kacang: [567, 26, 16, 49],
  buah: [60, 0.8, 15, 0.2],
  susu: [61, 3.2, 4.8, 3.3],
  roti: [265, 9, 49, 3.2],
  tepung: [364, 10, 76, 1],
  lainnya: [80, 2, 12, 2],
};
