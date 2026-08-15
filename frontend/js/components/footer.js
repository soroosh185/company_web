/* ============================================================
   components/footer.js — site footer shell (i18n-aware)
   ============================================================ */

import { BRAND } from "../core/config.js";
import { esc, $ } from "../core/dom.js";
import { t, subscribeI18n } from "../core/i18n.js";

export function renderFooter() {
  const footer = document.querySelector("#footer");
  if (!footer) return;
  footer.className = "footer";

  const year = new Date().getFullYear();

  footer.innerHTML = `
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <a class="nav-logo" href="/index.html" aria-label="${esc(t("nav.homeAria", { brand: BRAND }))}">
            <span class="brand-mark"><i class="ph ph-globe-hemisphere-west"></i></span>
            <span>${BRAND}</span>
          </a>
          <p>${esc(t("footer.tagline"))}</p>
        </div>
        <div class="footer-col">
          <h4>${esc(t("footer.explore"))}</h4>
          <a href="/companies.html">${esc(t("nav.companies"))}</a>
          <a href="/products.html">${esc(t("nav.products"))}</a>
          <a href="/categories.html">${esc(t("nav.categories"))}</a>
          <a href="/search.html">${esc(t("nav.search"))}</a>
        </div>
        <div class="footer-col">
          <h4>${esc(t("footer.forCompanies"))}</h4>
          <a href="/register.html">${esc(t("footer.createFreeProfile"))}</a>
          <a href="/login.html">${esc(t("nav.signIn"))}</a>
          <a href="/dashboard.html">${esc(t("common.dashboard"))}</a>
          <a href="/my-products.html">${esc(t("footer.manageProducts"))}</a>
        </div>
        <div class="footer-col">
          <h4>${esc(t("footer.account"))}</h4>
          <a href="/profile.html">${esc(t("common.profile"))}</a>
          <a href="/my-company.html">${esc(t("nav.myCompany"))}</a>
          <a href="/settings.html">${esc(t("common.settings"))}</a>
        </div>
      </div>
      <div class="footer-bottom">
        <span>${esc(t("footer.rights", { year, brand: BRAND }))}</span>
        <span>${esc(t("footer.browseOnly"))}</span>
      </div>
    </div>`;
}

/* Re-render the footer when the language changes (no reload). */
subscribeI18n(renderFooter);