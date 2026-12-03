// Mesin prediksi No Sisa (berjalan di perangkat, tanpa layanan luar).
// - Permintaan per menu: rata-rata tertimbang hari yang sama dalam 4 minggu terakhir,
//   dicampur rata-rata 7 hari terakhir. Rentang keyakinan dari simpangan baku.
// - Kebutuhan bahan: permintaan menu x resep (BOM).
// - Risiko kedaluwarsa: stok yang tidak akan terpakai sebelum tanggal kedaluwarsa.
import { isoDate, addDays, parseISODate, daysBetween } from "./format";
import { NUTRITION_100G } from "./templates";

export const LEAD_DAYS = 1; // waktu tunggu pemasok
export const TARGET_COVER_DAYS = 3; // stok ideal setelah belanja

/** { 'YYYY-MM-DD': { menuId: qty } } dari transaksi berstatus lunas */
export function dailySales(orders) {
  const out = {};
  for (const o of orders) {
    if (o.status !== "paid") continue;
    const d = isoDate(o.at);
    const day = (out[d] = out[d] || {});
    for (const l of o.lines) day[l.menuId] = (day[l.menuId] || 0) + l.qty;
  }
  return out;
}

export function dailyRevenue(orders) {
  const out = {};
  for (const o of orders) {
    if (o.status !== "paid") continue;
    const d = isoDate(o.at);
    out[d] = out[d] || { revenue: 0, count: 0 };
    out[d].revenue += o.total;
    out[d].count += 1;
  }
  return out;
}

const W = [0.4, 0.3, 0.2, 0.1];

/** Prediksi porsi satu menu pada tanggal tertentu, hanya memakai data sebelum tanggal itu. */
export function forecastMenuOn(sales, menuId, dateIso) {
  const date = parseISODate(dateIso);
  const same = [];
  for (let k = 1; k <= 4; k++) {
    const d = isoDate(addDays(date, -7 * k));
    if (sales[d]) same.push(sales[d][menuId] || 0);
  }
  const recent = [];
  for (let k = 1; k <= 7; k++) {
    const d = isoDate(addDays(date, -k));
    if (sales[d]) recent.push(sales[d][menuId] || 0);
  }
  if (!same.length && !recent.length) return null;
  let wsum = 0;
  let wtot = 0;
  same.forEach((v, i) => {
    wsum += v * W[i];
    wtot += W[i];
  });
  const sameAvg = wtot ? wsum / wtot : null;
  const recentAvg = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : null;
  const point = sameAvg === null ? recentAvg : recentAvg === null ? sameAvg : 0.7 * sameAvg + 0.3 * recentAvg;
  const sample = same.length >= 2 ? same : recent;
  const mean = sample.reduce((a, b) => a + b, 0) / sample.length;
  const sd = Math.sqrt(sample.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, sample.length - 1));
  return { point, lo: Math.max(0, point - sd), hi: point + sd, n: sample.length };
}

/** Prediksi n hari ke depan mulai dari `start` (default besok). */
export function forecastDays(orders, menus, { start = addDays(new Date(), 1), days = 7 } = {}) {
  const sales = dailySales(orders);
  const out = [];
  for (let i = 0; i < days; i++) {
    const d = isoDate(addDays(start, i));
    const perMenu = {};
    let total = 0;
    let lo = 0;
    let hi = 0;
    let has = false;
    for (const m of menus) {
      if (m.active === false) continue;
      const f = forecastMenuOn(sales, m.id, d);
      if (!f) continue;
      has = true;
      perMenu[m.id] = f;
      total += f.point;
      lo += f.lo;
      hi += f.hi;
    }
    out.push({ date: d, total: Math.round(total), lo: Math.round(lo), hi: Math.round(hi), perMenu, has });
  }
  return out;
}

/** Akurasi prediksi 7 hari terakhir (100 - MAPE) dibanding penjualan nyata. */
export function backtestAccuracy(orders, menus, days = 7) {
  const sales = dailySales(orders);
  let err = 0;
  let act = 0;
  for (let k = 1; k <= days; k++) {
    const d = isoDate(addDays(new Date(), -k));
    if (!sales[d]) continue;
    for (const m of menus) {
      const f = forecastMenuOn(sales, m.id, d);
      if (!f) continue;
      const a = sales[d][m.id] || 0;
      err += Math.abs(a - f.point);
      act += a;
    }
  }
  if (!act) return null;
  return Math.max(0, Math.round(100 - (err / act) * 100));
}

