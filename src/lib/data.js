// Domain data operasional: bahan, menu + resep, transaksi kasir, mutasi stok.
import { useSyncExternalStore } from "react";
import { getJSON, setJSON, subscribe, KEYS, listKeys, removeKey } from "./storage";
import { uid } from "./auth";
import { isoDate } from "./format";
import { buildTemplate } from "./templates";
import { createWasteRecord, createPickup, transitionPickup, confirmPayment, PARTNER_DIRECTORY } from "./circularRecovery";

const fallbacks = new Map();
function stableFallback(key, fb) {
  if (!fallbacks.has(key)) fallbacks.set(key, fb);
  return fallbacks.get(key);
}

/** Hook reaktif untuk satu kunci penyimpanan workspace. */
export function useStored(key, fallback) {
  const fb = stableFallback(key, fallback);
  return useSyncExternalStore(
    (fn) => subscribe((k) => (k === key || k === "*") && fn()),
    () => getJSON(key, fb)
  );
}

export const UNITS = ["kg", "g", "L", "ml", "pcs", "butir", "ikat", "pack"];
export const ITEM_CATEGORIES = ["Pokok", "Protein", "Sayur", "Buah", "Bumbu", "Minuman", "Kemasan", "Lainnya"];
export const MENU_CATEGORIES = ["Makanan", "Minuman", "Camilan", "Paket", "Lainnya"];
export const PAY_METHODS = [
  { id: "tunai", label: "Tunai" },
  { id: "qris", label: "QRIS" },
  { id: "transfer", label: "Transfer bank" },
  { id: "kartu", label: "Kartu debit/kredit" },
];

export const DEFAULT_POS = { taxPct: 0, servicePct: 0, methods: ["tunai", "qris", "transfer", "kartu"], cashier: "Kasir 1", footer: "Terima kasih. Sisa makanan kami tidak berakhir di TPA." };
export const DEFAULT_PROFILE = { business: "", type: "restoran", city: "Denpasar", outlets: 1, dailyPortions: 150, phone: "", address: "" };

export const getInventory = () => getJSON(KEYS.INVENTORY, []);
export const getMenus = () => getJSON(KEYS.MENU, []);
export const getOrders = () => getJSON(KEYS.ORDERS, []);

export function useInventory() {
  return useStored(KEYS.INVENTORY, []);
}
export function useMenus() {
  return useStored(KEYS.MENU, []);
}
export function useOrders() {
  return useStored(KEYS.ORDERS, []);
}
export function useProfile() {
  const p = useStored(KEYS.PROFILE, null);
  return p ? { ...DEFAULT_PROFILE, ...p } : DEFAULT_PROFILE;
}
export function usePosSettings() {
  const p = useStored(KEYS.POS_SETTINGS, null);
  return p ? { ...DEFAULT_POS, ...p } : DEFAULT_POS;
}

export function itemMap(inventory) {
  return Object.fromEntries(inventory.map((i) => [i.id, i]));
}

/** Biaya bahan per porsi dari resep (food cost). */
export function recipeCost(menu, invMap) {
  return (menu.recipe || []).reduce((s, r) => s + (invMap[r.itemId]?.cost || 0) * r.qty, 0);
}

/** Jumlah porsi yang masih bisa dibuat dari stok. Infinity bila resep kosong. */
export function portionsAvailable(menu, invMap) {
  if (!menu.recipe?.length) return Infinity;
  let min = Infinity;
  for (const r of menu.recipe) {
    const it = invMap[r.itemId];
    if (!it || r.qty <= 0) continue;
    min = Math.min(min, Math.floor(Math.max(0, it.qty) / r.qty + 1e-9));
  }
  return min;
}

function addMoves(moves) {
  const all = getJSON(KEYS.STOCK_MOVES, []);
  // Simpan 5.000 mutasi terakhir agar penyimpanan tetap ringan
  setJSON(KEYS.STOCK_MOVES, [...all, ...moves].slice(-5000));
}

