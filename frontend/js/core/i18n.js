/* ============================================================
   core/i18n.js — lightweight multilingual engine (zero deps)

   · Languages: fa (default, RTL), en (LTR), ar (RTL)
   · Translations live in /locales/{lang}.json (flat keys).
   · Selection persists in localStorage; the saved language is
     applied on every visit.
   · setLanguage() swaps instantly (no reload): re-applies the
     <html lang/dir> + font, re-translates [data-i18n] nodes and
     notifies subscribers (nav, footer, dynamic pages).
   ============================================================ */

export const DEFAULT_LANG = "fa";
export const STORAGE_KEY = "atlas_lang";

export const LANGUAGES = {
  fa: { label: "فارسی", dir: "rtl", locale: "fa-IR" },
  en: { label: "English", dir: "ltr", locale: "en-US" },
  ar: { label: "العربية", dir: "rtl", locale: "ar-SA" },
};

const translations = {}; // lang -> messages (flat key → string)
let activeLang = resolveStoredLang();
let bootPromise = null;
const subscribers = new Set();

/* Tiny local DOM helpers (kept dependency-free to avoid cycles). */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

function resolveStoredLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && LANGUAGES[saved]) return saved;
  } catch {
    /* private mode etc. → default */
  }
  return DEFAULT_LANG;
}

/* ─── Public getters ─────────────────────────────────────── */

export function getLang() {
  return activeLang;
}
export function getDir() {
  return LANGUAGES[activeLang]?.dir || "ltr";
}
export function isRTL() {
  return getDir() === "rtl";
}
export function getLocale() {
  return LANGUAGES[activeLang]?.locale || "en-US";
}

/* ─── Loading ────────────────────────────────────────────── */

function loadMessages(lang) {
  if (!translations[lang]) {
    translations[lang] = fetch(`/locales/${lang}.json`, { cache: "no-cache" })
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load locale: ${lang}`);
        return res.json();
      })
      .then((data) => {
        // Replace the in-flight promise with the resolved messages object.
        // (Without this, translations[lang] stays a Promise forever, and
        // lookup()'s `translations[lang][key]` silently returns undefined
        // for every key — which is why nothing was ever translated.)
        translations[lang] = data;
        return data;
      })
      .catch((err) => {
        // Don't leave a permanently-rejected promise cached — let a
        // later call (retry, reconnect, language switch back) try again.
        delete translations[lang];
        throw err;
      });
  }
  return translations[lang];
}

/**
 * Boot the engine. Idempotent — callable from app.js and page
 * scripts; resolves with the effective language code.
 */
export function initI18n() {
  if (!bootPromise) {
    bootPromise = (async () => {
      await loadMessages(activeLang);
      applyDocumentLanguage();
      return activeLang;
    })();
  }
  return bootPromise;
}

/* ─── Translation ────────────────────────────────────────── */

function interpolate(str, params) {
  if (!params) return String(str);
  return String(str).replace(/\{(\w+)\}/g, (match, key) =>
    params[key] !== undefined ? String(params[key]) : match
  );
}

function lookup(lang, key) {
  return translations[lang] ? translations[lang][key] : undefined;
}

const warned = new Set();

/**
 * t(key, params) — translate + {placeholder} interpolation.
 * Falls back to the default language, then to the key itself.
 */
export function t(key, params) {
  let value = lookup(activeLang, key);
  if (value === undefined && activeLang !== DEFAULT_LANG) {
    value = translations[DEFAULT_LANG] && translations[DEFAULT_LANG][key];
  }
  if (value === undefined) {
    if (!warned.has(key)) {
      warned.add(key);
      console.warn(`[i18n] missing translation key: ${key}`);
    }
    return key;
  }
  return interpolate(value, params);
}

/* ─── DOM application ────────────────────────────────────── */

/**
 * Translate the marked DOM inside `root`:
 *   [data-i18n]           → element textContent = t(key)
 *   [data-i18n-html]      → element innerHTML  = t(key) (curated keys only)
 *   [data-i18n-attr]      → "attr1:key1;attr2:key2" (placeholder, title…)
 */
export function applyI18n(root = document) {
  const context = root && root.nodeType === 1 ? root : document;

  $$("[data-i18n]", context).forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });

  $$("[data-i18n-html]", context).forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml);
  });

  $$("[data-i18n-attr]", context).forEach((el) => {
    (el.dataset.i18nAttr || "")
      .split(";")
      .filter(Boolean)
      .forEach((pair) => {
        const [attr, key, ...rest] = pair.split(":");
        if (!attr || !key) return;
        const a = attr.trim();
        const k = [key, ...rest].join(":").trim();
        el.setAttribute(a, t(k));
      });
  });
}

/* ─── Subscribers (re-render dynamic content on switch) ──── */

/** Register a callback invoked after the language changes. */
export function subscribeI18n(fn) {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

/* ─── Switching ──────────────────────────────────────────── */

function applyDocumentLanguage() {
  const doc = document.documentElement;
  const meta = LANGUAGES[activeLang];
  doc.setAttribute("lang", activeLang);
  doc.setAttribute("dir", meta.dir);
  doc.setAttribute("data-lang", activeLang);
}

/** Instant, no-reload language change. */
export async function setLanguage(lang) {
  if (!LANGUAGES[lang] || lang === activeLang) return;
  await loadMessages(lang);
  activeLang = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* storage unavailable */
  }
  applyDocumentLanguage();

  // Re-translate static markup first, then let dynamic renderers run.
  applyI18n(document);
  await Promise.all(
    Array.from(subscribers, async (fn) => {
      try {
        await fn(lang);
      } catch (err) {
        console.error("[i18n] subscriber failed", err);
      }
    })
  );

  document.dispatchEvent(
    new CustomEvent("atlas:langchange", { detail: { lang } })
  );

  const live = $("#aria-live");
  if (live) live.textContent = t("notify.languageChanged");
}

/* ─── Direction helper for imperative animations ─────────── */

/**
 * Return the signed horizontal offset for the current direction,
 * so slides/panels animate from the correct side in RTL/LTR.
 *   dirX(30)  → +30 in LTR, −30 in RTL
 */
export function dirX(px) {
  return isRTL() ? -px : px;
}