/* ============================================================
   pages/auth.js — login / register / forgot / reset
   Dispatch by <body data-auth-form="...">.
   ============================================================ */

import { api, login as apiLogin, register as apiRegister, setUser } from "../core/api.js";
import { $, $$, esc } from "../core/dom.js";
import { toast } from "../core/toast.js";
import { t, applyI18n } from "../core/i18n.js";

const mode = document.body.dataset.authForm;
const form = $("#auth-form");
const banner = $("#auth-banner");

const PASSWORD_RE = /^(?=.*\d).{8,128}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function showBanner(message, type = "error") {
  if (!banner) return;
  banner.className = `form-banner show ${type}`;
  banner.innerHTML = `${type === "error" ? '<i class="ph ph-warning-circle"></i> ' : '<i class="ph ph-check-circle"></i> '}${esc(message)}`;
}

function setBusy(busy) {
  const btn = $("#submit-btn");
  if (!btn) return;
  btn.disabled = busy;
  if (busy) {
    btn.innerHTML = `<i class="ph ph-circle-notch ph-spin"></i> ${esc(
      t("auth.pleaseWait")
    )}`;
  } else {
    btn.innerHTML = btn.dataset.orig || btn.innerHTML;
    applyI18n(btn); // keep the label in the current language
  }
}

function setFieldInvalid(input, invalid) {
  input?.closest(".field")?.classList.toggle("invalid", invalid);
}

function markValid(input) {
  setFieldInvalid(input, false);
}

function wirePasswordToggles() {
  $$("[data-toggle-pw]").forEach((btn) => {
    const input = btn.closest(".password-wrap")?.querySelector("input");
    btn.addEventListener("click", () => {
      if (!input) return;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.innerHTML = `<i class="ph ${show ? "ph-eye-slash" : "ph-eye"}"></i>`;
      btn.setAttribute("aria-label", show ? t("auth.hidePassword") : t("auth.showPassword"));
    });
  });
}

function validateEmail(email) {
  return EMAIL_RE.test(email);
}
/* ── LOGIN ─────────────────────────────────────────────────── */
async function handleLogin(e) {
  e.preventDefault();
  const email = $("#email").value.trim();
  const password = $("#password").value;

  let ok = true;
  if (!validateEmail(email)) {
    setFieldInvalid($("#email"), true);
    ok = false;
  }
  if (!password) {
    setFieldInvalid($("#password"), true);
    ok = false;
  }
  if (!ok) return;

  setBusy(true);
  try {
    await apiLogin(email, password);
    const me = await api.get("/auth/me");
    setUser(me);

    const next = new URLSearchParams(location.search).get("next");
    toast(t("auth.welcomeBackToast", { name: me.full_name ? `, ${me.full_name}` : "" }), "success");
    setTimeout(() => (location.href = next || "/dashboard.html"), 350);
  } catch (err) {
    setBusy(false);
    showBanner(err.message || t("auth.signInFailed"));
  }
}

/* ── REGISTER ──────────────────────────────────────────────── */
async function handleRegister(e) {
  e.preventDefault();
  const email = $("#email").value.trim();
  const password = $("#password").value;
  const fullName = $("#full_name")?.value.trim() || null;

  let ok = true;
  if (!validateEmail(email)) {
    setFieldInvalid($("#email"), true);
    ok = false;
  } else markValid($("#email"));

  if (!PASSWORD_RE.test(password)) {
    setFieldInvalid($("#password"), true);
    ok = false;
  } else markValid($("#password"));

  if (!ok) return;

  setBusy(true);
  try {
    await apiRegister({ email, password, full_name: fullName });
    const me = await api.get("/auth/me");
    setUser(me);
    toast(t("auth.accountCreated"), "success");
    setTimeout(() => {
      location.href = me.has_company ? "/dashboard.html" : "/my-company.html?new=1";
    }, 380);
  } catch (err) {
    setBusy(false);
    showBanner(err.message || t("auth.registrationFailed"));
  }
}

/* ── FORGOT ────────────────────────────────────────────────── */
async function handleForgot(e) {
  e.preventDefault();
  const email = $("#email").value.trim();
  if (!validateEmail(email)) {
    setFieldInvalid($("#email"), true);
    return;
  }
  setBusy(true);
  try {
    const res = await api.post("/auth/forgot-password", { email }, { auth: false });
    showBanner(res.message || t("auth.resetSent"), "success");
    // Dev convenience: the backend returns the raw token outside production.
    if (res.dev_token) {
      setTimeout(
        () => showBanner(t("auth.devToken", { token: res.dev_token }), "success"),
        0
      );
    }
  } catch (err) {
    setBusy(false);
    showBanner(err.message || t("auth.requestFailed"));
  }
}

/* ── RESET ─────────────────────────────────────────────────── */
async function handleReset(e) {
  e.preventDefault();
  const token =
    new URLSearchParams(location.search).get("token") ||
    $("#token")?.value ||
    "";
  const password = $("#password").value;

  if (!token) {
    showBanner(t("auth.missingToken"));
    return;
  }
  if (!PASSWORD_RE.test(password)) {
    setFieldInvalid($("#password"), true);
    return;
  }

  setBusy(true);
  try {
    await api.post(
      "/auth/reset-password",
      { token, new_password: password },
      { auth: false }
    );
    toast(t("auth.passwordUpdated"), "success");
    setTimeout(() => (location.href = "/login.html"), 700);
  } catch (err) {
    setBusy(false);
    showBanner(err.message || t("auth.resetFailed"));
  }
}

/* ── Boot ──────────────────────────────────────────────────── */
function boot() {
  if (!form) return;
  wirePasswordToggles();

  // Live-validate: clear the error ring as the user edits.
  form.querySelectorAll("input").forEach((input) => {
    input.addEventListener("input", () => setFieldInvalid(input, false));
  });

  const btn = $("#submit-btn");
  if (btn) btn.dataset.orig = btn.innerHTML;

  if (mode === "login") form.addEventListener("submit", handleLogin);
  else if (mode === "register") form.addEventListener("submit", handleRegister);
  else if (mode === "forgot") form.addEventListener("submit", handleForgot);
  else if (mode === "reset") form.addEventListener("submit", handleReset);
}

document.addEventListener("DOMContentLoaded", boot);