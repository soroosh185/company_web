/* ============================================================
   pages/dashboard.js — account dashboard
   Backend: GET /dashboard → { user, company, stats, recent_products }
   ============================================================ */

import { api, getCachedUser } from "../core/api.js";
import { $, esc, safeUrl, initials, formatDate } from "../core/dom.js";
import { stateBlock } from "../components/cards.js";
import { renderDashNav } from "../components/dashNav.js";
import { initReveals } from "../core/animate.js";
import { t, subscribeI18n, initI18n } from "../core/i18n.js";

const accountTop = $("#account-top");
const statGrid = $("#stat-grid");
const recentList = $("#recent-list");

function renderAccountTop(user, company) {
  if (!accountTop) return;
  accountTop.innerHTML = `
    <div class="at-user">
      <span class="at-avatar">${esc(initials(user.full_name || user.email))}</span>
      <div>
        <h1>${esc(user.full_name || t("common.member"))}</h1>
        <div class="at-mail">${esc(user.email)} · ${esc(
          t("dash.joined", {
            date: formatDate(user.created_at, { year: "numeric", month: "short" }),
          })
        )}</div>
      </div>
    </div>
    <div>
      ${
        company
          ? `<a class="btn btn-outline-gold btn-sm" href="/company.html?slug=${encodeURIComponent(company.slug)}"><i class="ph ph-eye"></i> ${esc(t("dash.viewPublicProfile"))}</a>`
          : `<a class="btn btn-primary btn-sm" href="/my-company.html"><i class="ph ph-plus-circle"></i> ${esc(t("dash.createCompany"))}</a>`
      }
    </div>`;
}

function renderStats(stats) {
  if (!statGrid) return;
  statGrid.innerHTML = `
    <div class="stat-card" style="--stat-glow:rgba(201,167,106,0.16)">
      <div class="num">${stats.products ?? 0}</div>
      <div class="lbl">${esc(t("dash.totalProducts"))}</div>
    </div>
    <div class="stat-card" style="--stat-glow:rgba(127,182,154,0.14)">
      <div class="num">${stats.published ?? 0}</div>
      <div class="lbl">${esc(t("dash.publishedStat"))}</div>
    </div>
    <div class="stat-card" style="--stat-glow:rgba(157,184,207,0.14)">
      <div class="num">${stats.drafts ?? 0}</div>
      <div class="lbl">${esc(t("dash.draftsStat"))}</div>
    </div>`;
}

function renderRecent(products) {
  if (!recentList) return;
  if (!products.length) {
    recentList.innerHTML = stateBlock({
      icon: "ph-package",
      title: t("dash.noProductsTitle"),
      message: t("dash.noProductsMsg"),
      actions: `<a class="btn btn-primary" href="/product-form.html"><i class="ph ph-plus-circle"></i> ${esc(t("dash.addProduct"))}</a>`,
    });
    return;
  }

  recentList.innerHTML = products
    .map(
      (p) => `
      <div class="admin-row">
        <span class="ar-thumb">
          ${
            safeUrl(p.main_image)
              ? `<img src="${esc(safeUrl(p.main_image))}" alt="" loading="lazy">`
              : `<i class="ph ph-cube"></i>`
          }
        </span>
        <span>
          <span class="ar-title">${esc(p.title)}</span>
          <span class="ar-meta">
            ${esc(p.category_name || t("common.uncategorised"))}${p.is_published ? "" : ` · ${esc(t("common.draft"))}`}
            · ${formatDate(p.created_at, { year: "numeric", month: "short", day: "numeric" })}
          </span>
        </span>
        <span class="ar-actions">
          <a class="icon-btn" href="/product-form.html?id=${p.id}" aria-label="${esc(t("dash.editAria"))}"><i class="ph ph-pencil-simple"></i></a>
          <a class="icon-btn" href="/product.html?slug=${encodeURIComponent(p.slug)}" aria-label="${esc(t("dash.viewAria"))}"><i class="ph ph-eye"></i></a>
        </span>
      </div>`
    )
    .join("");
}

async function load() {
  renderDashNav($("#dash-nav"));
  const content = accountTop?.parentElement;
  const joinedAt =
    getCachedUser()?.created_at || /* fallback to cached profile */ null;

  try {
    const data = await api.get("/dashboard");
    if (data.user) data.user.created_at = data.user.created_at || joinedAt;
    renderAccountTop(data.user, data.company);
    renderStats(data.stats);
    renderRecent(data.recent_products || []);
    initReveals();
  } catch (err) {
    if (err.status === 404) {
      // No company yet → guide the user to create one.
      const user = getCachedUser() || {};
      if (content) {
        content.innerHTML = `
          <div class="account-top">
            <div class="at-user">
              <span class="at-avatar">${esc(initials(user.full_name || user.email))}</span>
              <div>
                <h1>${esc(user.full_name || t("common.member"))}</h1>
                <div class="at-mail">${esc(user.email || "")}</div>
              </div>
            </div>
          </div>
          ${stateBlock({
            icon: "ph-buildings",
            title: t("dash.noCompanyTitle"),
            message: t("dash.noCompanyMsg"),
            actions: `<a class="btn btn-primary btn-lg" href="/my-company.html?new=1"><i class="ph ph-plus-circle"></i> ${esc(t("dash.createCompanyProfile"))}</a>`,
          })}`;
        return;
      }
    }
    if (content) {
      content.innerHTML = stateBlock({
        icon: "ph-warning-circle",
        title: t("dash.loadFailed"),
        message: err.message || t("common.pleaseTryAgain"),
        actions: `<button class="btn btn-outline-gold" data-retry>${esc(t("common.retry"))}</button>`,
      });
      content.querySelector("[data-retry]")?.addEventListener("click", load);
    }
  }
}

document.addEventListener("DOMContentLoaded", () => initI18n().then(load));

/* Re-fetch the dashboard in the active language. */
subscribeI18n(load);