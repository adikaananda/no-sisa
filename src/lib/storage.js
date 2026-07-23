// Helper kecil untuk menyimpan pengaturan & histori di localStorage
// (prototype ini tidak pakai backend — semua data tersimpan di browser)

const KEYS = {
  GEMINI_API_KEY: "nosisa.gemini.apiKey",
  GEMINI_MODEL: "nosisa.gemini.model",
  MENU_HISTORY: "nosisa.menu.history",
  KITCHEN_NAME: "nosisa.kitchen.name",
  STOCK_OUTLOOK_HISTORY: "nosisa.stock.outlookHistory",
  CUSTOM_STOCK_ITEMS: "nosisa.stock.customItems",
  RESTAURANT_MENU_ITEMS: "nosisa.restaurant.menuItems",
};


export function getSetting(key, fallback = "") {
  try {
    const v = window.localStorage.getItem(key);
    return v === null ? fallback : v;
  } catch {
    return fallback;
  }
}

export function setSetting(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // localStorage bisa gagal di mode privat — abaikan dengan aman
  }
}

export function getJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function setJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // abaikan
  }
}

export { KEYS };