function applyDeltas(deltas, reason, ref) {
  if (!Object.keys(deltas).length) return;
  const inv = getInventory();
  const now = new Date().toISOString();
  const next = inv.map((i) =>
    deltas[i.id] ? { ...i, qty: +Math.max(0, i.qty + deltas[i.id]).toFixed(3), updatedAt: now } : i
  );
  setJSON(KEYS.INVENTORY, next);
  addMoves(Object.entries(deltas).map(([itemId, delta]) => ({ id: uid("mv_"), at: now, itemId, delta: +delta.toFixed(3), reason, ref })));
}

function usageOf(lines, menus) {
  const byId = Object.fromEntries(menus.map((m) => [m.id, m]));
  const deltas = {};
  for (const l of lines) {
    const m = byId[l.menuId];
    for (const r of m?.recipe || []) deltas[r.itemId] = (deltas[r.itemId] || 0) - r.qty * l.qty;
  }
  return deltas;
}

export function computeTotals(lines, { discount = 0, taxPct = 0, servicePct = 0 } = {}) {
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const disc = Math.min(subtotal, Math.max(0, discount));
  const base = subtotal - disc;
  const service = Math.round((base * servicePct) / 100);
  const tax = Math.round(((base + service) * taxPct) / 100);
  return { subtotal, discount: disc, service, tax, total: base + service + tax };
}

function nextOrderNo(orders, now) {
  const d = isoDate(now);
  const today = orders.filter((o) => o.at.slice(0, 10) === d || isoDate(o.at) === d).length;
  return `${d.slice(2).replace(/-/g, "")}-${String(today + 1).padStart(3, "0")}`;
}

/** Simpan transaksi kasir, kurangi stok sesuai resep, catat mutasi. */
export function commitOrder({ lines, discount = 0, method, paid, cashier, note = "", pos }) {
  if (!lines.length) throw new Error("Keranjang masih kosong.");
  const now = new Date();
  const orders = getOrders();
  const totals = computeTotals(lines, { discount, taxPct: pos.taxPct, servicePct: pos.servicePct });
  const paidAmt = method === "tunai" ? Number(paid) || 0 : totals.total;
  if (method === "tunai" && paidAmt < totals.total) throw new Error("Uang diterima kurang dari total.");
  const order = {
    id: uid("o_"),
    no: nextOrderNo(orders, now),
    at: now.toISOString(),
    lines: lines.map(({ menuId, name, price, qty, note: n }) => ({ menuId, name, price, qty, ...(n ? { note: n } : {}) })),
    ...totals,
    method,
    paid: paidAmt,
    change: paidAmt - totals.total,
    cashier: cashier || pos.cashier,
    note,
    source: "kasir",
    status: "paid",
  };
  setJSON(KEYS.ORDERS, [...orders, order]);
  applyDeltas(usageOf(order.lines, getMenus()), "penjualan", order.no);
  return order;
}

export function voidOrder(id, reason) {
  const orders = getOrders();
  const o = orders.find((x) => x.id === id);
  if (!o || o.status === "void") return;
  setJSON(KEYS.ORDERS, orders.map((x) => (x.id === id ? { ...x, status: "void", voidReason: reason, voidAt: new Date().toISOString() } : x)));
  const deltas = usageOf(o.lines, getMenus());
  for (const k in deltas) deltas[k] = -deltas[k];
  applyDeltas(deltas, "batal transaksi", o.no);
}

export function upsertItem(item) {
  const inv = getInventory();
  const now = new Date().toISOString();
  if (item.id && inv.some((i) => i.id === item.id)) {
    setJSON(KEYS.INVENTORY, inv.map((i) => (i.id === item.id ? { ...i, ...item, updatedAt: now } : i)));
    return item.id;
  }
  const id = uid("i_");
  setJSON(KEYS.INVENTORY, [...inv, { ...item, id, updatedAt: now }]);
  if (item.qty) addMoves([{ id: uid("mv_"), at: now, itemId: id, delta: item.qty, reason: "stok awal" }]);
  return id;
}

