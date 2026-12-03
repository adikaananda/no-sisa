// Mode cloud (opsional): aktif bila VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY diisi.
// Auth memakai Supabase Auth (email + kata sandi). Data workspace disimpan di tabel
// `workspace_kv` (lihat supabase/schema.sql) dengan Row Level Security per pengguna.
// Tanpa variabel itu, aplikasi berjalan dalam mode perangkat (data di browser ini).
import { setJSON, setPushHook } from "./storage";

const URL = import.meta.env.VITE_SUPABASE_URL;
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const cloudEnabled = Boolean(URL && ANON);

let clientPromise = null;
export function getClient() {
  if (!cloudEnabled) return null;
  if (!clientPromise) {
    clientPromise = import("@supabase/supabase-js").then(({ createClient }) =>
      createClient(URL, ANON, { auth: { persistSession: true, autoRefreshToken: true } })
    );
  }
  return clientPromise;
}

const pending = new Map();
let timer = null;
let currentUser = null;
let syncState = "idle"; // idle | syncing | error
const stateListeners = new Set();

export function onSyncState(fn) {
  stateListeners.add(fn);
  fn(syncState);
  return () => stateListeners.delete(fn);
}
function setState(s) {
  syncState = s;
  stateListeners.forEach((fn) => fn(s));
}

async function flush() {
  timer = null;
  if (!currentUser || pending.size === 0) return;
  const supabase = await getClient();
  const rows = [...pending.entries()];
  pending.clear();
  setState("syncing");
  const upserts = rows.filter(([, v]) => v !== null).map(([key, value]) => ({
    user_id: currentUser,
    key,
    value,
    updated_at: new Date().toISOString(),
  }));
  const deletes = rows.filter(([, v]) => v === null).map(([key]) => key);
  try {
    if (upserts.length) {
      const { error } = await supabase.from("workspace_kv").upsert(upserts, { onConflict: "user_id,key" });
      if (error) throw error;
    }
    if (deletes.length) {
      const { error } = await supabase.from("workspace_kv").delete().eq("user_id", currentUser).in("key", deletes);
      if (error) throw error;
    }
    setState("idle");
  } catch {
    // Kembalikan ke antrean, coba lagi nanti
    rows.forEach(([k, v]) => pending.set(k, v));
    setState("error");
    timer = setTimeout(flush, 5000);
  }
}

function queue(key, value) {
  if (!currentUser) return;
  // Kunci API pribadi tidak dikirim ke cloud
  if (key === "gemini.apiKey" || key === "pos.apiKey") return;
  pending.set(key, value);
  if (!timer) timer = setTimeout(flush, 800);
}

/** Tarik semua data workspace dari cloud ke cache lokal, lalu aktifkan sinkron. */
export async function attachCloud(userId) {
  currentUser = userId;
  const supabase = await getClient();
  setState("syncing");
  const { data, error } = await supabase.from("workspace_kv").select("key,value").eq("user_id", userId);
  if (error) {
    setState("error");
  } else {
    for (const row of data) setJSON(row.key, row.value, { silent: true });
    setState("idle");
  }
  setPushHook(queue);
}

export function detachCloud() {
  currentUser = null;
  setPushHook(null);
}