/** Kondisi tiap bahan: pemakaian harian, hari ketahanan, saran belanja, risiko kedaluwarsa. */
export function stockOutlook(inventory, menus, orders, now = new Date()) {
  const fc = forecastDays(orders, menus, { start: now, days: 7 });
  const byId = Object.fromEntries(menus.map((m) => [m.id, m]));
  const use = {};
  for (const day of fc) {
    for (const [menuId, f] of Object.entries(day.perMenu)) {
      for (const r of byId[menuId]?.recipe || []) use[r.itemId] = (use[r.itemId] || 0) + (r.qty * f.point) / fc.length;
    }
  }
  const items = inventory.map((it) => {
    const daily = use[it.id] || 0;
    const cover = daily > 0 ? it.qty / daily : Infinity;
    const toExpiry = it.expiresAt ? daysBetween(now, it.expiresAt) : null;
    const usable = toExpiry === null ? Infinity : daily * Math.max(0, toExpiry);
    const surplus = toExpiry === null ? 0 : Math.max(0, it.qty - usable);
    const reorder = daily > 0 ? Math.max(0, daily * (LEAD_DAYS + TARGET_COVER_DAYS) - it.qty) : Math.max(0, (it.par || 0) - it.qty);
    let status = "aman";
    if (it.qty <= 0) status = "habis";
    else if (daily > 0 && cover < 1.2) status = "kritis";
    else if ((daily > 0 && cover < 2.5) || (it.par && it.qty < it.par)) status = "menipis";
    const expiring = toExpiry !== null && toExpiry <= 2 && it.qty > 0;
    return {
      ...it,
      daily,
      cover,
      toExpiry,
      surplus: +surplus.toFixed(3),
      surplusValue: Math.round(surplus * (it.cost || 0)),
      reorder: +reorder.toFixed(2),
      reorderValue: Math.round(reorder * (it.cost || 0)),
      status,
      risk: surplus > 0 && (toExpiry ?? 99) <= 5 ? (toExpiry <= 1 ? "tinggi" : "sedang") : expiring ? "sedang" : "rendah",
    };
  });
  return { items, forecast: fc };
}

/** Menu yang paling banyak menghabiskan bahan berisiko, untuk didorong di kasir. */
export function rescueMenus(outlookItems, menus) {
  const risky = Object.fromEntries(outlookItems.filter((i) => i.surplus > 0).map((i) => [i.id, i]));
  return menus
    .filter((m) => m.active !== false)
    .map((m) => {
      const uses = (m.recipe || []).filter((r) => risky[r.itemId]);
      const value = uses.reduce((s, r) => s + Math.min(risky[r.itemId].surplus, r.qty * 20) * (risky[r.itemId].cost || 0), 0);
      return { menu: m, uses: uses.map((r) => risky[r.itemId]), value };
    })
    .filter((x) => x.uses.length)
    .sort((a, b) => b.value - a.value);
}

// ---------- Mesin menu lokal ----------
const LIBRARY = [
  { name: "Nasi goreng sayur", portion: { beras: 150, telur: 50, sayur: 60, minyak: 10 }, keys: { sayur: ["wortel", "kol", "sawi", "tauge", "kangkung", "tomat", "timun"] }, desc: "Nasi goreng dengan potongan sayur kecil; cocok untuk sisa sayur campuran." },
  { name: "Sup sayur bening", portion: { sayur: 180, ayam: 40 }, keys: { sayur: ["wortel", "kol", "sawi", "tomat"] }, desc: "Kaldu bening dengan sayur potong dadu; bahan layu masih bisa dipakai." },
  { name: "Orak-arik sayur telur", portion: { telur: 100, sayur: 80, minyak: 8 }, keys: { sayur: ["wortel", "kol", "tauge", "sawi", "tomat"] }, desc: "Lauk cepat dari telur dan sayur yang hampir kedaluwarsa." },
  { name: "Tumis tahu tempe kecap", portion: { tahu: 80, tempe: 60, minyak: 10 }, keys: {}, desc: "Lauk murah untuk menghabiskan tahu dan tempe yang umurnya pendek." },
  { name: "Bakwan sayur", portion: { tepung: 40, sayur: 70, minyak: 15 }, keys: { sayur: ["wortel", "kol", "tauge", "sawi"] }, desc: "Gorengan dari sayur sisa persiapan; laku sebagai camilan atau tambahan." },
  { name: "Ayam suwir pedas", portion: { ayam: 90, cabai: 0, minyak: 8 }, keys: { ayam: ["ayam"] }, desc: "Ayam dimasak lalu disuwir; tahan lebih lama dan bisa jadi isian nasi box." },
  { name: "Pepes ikan kemangi", portion: { ikan: 120 }, keys: { ikan: ["ikan"] }, desc: "Ikan dibumbui dan dikukus dalam daun; menghabiskan ikan sebelum kualitasnya turun." },
  { name: "Lodeh sayur campur", portion: { santan: 60, sayur: 150 }, keys: { sayur: ["wortel", "kol", "sawi", "kangkung"] }, desc: "Kuah santan untuk berbagai sayur sekaligus." },
  { name: "Pisang goreng madu", portion: { buah: 120, tepung: 30, minyak: 12 }, keys: { buah: ["pisang"] }, desc: "Pisang yang mulai matang sempurna paling enak digoreng." },
  { name: "Smoothie buah", portion: { buah: 180, susu: 100 }, keys: { buah: ["jeruk", "pisang"] }, desc: "Minuman dari buah dan susu yang mendekati batas pakai." },
  { name: "French toast", portion: { roti: 60, telur: 50, susu: 50 }, keys: { roti: ["roti"] }, desc: "Roti tawar yang mulai kering justru pas untuk french toast." },
  { name: "Mie goreng sayur", portion: { mie: 100, sayur: 70, minyak: 10 }, keys: { sayur: ["sawi", "kol", "wortel", "tauge"] }, desc: "Mie dengan sayur yang sedang menumpuk." },
];

