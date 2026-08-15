/* ============================================================
   pages/profile.js — account profile view
   Backend: GET /auth/me, GET /dashboard (company info)
   ============================================================ */

import { api } from "../core/api.js";
import { $, esc, initials, formatDate } from "../core/dom.js";
import { stateBlock } from "../components/cards.js";
import { renderDashNav } from "../components/dashNav.js";
import { t, subscribeI18n, initI18n } from "../core/i18n.js";

const root = $("#profile-root");

function renderAccount(user) {
  return `
    <div class="panel" style="margin-bottom:22px">
      <div class="account-top">
        <div class="at-user">
          <span class="at-avatar">${esc(initials(user.full_name || user.email))}</span>
          <div>
            <h1>${esc(user.full_name || t("common.member"))}</h1>
            <div class="at-mail">${esc(user.email)}</div>
          </div>
        </div>
        <span class="chip accent">${esc(user.role)}</span>
      </div>

      <div class="info-list">
        <div class="info-item">
          <div class="ii-icon"><i class="ph ph-envelope-simple"></i></div>
          <div class="ii-body">
            <div class="ii-lbl">${esc(t("profile.emailLabel"))}</div>
            <div class="ii-val">${esc(user.email)}</div>
          </div>
        </div>
        <div class="info-item">
          <div class="ii-icon"><i class="ph ph-user"></i></div>
          <div class="ii-body">
            <div class="ii-lbl">${esc(t("profile.fullName"))}</div>
            <div class="ii-val">${esc(user.full_name || "—")}</div>
          </div>
        </div>
        <div class="info-item">
          <div class="ii-icon"><i class="ph ph-calendar-dots"></i></div>
          <div class="ii-body">
            <div class="ii-lbl">${esc(t("profile.memberSince"))}</div>
            <div class="ii-val">${formatDate(user.created_at, { year: "numeric", month: "long" })}</div>
          </div>
        </div>
        <div class="info-item">
          <div class="ii-icon"><i class="ph ph-shield-check"></i></div>
          <div class="ii-body">
            <div class="ii-lbl">${esc(t("profile.status"))}</div>
            <div class="ii-val">${user.is_active ? t("profile.active") : t("profile.suspended")}</div>
          </div>
        </div>
        <div class="info-item">
          <div class="ii-icon"><i class="ph ph-buildings"></i></div>
          <div class="ii-body">
            <div class="ii-lbl">${esc(t("profile.companyProfile"))}</div>
            <div class="ii-val">${
              user.has_company
                ? `<span class="chip green">${esc(t("profile.created"))}</span>`
                : `<span class="chip">${esc(t("profile.notCreated"))}</span>`
            }</div>
          </div>
        </div>
      </div>
    </div>`;
}

function renderCompany(company) {
  if (!company) return "";
  return `
    <div class="panel">
      <div class="panel-head">
        <h3>${esc(t("profile.companyPanel"))}</h3>
        <a class="btn btn-ghost btn-sm" href="/my-company.html"><i class="ph ph-pencil-simple"></i> ${esc(t("common.edit"))}</a>
      </div>
      <a class="pd-company-card" href="/company.html?slug=${encodeURIComponent(company.slug)}">
        <span class="pdc-logo">
          ${
            company.logo
              ? `<img src="${esc(company.logo)}" alt="" loading="lazy">`
              : esc((company.name || "?")[0])
          }
        </span>
        <span>
          <span class="pdc-name">${esc(company.name)}</span>
          <span class="pdc-meta">${esc([company.city, company.country].filter(Boolean).join(", "))} · ${t("common.productsCount", { count: company.product_count ?? 0 })}</span>
        </span>
        <i class="ph ph-arrow-right" style="margin-inline-start:auto;color:var(--gold)"></i>
      </a>
      <div style="margin-top:16px">
        <a class="btn btn-ghost btn-sm" href="/my-products.html"><i class="ph ph-package"></i> ${esc(t("profile.manageProducts"))}</a>
      </div>
    </div>`;
}

async function load() {
  renderDashNav($("#dash-nav"));
  if (!root) return;
  root.innerHTML = `<div class="panel"><div class="skeleton" style="height:260px"></div></div>`;

  try {
    const user = await api.get("/auth/me");
    let company = null;
    try {
      const dash = await api.get("/dashboard");
      company = dash.company;
    } catch {
      /* no company */
    }
    root.innerHTML = renderAccount(user) + renderCompany(company);
  } catch (err) {
    root.innerHTML = stateBlock({
      icon: "ph-warning-circle",
      title: t("profile.loadFailed"),
      message: err.message || t("common.pleaseTryAgain"),
      actions: `<button class="btn btn-outline-gold" data-retry>${esc(t("common.retry"))}</button>`,
    });
    root.querySelector("[data-retry]")?.addEventListener("click", load);
  }
}

document.addEventListener("DOMContentLoaded", () => initI18n().then(load));

/* Re-fetch the profile in the active language. */
subscribeI18n(load);