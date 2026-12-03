export const fmtRp = (n) => `Rp${Math.round(n ?? 0).toLocaleString("id-ID")}`;
export const fmtNum = (n, d = 0) => (n ?? 0).toLocaleString("id-ID", { maximumFractionDigits: d, minimumFractionDigits: 0 });
export const fmtQty = (n, unit) => `${fmtNum(n, unit === "pcs" || unit === "butir" || unit === "ikat" ? 0 : 2)} ${unit}`;
export const fmtPct = (n) => `${fmtNum(n, 0)}%`;

export function fmtRpShort(n) {
  const v = Math.round(n ?? 0);
  if (Math.abs(v) >= 1e9) return `Rp${fmtNum(v / 1e9, 1)} M`;
  if (Math.abs(v) >= 1e6) return `Rp${fmtNum(v / 1e6, 1)} jt`;
  if (Math.abs(v) >= 1e3) return `Rp${fmtNum(v / 1e3, 0)} rb`;
  return fmtRp(v);
}

export function isoDate(d = new Date()) {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}

export function addDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function parseISODate(s) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function daysBetween(a, b) {
  return Math.round((parseISODate(isoDate(b)) - parseISODate(isoDate(a))) / 86400000);
}

export const fmtDay = (iso, opts = { weekday: "short", day: "numeric", month: "short" }) =>
  parseISODate(iso).toLocaleDateString("id-ID", opts);

export const fmtTime = (iso) => new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
export const fmtDateTime = (iso) =>
  new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function greeting(d = new Date()) {
  const h = d.getHours();
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 18) return "Selamat sore";
  return "Selamat malam";
}

export function downloadFile(name, content, type = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function toCSV(rows) {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const esc = (v) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}
