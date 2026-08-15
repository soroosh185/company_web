/* ============================================================
   pages/settings.js — security & preferences
   Backend: POST /auth/change-password.
   Preferences (reduced motion) are stored locally.
   ============================================================ */

import { api, logout, clearSession } from "../core/api.js";
import { $, $$, esc } from "../core/dom.js";
import { toast } from "../core/toast.js";
import { renderDashNav } from "../components/dashNav.js";
import { t } from "../core/i18n.js";

const root = $("#settings-root");
const PASSWORD_RE = /^(?=.*\d).{8,128}$/;
const MOTION_KEY = "atlas_reduced_motion";

function renderPage() {
  const reduced = localStorage.getItem(MOTION_KEY) === "1";

  root.innerHTML = `
    <div class="panel" style="margin-bottom:22px">
      <div class="panel-head"><h3 data-i18n="settings.security">${esc(t("settings.security"))}</h3></div>
      <form id="password-form" class="profile-form" novalidate>
        <div class="field">
          <label for="current_password"><span data-i18n="settings.currentPassword">${esc(t("settings.currentPassword"))}</span> <span class="req">*</span></label>
          <div class="password-wrap">
            <input class="input" type="password" id="current_password" autocomplete="current-password" required />
            <button type="button" class="pw-toggle" data-toggle-pw aria-label="${esc(t("auth.showPassword"))}" data-i18n-attr="aria-label:auth.showPassword"><i class="ph ph-eye"></i></button>
          </div>
          <span class="field-error" data-i18n="settings.required">${esc(t("settings.required"))}</span>
        </div>
        <div class="field">
          <label for="new_password"><span data-i18n="settings.newPassword">${esc(t("settings.newPassword"))}</span> <span class="req">*</span></label>
          <div class="password-wrap">
            <input class="input" type="password" id="new_password" autocomplete="new-password" required />
            <button type="button" class="pw-toggle" data-toggle-pw aria-label="${esc(t("auth.showPassword"))}" data-i18n-attr="aria-label:auth.showPassword"><i class="ph ph-eye"></i></button>
          </div>
          <span class="field-error" data-i18n="settings.passwordRule">${esc(t("settings.passwordRule"))}</span>
        </div>
        <div class="field">
          <label for="confirm_password"><span data-i18n="settings.confirmPassword">${esc(t("settings.confirmPassword"))}</span> <span class="req">*</span></label>
          <div class="password-wrap">
            <input class="input" type="password" id="confirm_password" autocomplete="new-password" required />
            <button type="button" class="pw-toggle" data-toggle-pw aria-label="${esc(t("auth.showPassword"))}" data-i18n-attr="aria-label:auth.showPassword"><i class="ph ph-eye"></i></button>
          </div>
          <span class="field-error" data-i18n="settings.passwordsMismatch">${esc(t("settings.passwordsMismatch"))}</span>
        </div>
        <button class="btn btn-primary" type="submit" id="pw-submit"><span data-i18n="settings.updatePassword">${esc(t("settings.updatePassword"))}</span></button>
        <p class="form-hint" style="margin-top:10px" data-i18n="settings.passwordWarning">
          ${esc(t("settings.passwordWarning"))}
        </p>
      </form>
    </div>

    <div class="panel" style="margin-bottom:22px">
      <div class="panel-head"><h3 data-i18n="settings.display">${esc(t("settings.display"))}</h3></div>
      <label class="checkline">
        <input type="checkbox" id="motion-toggle" ${reduced ? "checked" : ""} />
        <span data-i18n="settings.reduceMotion">${esc(t("settings.reduceMotion"))}</span>
      </label>
      <p class="form-hint" style="margin-top:8px" data-i18n="settings.motionHint">${esc(t("settings.motionHint"))}</p>
    </div>

    <div class="panel">
      <div class="panel-head"><h3 data-i18n="settings.session">${esc(t("settings.session"))}</h3></div>
      <button class="btn btn-danger" id="signout-btn">
        <i class="ph ph-sign-out"></i> <span data-i18n="settings.signOutDevice">${esc(t("settings.signOutDevice"))}</span>
      </button>
    </div>`;

  wire();
}

function wire() {
  // Password toggles.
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

  // Motion preference.
  $("#motion-toggle")?.addEventListener("change", (e) => {
    localStorage.setItem(MOTION_KEY, e.target.checked ? "1" : "0");
    document.documentElement.classList.toggle("reduced-motion", e.target.checked);
    toast(e.target.checked ? t("settings.motionEnabled") : t("settings.motionRestored"), "info");
  });

  // Change password.
  $("#password-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const current = $("#current_password").value;
    const next = $("#new_password").value;
    const confirm = $("#confirm_password").value;

    let ok = true;
    if (!current) {
      $("#current_password").closest(".field").classList.add("invalid");
      ok = false;
    }
    if (!PASSWORD_RE.test(next)) {
      $("#new_password").closest(".field").classList.add("invalid");
      ok = false;
    }
    if (next !== confirm) {
      $("#confirm_password").closest(".field").classList.add("invalid");
      ok = false;
    }
    if (!ok) return;

    const btn = $("#pw-submit");
    btn.disabled = true;
    try {
      await api.post("/auth/change-password", {
        current_password: current,
        new_password: next,
      });
      toast(t("settings.passwordChanged"), "success");
      await logout(false);
      setTimeout(() => (location.href = "/login.html"), 600);
    } catch (err) {
      btn.disabled = false;
      toast(err.message || t("settings.passwordChangeFailed"), "error");
    }
  });

  // Sign out (revokes the refresh token server-side).
  $("#signout-btn")?.addEventListener("click", async () => {
    try {
      await logout(false);
    } finally {
      clearSession();
      location.href = "/login.html";
    }
  });
}

async function boot() {
  await initI18n();
  renderDashNav($("#dash-nav"));
  renderPage();
}

import { initI18n } from "../core/i18n.js";

document.addEventListener("DOMContentLoaded", boot);