export function deleteItem(id) {
  setJSON(KEYS.INVENTORY, getInventory().filter((i) => i.id !== id));
  setJSON(KEYS.MENU, getMenus().map((m) => ({ ...m, recipe: (m.recipe || []).filter((r) => r.itemId !== id) })));
}

/** Penerimaan barang (pembelian). Harga rata-rata tertimbang diperbarui. */
export function receiveStock(itemId, qty, { cost, expiresAt, supplier } = {}) {
  const inv = getInventory();
  const it = inv.find((i) => i.id === itemId);
  if (!it || !(qty > 0)) return;
  const newCost = cost > 0 ? (it.cost * it.qty + cost * qty) / (it.qty + qty || 1) : it.cost;
  setJSON(
    KEYS.INVENTORY,
    inv.map((i) =>
      i.id === itemId
        ? { ...i, cost: Math.round(newCost), expiresAt: expiresAt || i.expiresAt, supplier: supplier || i.supplier, qty: +(i.qty + qty).toFixed(3), updatedAt: new Date().toISOString() }
        : i
    )
  );
  addMoves([{ id: uid("mv_"), at: new Date().toISOString(), itemId, delta: qty, reason: "pembelian", ref: supplier || "" }]);
}

/** Koreksi stok hasil opname atau pencatatan bahan rusak/terbuang. */
export function adjustStock(itemId, newQty, reason = "opname") {
  const it = getInventory().find((i) => i.id === itemId);
  if (!it) return;
  const delta = newQty - it.qty;
  if (Math.abs(delta) < 1e-9) return;
  applyDeltas({ [itemId]: delta }, reason);
}

export function upsertMenu(menu) {
  const menus = getMenus();
  if (menu.id && menus.some((m) => m.id === menu.id)) {
    setJSON(KEYS.MENU, menus.map((m) => (m.id === menu.id ? { ...m, ...menu } : m)));
    return menu.id;
  }
  const id = uid("m_");
  setJSON(KEYS.MENU, [...menus, { active: true, ...menu, id }]);
  return id;
}

export function deleteMenu(id) {
  setJSON(KEYS.MENU, getMenus().filter((m) => m.id !== id));
}

/** Impor penjualan dari POS lain (CSV / REST) menjadi transaksi bersumber "impor". */
export function importSales(records) {
  const menus = getMenus();
  const byName = Object.fromEntries(menus.map((m) => [m.name.toLowerCase(), m]));
  const orders = getOrders();
  const created = [];
  const unknown = new Set();
  for (const r of records) {
    const m = byName[String(r.menu || "").toLowerCase()];
    if (!m) {
      unknown.add(r.menu);
      continue;
    }
    if (!(r.qtySold > 0)) continue;
    const date = r.date || isoDate();
    const at = new Date(`${date}T12:00:00`);
    const price = r.price || m.price;
    created.push({
      id: uid("o_"),
      no: `IMP-${date.slice(2).replace(/-/g, "")}-${created.length + 1}`,
      at: at.toISOString(),
      lines: [{ menuId: m.id, name: m.name, price, qty: r.qtySold }],
      subtotal: price * r.qtySold,
      discount: 0,
      tax: 0,
      service: 0,
      total: price * r.qtySold,
      method: "impor",
      paid: price * r.qtySold,
      change: 0,
      cashier: "Impor",
      source: "impor",
      status: "paid",
    });
  }
  setJSON(KEYS.ORDERS, [...orders, ...created].sort((a, b) => a.at.localeCompare(b.at)));
  return { count: created.length, unknown: [...unknown].filter(Boolean) };
}

/** Isi workspace dari template (dipakai onboarding & Pengaturan). */
export function applyTemplate(kind) {
  const t = buildTemplate(kind, { seed: Math.floor(Math.random() * 1e6) });
  setJSON(KEYS.INVENTORY, t.inventory);
  setJSON(KEYS.MENU, t.menus);
  setJSON(KEYS.ORDERS, t.orders);
  setJSON(KEYS.PROD_PLANS, t.plans);
  setJSON(KEYS.STOCK_MOVES, []);
  const c = seedCircular();
  setJSON(KEYS.CR_RECORDS, c.records);
  setJSON(KEYS.CR_PICKUPS, c.pickups);
  return t;
}

