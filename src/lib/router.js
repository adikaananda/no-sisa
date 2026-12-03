// Router kecil berbasis History API (tanpa dependensi).
// Hosting statis memerlukan fallback SPA ke index.html (sudah disiapkan
// di vercel.json, netlify.toml, dan public/_redirects).
import { createElement, useEffect, useSyncExternalStore } from "react";

const listeners = new Set();
function emit() {
  listeners.forEach((fn) => fn());
}

if (typeof window !== "undefined") {
  window.addEventListener("popstate", emit);
  // Tautan lama berbasis hash (#/app/...) diarahkan ke path baru
  const h = window.location.hash;
  if (h.startsWith("#/app")) {
    window.history.replaceState(null, "", "/app");
  }
}

function getPath() {
  return window.location.pathname.replace(/\/+$/, "") || "/";
}

export function usePath() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    getPath,
    () => "/"
  );
}

export function useQuery() {
  usePath();
  return new URLSearchParams(window.location.search);
}

export function navigate(to, { replace = false, state = null } = {}) {
  const url = new URL(to, window.location.origin);
  const same = url.pathname + url.search === window.location.pathname + window.location.search;
  if (url.hash && url.pathname === window.location.pathname) {
    const el = document.getElementById(url.hash.slice(1));
    if (el) el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    window.history.replaceState(state, "", url.pathname + url.search + url.hash);
    return;
  }
  if (!same) {
    window.history[replace ? "replaceState" : "pushState"](state, "", url.pathname + url.search + url.hash);
    emit();
  }
  if (url.hash) {
    requestAnimationFrame(() => document.getElementById(url.hash.slice(1))?.scrollIntoView());
  } else if (!same) {
    window.scrollTo(0, 0);
  }
}

export function Link({ to, onClick, children, ...rest }) {
  return createElement(
    "a",
    {
      href: to,
      ...rest,
      onClick: (e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (rest.target === "_blank" || /^(https?:|mailto:|tel:)/.test(to)) return;
        e.preventDefault();
        navigate(to);
      },
    },
    children
  );
}

/** Set judul dokumen + deskripsi meta untuk tiap halaman. */
export function useMeta(title, description) {
  useEffect(() => {
    document.title = title;
    if (description) {
      let m = document.querySelector('meta[name="description"]');
      if (m) m.setAttribute("content", description);
    }
    const c = document.querySelector('link[rel="canonical"]');
    if (c) c.setAttribute("href", `${window.location.origin}${window.location.pathname}`);
  }, [title, description]);
}
