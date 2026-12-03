// Autentikasi. Dua mode:
//  - cloud  : Supabase Auth (bila dikonfigurasi, lihat cloud.js)
//  - device : akun tersimpan di perangkat ini; kata sandi di-hash PBKDF2 (WebCrypto)
import { createContext, createElement, useCallback, useContext, useEffect, useState } from "react";
import { setNamespace } from "./storage";
import { cloudEnabled, getClient, attachCloud, detachCloud } from "./cloud";

const ACCOUNTS = "ns:accounts";
const SESSION = "ns:session";

function readLS(k, fb) {
  try {
    const v = localStorage.getItem(k);
    return v ? JSON.parse(v) : fb;
  } catch {
    return fb;
  }
}
function writeLS(k, v) {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* abaikan */
  }
}

const enc = new TextEncoder();
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

async function hashPassword(password, saltHex) {
  const salt = saltHex
    ? new Uint8Array(saltHex.match(/.{2}/g).map((h) => parseInt(h, 16)))
    : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 120000, hash: "SHA-256" }, key, 256);
  return { salt: toHex(salt), hash: toHex(bits) };
}

export function uid(prefix = "") {
  const r = crypto.getRandomValues(new Uint8Array(8));
  return prefix + toHex(r);
}

export class AuthError extends Error {}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateSignup({ name, business, email, password }) {
  const errors = {};
  if (!name?.trim()) errors.name = "Isi nama Anda.";
  if (!business?.trim()) errors.business = "Isi nama usaha.";
  if (!EMAIL_RE.test(email || "")) errors.email = "Format email belum benar.";
  if ((password || "").length < 8) errors.password = "Minimal 8 karakter.";
  return errors;
}

async function deviceSignUp({ name, business, email, password }) {
  const accounts = readLS(ACCOUNTS, []);
  const e = email.trim().toLowerCase();
  if (accounts.some((a) => a.email === e)) throw new AuthError("Email ini sudah terdaftar di perangkat ini. Silakan masuk.");
  const { salt, hash } = await hashPassword(password);
  const account = { id: uid("ws_"), email: e, name: name.trim(), business: business.trim(), salt, hash, createdAt: new Date().toISOString() };
  writeLS(ACCOUNTS, [...accounts, account]);
  return { userId: account.id, email: e, name: account.name, business: account.business, mode: "device" };
}

async function deviceSignIn({ email, password }) {
  const e = email.trim().toLowerCase();
  const account = readLS(ACCOUNTS, []).find((a) => a.email === e);
  if (!account) throw new AuthError("Email atau kata sandi tidak cocok.");
  const { hash } = await hashPassword(password, account.salt);
  if (hash !== account.hash) throw new AuthError("Email atau kata sandi tidak cocok.");
  return { userId: account.id, email: e, name: account.name, business: account.business, mode: "device" };
}

export async function deviceChangePassword(email, current, next) {
  const accounts = readLS(ACCOUNTS, []);
  const i = accounts.findIndex((a) => a.email === email);
  if (i < 0) throw new AuthError("Akun tidak ditemukan.");
  const { hash } = await hashPassword(current, accounts[i].salt);
  if (hash !== accounts[i].hash) throw new AuthError("Kata sandi saat ini salah.");
  if (next.length < 8) throw new AuthError("Kata sandi baru minimal 8 karakter.");
  const h = await hashPassword(next);
  accounts[i] = { ...accounts[i], ...h };
  writeLS(ACCOUNTS, accounts);
}

function cloudSession(user) {
  const meta = user.user_metadata || {};
  return { userId: user.id, email: user.email, name: meta.name || user.email, business: meta.business || "", mode: "cloud" };
}

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);

  const activate = useCallback(async (s) => {
    setNamespace(s ? s.userId : "guest");
    if (s?.mode === "cloud") await attachCloud(s.userId);
    else detachCloud();
    setSession(s);
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (cloudEnabled) {
        const supabase = await getClient();
        const { data } = await supabase.auth.getSession();
        if (alive && data.session) await activate(cloudSession(data.session.user));
      } else {
        const s = readLS(SESSION, null);
        if (alive && s) await activate(s);
      }
      if (alive) setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [activate]);

  const signUp = useCallback(
    async (input) => {
      const errs = validateSignup(input);
      if (Object.keys(errs).length) throw new AuthError(Object.values(errs)[0]);
      let s;
      if (cloudEnabled) {
        const supabase = await getClient();
        const { data, error } = await supabase.auth.signUp({
          email: input.email.trim(),
          password: input.password,
          options: { data: { name: input.name.trim(), business: input.business.trim() } },
        });
        if (error) throw new AuthError(error.message);
        if (!data.session) return { needsConfirmation: true };
        s = cloudSession(data.user);
      } else {
        s = await deviceSignUp(input);
        writeLS(SESSION, s);
      }
      await activate(s);
      return { session: s };
    },
    [activate]
  );

  const signIn = useCallback(
    async ({ email, password }) => {
      let s;
      if (cloudEnabled) {
        const supabase = await getClient();
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw new AuthError("Email atau kata sandi tidak cocok.");
        s = cloudSession(data.user);
      } else {
        s = await deviceSignIn({ email, password });
        writeLS(SESSION, s);
      }
      await activate(s);
      return s;
    },
    [activate]
  );

  const signOut = useCallback(async () => {
    if (cloudEnabled) {
      const supabase = await getClient();
      await supabase.auth.signOut();
    }
    writeLS(SESSION, null);
    await activate(null);
  }, [activate]);

  const resetPassword = useCallback(async (email) => {
    if (!cloudEnabled) return { device: true };
    const supabase = await getClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/masuk`,
    });
    if (error) throw new AuthError(error.message);
    return { sent: true };
  }, []);

  const updateSession = useCallback((patch) => {
    setSession((s) => {
      const next = { ...s, ...patch };
      if (next.mode === "device") {
        writeLS(SESSION, next);
        const accounts = readLS(ACCOUNTS, []).map((a) => (a.id === next.userId ? { ...a, name: next.name, business: next.business } : a));
        writeLS(ACCOUNTS, accounts);
      }
      return next;
    });
  }, []);

  const value = { session, ready, signUp, signIn, signOut, resetPassword, updateSession, cloud: cloudEnabled };
  return createElement(AuthCtx.Provider, { value }, children);
}

export function useAuth() {
  return useContext(AuthCtx);
}