/** Riwayat penyaluran 3 minggu untuk template: catatan sisa, penjemputan selesai, satu terjadwal. */
function seedCircular(now = new Date()) {
  const day = (d, h = 21) => {
    const x = new Date(now);
    x.setDate(x.getDate() - d);
    x.setHours(h, 0, 0, 0);
    return x;
  };
  const rec = (d, category, kg, source) =>
    createWasteRecord(
      { category, weightKg: kg, weightMethod: "timbangan", recordedAt: day(d).toISOString(), source, contamination: "bersih", flags: [], noSpecialFlags: true, notes: "" },
      day(d)
    );
  const bsf = PARTNER_DIRECTORY.find((p) => p.type === "bsf");
  const kompos = PARTNER_DIRECTORY.find((p) => p.type === "kompos");
  const records = [];
  const pickups = [];
  const weeks = [
    { d: 20, items: [["sayur_buah", 8.4, "persiapan"], ["nasi_pati", 5.2, "overproduksi"], ["campuran", 6.1, "piring"]], partner: bsf, actual: 0.97 },
    { d: 13, items: [["sayur_buah", 7.1, "persiapan"], ["nasi_pati", 4.3, "overproduksi"], ["campuran", 5.6, "piring"]], partner: bsf, actual: 1.02 },
    { d: 6, items: [["sayur_buah", 6.2, "persiapan"], ["campuran", 4.8, "piring"]], partner: kompos, actual: 0.95 },
  ];
  weeks.forEach((w, k) => {
    const rs = w.items.map(([c, kg, src], i) => rec(w.d + i, c, kg, src));
    records.push(...rs);
    if (!w.partner) return;
    const at = day(w.d - 1, 9);
    let p = createPickup({ partner: w.partner, records: rs, date: at.toISOString().slice(0, 10), slot: w.partner.timeSlots[0], now: day(w.d, 22) });
    p = transitionPickup(p, "disetujui", { actor: "mitra", now: day(w.d, 23) });
    p = transitionPickup(p, "terjadwal", { actor: "mitra", now: day(w.d - 1, 7) });
    p = transitionPickup(p, "dalam_pengambilan", { actor: "mitra", now: day(w.d - 1, 8) });
    p = transitionPickup(p, "diterima", { actor: "mitra", verification: { actualKg: +(p.plannedKg * w.actual).toFixed(1), receiverName: "Petugas mitra" }, now: day(w.d - 1, 10) });
    if (p.payment && k < 2) p = confirmPayment(p, { method: "transfer", now: day(w.d - 3, 12) });
    pickups.push(p);
  });
  records.push(rec(1, "sayur_buah", 5.4, "persiapan"), rec(0, "nasi_pati", 3.9, "overproduksi"));
  return { records, pickups };
}

export function clearOperationalData() {
  for (const k of [KEYS.INVENTORY, KEYS.MENU, KEYS.ORDERS, KEYS.STOCK_MOVES, KEYS.PROD_PLANS, KEYS.MENU_PLAN_HISTORY, KEYS.STOCK_AI_HISTORY, KEYS.CR_RECORDS, KEYS.CR_PICKUPS]) removeKey(k);
}

export function exportWorkspace() {
  const out = {};
  for (const k of listKeys()) {
    if (k === KEYS.GEMINI_API_KEY || k === KEYS.POS_API_KEY) continue;
    out[k] = getJSON(k, null);
  }
  return { app: "no-sisa", version: 2, exportedAt: new Date().toISOString(), data: out };
}

export function importWorkspace(json) {
  if (json?.app !== "no-sisa" || typeof json.data !== "object") throw new Error("File cadangan tidak dikenali.");
  for (const [k, v] of Object.entries(json.data)) setJSON(k, v);
}
