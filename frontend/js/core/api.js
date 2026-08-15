/* ============================================================
   core/api.js — fetch client + auth (tokens, refresh, upload)
   Mirrors the FastAPI backend: JWT access (30 min) + rotating
   refresh tokens; 401 → one refresh + retry.
   ============================================================ */

import { CONFIG } from "./config.js";
import { t } from "./i18n.js";

const API = CONFIG.API;
const K = CONFIG.KEYS;

let userCache = null;

export function getToken() {
  return localStorage.getItem(K.access);
}
export function getRefreshToken() {
  return localStorage.getItem(K.refresh);
}

export function getCachedUser() {
  if (userCache) return userCache;
  try {
    userCache = JSON.parse(localStorage.getItem(K.user) || "null");
  } catch {
    userCache = null;
  }
  return userCache;
}

export function setUser(user) {
  userCache = user;
  if (user) localStorage.setItem(K.user, JSON.stringify(user));
  else localStorage.removeItem(K.user);
}

function storeTokens(tokens) {
  localStorage.setItem(K.access, tokens.access_token);
  localStorage.setItem(K.refresh, tokens.refresh_token);
}

/** Drop tokens + cached user (no server call). */
export function clearSession() {
  localStorage.removeItem(K.access);
  localStorage.removeItem(K.refresh);
  localStorage.removeItem(K.user);
  userCache = null;
}

/** Attempt one refresh-token rotation. */
async function tryRefresh() {
  const refresh = getRefreshToken();
  if (!refresh) return false;
  try {
    const res = await fetch(`${API}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refresh }),
    });
    if (!res.ok) throw new Error("refresh failed");
    storeTokens(await res.json());
    return true;
  } catch {
    clearSession();
    return false;
  }
}

/**
 * Core request helper.
 *  opts: { method, body, form, auth, retry }
 */
async function request(path, opts = {}) {
  const {
    method = "GET",
    body = null,
    form = false,
    auth = true,
    retry = true,
  } = opts;

  const headers = {};
  if (!form && body !== null) headers["Content-Type"] = "application/json";
  if (auth && getToken()) headers["Authorization"] = `Bearer ${getToken()}`;

  let res;
  try {
    res = await fetch(`${API}${path}`, {
      method,
      headers,
      body: form ? body : body !== null ? JSON.stringify(body) : undefined,
    });
  } catch {
    const err = new Error(t("err.network"));
    err.network = true;
    throw err;
  }

  // Unauthorized → refresh once, then replay the original request.
  if (res.status === 401 && auth && retry && !path.startsWith("/auth")) {
    if (await tryRefresh()) return request(path, { ...opts, retry: false });
  }

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    let detail = data && (data.detail || data.message);
    if (Array.isArray(detail)) {
      detail = detail
        .map((d) =>
          typeof d === "string"
            ? d
            : `${d.loc?.[d.loc.length - 1] || "field"}: ${d.msg}`
        )
        .join(" · ");
    }
    const err = new Error(
      typeof detail === "string" && detail
        ? detail
        : `Request failed (${res.status}).`
    );
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body, opts = {}) =>
    request(path, { method: "POST", body, ...opts }),
  patch: (path, body, opts = {}) =>
    request(path, { method: "PATCH", body, ...opts }),
  del: (path, opts = {}) => request(path, { method: "DELETE", ...opts }),
  form: (path, formData, opts = {}) =>
    request(path, { method: "POST", body: formData, form: true, ...opts }),
};
/* ─── Auth actions ─────────────────────────────────────────── */

export async function login(email, password) {
  const tokens = await request("/auth/login", {
    method: "POST",
    body: { email, password },
    auth: false,
  });
  storeTokens(tokens);
  return tokens;
}

export async function register(payload) {
  const tokens = await request("/auth/register", {
    method: "POST",
    body: payload,
    auth: false,
  });
  storeTokens(tokens);
  return tokens;
}

/** Fetch the current user profile (401 → refresh). */
export async function fetchMe() {
  const user = await request("/auth/me");
  setUser(user);
  return user;
}

/** Ensure a valid session, redirecting to login when missing/invalid. */
export async function requireAuth(redirect = true) {
  if (!getToken()) {
    if (redirect) {
      location.href =
        "/login.html?next=" +
        encodeURIComponent(location.pathname + location.search);
    }
    return null;
  }
  try {
    return await fetchMe();
  } catch {
    if (redirect) {
      location.href =
        "/login.html?next=" +
        encodeURIComponent(location.pathname + location.search);
    }
    return null;
  }
}

/** Server-side logout (revokes the refresh token) + local cleanup. */
export async function logout(notify = true) {
  const refresh = getRefreshToken();
  if (refresh) {
    try {
      await request("/auth/logout", {
        method: "POST",
        body: { refresh_token: refresh },
        auth: false,
      });
    } catch {
      /* best-effort revoke */
    }
  }
  clearSession();
  if (notify && !location.pathname.includes("login")) {
    const { toast } = await import("./toast.js");
    toast(t("err.signedOut"), "info");
  }
}

export function isAuthed() {
  return Boolean(getToken());
}

/* ─── Media upload (validated, with progress) ──────────────── */

export function validateFile(file, kind) {
  const rule = CONFIG.uploadKinds[kind];
  if (!rule) {
    return { ok: false, why: t("err.unknownUpload") };
  }
  if (!rule.types.includes(file.type)) {
    return {
      ok: false,
      why: t("err.invalidType", {
        types: rule.types
          .map((t2) => t2.replace("image/", ".").replace("video/", "."))
          .join(", "),
      }),
    };
  }
  const maxMB = rule.maxMB;
  if (file.size > maxMB * 1024 * 1024) {
    return { ok: false, why: t("err.fileTooLarge", { max: maxMB }) };
  }
  return { ok: true };
}

/**
 * POST file to /media/{kind}.
 * Returns the backend payload: {url, file_name, file_size}.
 * onProgress(percent) is invoked with an estimated progress.
 */
export async function uploadFile(file, kind, onProgress) {
  const check = validateFile(file, kind);
  if (!check.ok) {
    const err = new Error(check.why);
    err.validation = true;
    throw err;
  }

  const fd = new FormData();
  fd.append("file", file);

  const res = await fetch(`${API}/media/${kind}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${getToken()}` },
    body: fd,
  });

  // Fetch has no upload progress events; report 75% once the body is sent,
  // then 100% when the server responds.
  onProgress?.(75);

  if (res.status === 401 && (await tryRefresh())) {
    return uploadFile(file, kind, onProgress);
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON body */
  }
  if (!res.ok) {
    const err = new Error(
      (data && data.detail) ||
        t("err.uploadFailed", { status: res.status })
    );
    err.status = res.status;
    throw err;
  }
  onProgress?.(100);
  return data;
}