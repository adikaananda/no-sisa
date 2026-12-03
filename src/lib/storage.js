// Penyimpanan per workspace (satu akun = satu workspace).
// Semua kunci diberi awalan `ns:<workspaceId>:` sehingga beberapa akun di satu
// perangkat tidak saling menimpa. Saat mode cloud aktif (Supabase), setiap
// perubahan juga dikirim ke server lewat `pushHook` (lihat cloud.js).

const KEYS = {
  // Pengaturan & profil
  PROFILE: "profile",
  ONBOARDING: "onboarding",
  TOUR_DONE: "tour.done",
  PLAN: "plan",
  PLAN_REQUESTS: "plan.requests",
  POS_SETTINGS: "pos.settings",
  GEMINI_API_KEY: "gemini.apiKey",
  GEMINI_MODEL: "gemini.model",
  // Operasional
  INVENTORY: "inventory",
  MENU: "menu",
  ORDERS: "orders",
  STOCK_MOVES: "stock.moves",
  PROD_PLANS: "production.plans",
  MENU_PLAN_HISTORY: "menu.planHistory",
  STOCK_AI_HISTORY: "stock.aiHistory",
  // Integrasi POS eksternal
  POS_PROVIDER: "pos.provider",
  POS_ENDPOINT: "pos.endpoint",
  POS_API_KEY: "pos.apiKey",
  POS_LAST_SYNC: "pos.lastSync",
  // Circular Recovery
  CR_RECORDS: "circular.records",
  CR_PICKUPS: "circular.pickups",
  CR_KITCHEN_LOCATION: "circular.kitchenLocation",
  CR_CUSTOM_PARTNERS: "circular.customPartners",
};

let prefix = "ns:guest:";
let pushHook = null;
const listeners = new Set();
const cache = new Map();

export function setNamespace(workspaceId) {
  prefix = `ns:${workspaceId || "guest"}:`;
  cache.clear();
  emit("*");
}

export function getNamespace() {
  return prefix;
}

export function setPushHook(fn) {
  pushHook = fn;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit(key) {
  for (const fn of listeners) fn(key);
}

function raw(key) {
  try {
    return window.localStorage.getItem(prefix + key);
  } catch {
    return null;
  }
}

export function getSetting(key, fallback = "") {
  const v = raw(key);
  if (v === null) return fallback;
  // Nilai string disimpan sebagai JSON agar seragam dengan getJSON
  try {
    const parsed = JSON.parse(v);
    return typeof parsed === "string" ? parsed : v;
  } catch {
    return v;
  }
}

export function setSetting(key, value) {
  return setJSON(key, value);
}

export function getJSON(key, fallback) {
  const v = raw(key);
  if (v === null) return fallback;
  const hit = cache.get(key);
  if (hit && hit.raw === v) return hit.value;
  try {
    const value = JSON.parse(v);
    cache.set(key, { raw: v, value });
    return value;
  } catch {
    return fallback;
  }
}

/** Mengembalikan false kalau gagal (mis. kuota penyimpanan penuh karena foto). */
export function setJSON(key, value, { silent = false } = {}) {
  try {
    const str = JSON.stringify(value);
    window.localStorage.setItem(prefix + key, str);
    cache.delete(key);
    emit(key);
    if (!silent && pushHook) pushHook(key, value);
    return true;
  } catch {
    return false;
  }
}

export function removeKey(key) {
  try {
    window.localStorage.removeItem(prefix + key);
    cache.delete(key);
    emit(key);
    if (pushHook) pushHook(key, null);
  } catch {
    /* abaikan */
  }
}

/** Semua kunci workspace aktif (tanpa awalan), dipakai untuk ekspor dan reset. */
export function listKeys() {
  const out = [];
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(prefix)) out.push(k.slice(prefix.length));
    }
  } catch {
    /* abaikan */
  }
  return out;
}

export { KEYS };