const NUT_KEY = (name) => {
  const n = name.toLowerCase();
  if (/beras|nasi/.test(n)) return "beras";
  if (/ayam/.test(n)) return "ayam";
  if (/ikan|tongkol/.test(n)) return "ikan";
  if (/telur/.test(n)) return "telur";
  if (/tahu/.test(n)) return "tahu";
  if (/tempe/.test(n)) return "tempe";
  if (/santan/.test(n)) return "santan";
  if (/mie/.test(n)) return "mie";
  if (/minyak/.test(n)) return "minyak";
  if (/kacang/.test(n)) return "kacang";
  if (/susu/.test(n)) return "susu";
  if (/roti/.test(n)) return "roti";
  if (/tepung/.test(n)) return "tepung";
  if (/pisang|jeruk|apel|mangga|buah/.test(n)) return "buah";
  if (/sayur|wortel|kol|sawi|kangkung|tomat|timun|tauge|bayam|brokoli/.test(n)) return "sayur";
  return "lainnya";
};

function findItem(inventory, role, keys) {
  const words = keys[role] || [role];
  const cands = inventory.filter((i) => i.qty > 0 && words.some((w) => i.name.toLowerCase().includes(w)));
  return cands.sort((a, b) => (b.surplus || 0) - (a.surplus || 0) || (a.toExpiry ?? 99) - (b.toExpiry ?? 99));
}

/**
 * Susun rekomendasi menu dari stok. Output sama bentuknya dengan hasil Gemini
 * (menus[], procurement_tip) supaya UI tidak peduli mesin mana yang dipakai.
 */
