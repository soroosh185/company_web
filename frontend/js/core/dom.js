/* ============================================================
   core/dom.js — DOM + formatting helpers (XSS-safe)
   ============================================================ */

import { getLocale } from "./i18n.js";

export const $ = (sel, ctx = document) => ctx.querySelector(sel);
export const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

/** Escape a value for safe insertion into HTML. */
export const esc = (value) => {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

/** Allow only same-origin / upload URLs. */
export const safeUrl = (url) =>
  typeof url === "string" && /^(https?:\/\/|\/uploads\/|\/)/.test(url)
    ? url
    : null;

/** Initials avatar text. */
export const initials = (name) => {
  const parts = (name || "?").trim().split(/\s+/);
  return (parts[0][0] || "?") + (parts[1] ? parts[1][0] : "").toUpperCase();
};

/** Debounce high-frequency events (search input, resize). */
export const debounce = (fn, wait = 260) => {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
};

/** Format an ISO date in the active language's locale. */
export const formatDate = (iso, opts = {}) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(getLocale(), {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...opts,
  });
};

/** Format bytes as human-readable size. */
export const formatBytes = (bytes) => {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

/** Read a URL query param. */
export const qs = (name) => new URLSearchParams(location.search).get(name);

/** Element factory with class + children support. */
export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

/** Set or clear an aria-live message for screen readers. */
export function announce(message) {
  let live = $("#aria-live");
  if (!live) {
    live = el("div", "visually-hidden");
    live.id = "aria-live";
    live.setAttribute("aria-live", "polite");
    document.body.appendChild(live);
  }
  live.textContent = message;
}

/** Toggle HTML `reduced-motion` flag. */
export function isReducedMotion() {
  return (
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}