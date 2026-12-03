// Integrasi penjualan dan analisis kerugian.
// Sumber penjualan: (1) Kasir No Sisa, (2) impor CSV dari POS lain, (3) endpoint REST milik Anda.
import { dailySales, forecastMenuOn } from "./forecast";
import { recipeCost, itemMap } from "./data";
import { isoDate } from "./format";

export const POS_PROVIDERS = [
  { id: "csv", label: "Impor CSV (Moka, Pawoon, Olsera, ESB, majoo, dan lainnya)" },
  { id: "custom", label: "Endpoint REST milik Anda" },
];

// Dipakai bila menu belum punya resep dengan harga bahan
export const FOOD_COST_RATIO = 0.35;

/**
 * Ambil penjualan dari endpoint REST. Respons yang diharapkan: array
 * [{ menu, qty, price?, date? }] atau { records: [...] }.
 */
export async function fetchCustomPOSSales({ endpoint, apiKey }) {
  if (!endpoint) throw new Error("URL endpoint belum diisi.");
  if (!/^https:\/\//.test(endpoint)) throw new Error("Endpoint harus memakai https://");
  const res = await fetch(endpoint, { headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : undefined });
  if (!res.ok) throw new Error(`Endpoint mengembalikan status ${res.status}.`);
  const data = await res.json();
  const list = Array.isArray(data) ? data : data.records || data.sales || [];
  if (!Array.isArray(list) || !list.length) throw new Error("Format respons tidak sesuai atau kosong.");
  return list.map((r) => ({
    menu: r.menu || r.item_name || r.name,
    qtySold: Number(r.qtySold ?? r.qty ?? r.quantity ?? 0),
    price: Number(r.price ?? 0) || undefined,
    date: r.date || isoDate(),
  }));
}

function splitCSVLine(line, sep) {
  const out = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (q && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else q = !q;
    } else if (ch === sep && !q) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

/** Parse CSV ekspor POS. Kolom: menu, qty (wajib), price, date (opsional). Pemisah koma atau titik koma. */
export function parseSalesCSV(text) {
  const lines = text.replace(/^﻿/, "").trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) throw new Error("File CSV kosong atau tidak punya baris data.");
  const sep = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ";" : ",";
  const header = splitCSVLine(lines[0], sep).map((h) => h.toLowerCase());
  const find = (names) => header.findIndex((h) => names.includes(h));
  const idx = {
    menu: find(["menu", "item", "item_name", "nama menu", "produk", "product"]),
    qty: find(["qty", "qtysold", "quantity", "jumlah", "terjual"]),
    price: find(["price", "harga"]),
    date: find(["date", "tanggal"]),
  };
  if (idx.menu === -1 || idx.qty === -1) throw new Error("CSV wajib punya kolom 'menu' dan 'qty'.");
  return lines.slice(1).map((line) => {
    const c = splitCSVLine(line, sep);
    return {
      menu: c[idx.menu],
      qtySold: Number(String(c[idx.qty]).replace(",", ".")) || 0,
      price: idx.price !== -1 ? Number(String(c[idx.price]).replace(/[^\d]/g, "")) || undefined : undefined,
      date: idx.date !== -1 ? c[idx.date] : isoDate(),
    };
  });
}

/** Rencana produksi untuk satu tanggal: yang disimpan, atau prediksi bila belum ada. */
export function productionPlanFor(dateIso, { plans, orders, menus }) {
  if (plans?.[dateIso]) return { plan: plans[dateIso], saved: true };
  const sales = dailySales(orders);
  const plan = {};
  for (const m of menus) {
    const f = forecastMenuOn(sales, m.id, dateIso);
    if (f) plan[m.id] = Math.round(f.point);
  }
  return { plan, saved: false };
}

/**
 * Kerugian satu hari: porsi disiapkan (rencana produksi) dibanding terjual di kasir.
 * Porsi berlebih x biaya bahan per porsi = kerugian bahan.
 */
export function computeLoss({ date, orders, menus, inventory, plans }) {
  const sales = dailySales(orders)[date] || {};
  const { plan, saved } = productionPlanFor(date, { plans, orders, menus });
  const inv = itemMap(inventory);
  const perMenu = menus
    .filter((m) => plan[m.id] !== undefined || sales[m.id])
    .map((m) => {
      const prepared = plan[m.id] ?? 0;
      const sold = sales[m.id] ?? 0;
      const deviation = prepared > 0 ? ((sold - prepared) / prepared) * 100 : 0;
      const unitCost = recipeCost(m, inv) || m.price * FOOD_COST_RATIO;
      const excess = Math.max(0, prepared - sold);
      const short = Math.max(0, sold - prepared);
      let cause = "Sesuai rencana";
      if (deviation <= -10) cause = "Produksi berlebih";
      else if (deviation >= 10) cause = "Permintaan melebihi rencana";
      return {
        menu: m.name,
        menuId: m.id,
        prepared,
        sold,
        deviationPct: Math.round(deviation),
        cause,
        excess,
        short,
        unitCost: Math.round(unitCost),
        loss: Math.round(excess * unitCost),
        wastedIngredients: (m.recipe || [])
          .map((r) => ({ ingredient: inv[r.itemId]?.name || "Bahan", qty: +(r.qty * excess).toFixed(2), unit: inv[r.itemId]?.unit || "" }))
          .filter((x) => x.qty > 0),
      };
    });
  const totalLoss = perMenu.reduce((s, m) => s + m.loss, 0);
  const totalPrepared = perMenu.reduce((s, m) => s + m.prepared, 0);
  const totalSold = perMenu.reduce((s, m) => s + m.sold, 0);
  const accuracy = totalPrepared ? Math.max(0, Math.round(100 - (perMenu.reduce((s, m) => s + Math.abs(m.sold - m.prepared), 0) / totalPrepared) * 100)) : null;
  const counts = perMenu.reduce((acc, m) => ((acc[m.cause] = (acc[m.cause] || 0) + 1), acc), {});
  const causeDistribution = Object.entries(counts).map(([name, n]) => ({ name, value: Math.round((n / (perMenu.length || 1)) * 100) }));
  const worst = perMenu.slice().sort((a, b) => b.loss - a.loss)[0];
  return { perMenu, totalLoss, totalPrepared, totalSold, accuracy, causeDistribution, worst, planSaved: saved };
}