export function localMenuPlan({ outlookItems, ownMenus, portions = 40, restrictToOwn = false }) {
  const risky = outlookItems.filter((i) => i.surplus > 0 || (i.toExpiry !== null && i.toExpiry <= 2 && i.qty > 0));
  const riskyIds = new Set(risky.map((i) => i.id));
  const recs = [];

  // 1) Menu sendiri yang memakai bahan berisiko
  for (const x of rescueMenus(outlookItems, ownMenus).slice(0, restrictToOwn ? 3 : 2)) {
    const invMap = Object.fromEntries(outlookItems.map((i) => [i.id, i]));
    let kcal = 0, p = 0, c = 0, f = 0;
    for (const r of x.menu.recipe) {
      const it = invMap[r.itemId];
      if (!it) continue;
      const grams = it.unit === "kg" || it.unit === "L" ? r.qty * 1000 : it.unit === "butir" ? r.qty * 55 : it.unit === "pcs" ? r.qty * 50 : r.qty * 100;
      const n = NUTRITION_100G[NUT_KEY(it.name)];
      kcal += (n[0] * grams) / 100;
      p += (n[1] * grams) / 100;
      c += (n[2] * grams) / 100;
      f += (n[3] * grams) / 100;
    }
    recs.push({
      name: x.menu.name,
      description: `Menu Anda sendiri. Dorong di kasir hari ini untuk menghabiskan ${x.uses.map((u) => u.name.toLowerCase()).join(", ")}.`,
      main_ingredients: x.menu.recipe.map((r) => invMap[r.itemId]?.name).filter(Boolean),
      uses_expiring_stock: true,
      portions,
      nutrition: { calories_kcal: Math.round(kcal), protein_g: Math.round(p), carbs_g: Math.round(c), fat_g: Math.round(f) },
      waste_reduction_note: `Menyelamatkan bahan senilai sekitar Rp${Math.round(x.uses.reduce((s, u) => s + u.surplusValue, 0)).toLocaleString("id-ID")} yang berisiko terbuang.`,
      own_menu_id: x.menu.id,
    });
  }

  // 2) Resep pustaka yang cocok dengan bahan berisiko
  if (!restrictToOwn) {
    const scored = LIBRARY.map((rec) => {
      let have = 0;
      let rescue = 0;
      const used = [];
      for (const role of Object.keys(rec.portion)) {
        const found = findItem(outlookItems, role, rec.keys);
        if (found.length) {
          have++;
          used.push(found[0]);
          if (riskyIds.has(found[0].id)) rescue += found[0].surplusValue + 1;
        }
      }
      const total = Object.keys(rec.portion).length;
      return { rec, coverage: have / total, rescue, used };
    })
      .filter((s) => s.coverage >= 0.6 && s.rescue > 0)
      .sort((a, b) => b.rescue - a.rescue || b.coverage - a.coverage);

    for (const s of scored) {
      if (recs.length >= 4) break;
      if (recs.some((r) => r.name === s.rec.name)) continue;
      let kcal = 0, p = 0, c = 0, f = 0;
      for (const [role, g] of Object.entries(s.rec.portion)) {
        const n = NUTRITION_100G[role] || NUTRITION_100G[NUT_KEY(role)] || NUTRITION_100G.lainnya;
        kcal += (n[0] * g) / 100;
        p += (n[1] * g) / 100;
        c += (n[2] * g) / 100;
        f += (n[3] * g) / 100;
      }
      const rescued = s.used.filter((u) => riskyIds.has(u.id));
      recs.push({
        name: s.rec.name,
        description: s.rec.desc,
        main_ingredients: s.used.map((u) => u.name),
        uses_expiring_stock: rescued.length > 0,
        portions,
        nutrition: { calories_kcal: Math.round(kcal), protein_g: Math.round(p), carbs_g: Math.round(c), fat_g: Math.round(f) },
        waste_reduction_note: rescued.length
          ? `Memakai ${rescued.map((u) => u.name.toLowerCase()).join(", ")} sebelum kedaluwarsa.`
          : "Memakai stok yang tersedia tanpa belanja tambahan.",
      });
    }
  }

  const over = outlookItems.filter((i) => i.cover > 6 && i.daily > 0).sort((a, b) => b.cover - a.cover).slice(0, 2);
  return {
    menus: recs,
    procurement_tip: over.length
      ? `Tahan pembelian ${over.map((o) => o.name.toLowerCase()).join(" dan ")} minggu ini; stoknya cukup untuk lebih dari ${Math.floor(over[0].cover)} hari.`
      : risky.length
        ? "Belanja harian dalam jumlah kecil untuk bahan berumur pendek sampai stok berisiko habis."
        : "Tidak ada bahan yang berlebih. Pertahankan pola belanja saat ini.",
  };
}

/** Ringkasan harian berbahasa biasa untuk dasbor. */
export function dailyBrief({ outlook, menus, orders }) {
  const lines = [];
  const crit = outlook.items.filter((i) => i.status === "kritis" || i.status === "habis");
  const risky = outlook.items.filter((i) => i.surplus > 0).sort((a, b) => b.surplusValue - a.surplusValue);
  const rescue = rescueMenus(outlook.items, menus);
  const tomorrow = outlook.forecast[1];
  if (tomorrow?.has) lines.push({ tone: "info", text: `Besok diperkirakan ${tomorrow.total} porsi (rentang ${tomorrow.lo} sampai ${tomorrow.hi}). Siapkan produksi sesuai rencana di halaman Prediksi.`, to: "/app/prediksi" });
  if (risky.length) {
    const v = risky.reduce((s, i) => s + i.surplusValue, 0);
    lines.push({ tone: "warn", text: `${risky.length} bahan senilai Rp${v.toLocaleString("id-ID")} tidak akan terpakai sebelum kedaluwarsa. ${rescue[0] ? `Dorong "${rescue[0].menu.name}" di kasir.` : "Susun menu khusus dari bahan ini."}`, to: "/app/menu?tab=ai" });
  }
  if (crit.length) lines.push({ tone: "danger", text: `${crit.map((i) => i.name).slice(0, 3).join(", ")}${crit.length > 3 ? ` dan ${crit.length - 3} lainnya` : ""} cukup untuk kurang dari sehari. Masukkan ke daftar belanja.`, to: "/app/stok?filter=belanja" });
  if (!orders.length) lines.push({ tone: "info", text: "Belum ada transaksi. Buka Kasir untuk mencatat penjualan pertama, atau impor penjualan dari POS lain di Pengaturan.", to: "/app/kasir" });
  if (!lines.length) lines.push({ tone: "ok", text: "Stok seimbang dengan prediksi penjualan. Tidak ada tindakan mendesak hari ini.", to: "/app/stok" });
  return lines;
}
