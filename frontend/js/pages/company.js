/* ============================================================
   pages/company.js — company profile (editorial layout)
   Backend: GET /companies/{slug} → CompanyDetailResponse
   ============================================================ */

import { api } from "../core/api.js";
import { $, esc, safeUrl, initials, qs } from "../core/dom.js";
import { productCard, stateBlock } from "../components/cards.js";
import { CONFIG } from "../core/config.js";
import { initReveals } from "../core/animate.js";
import { t, subscribeI18n, initI18n } from "../core/i18n.js";

const root = $("#company-root");
const slug = qs("slug");
let current = null; // last loaded company (for re-render on lang change)

function socialIcon(key) {
  return CONFIG.socialNetworks[key] || "ph-link";
}

function renderSidebar(c) {
  const items = [];

  if (c.website)
    items.push(`<div class="info-item">
      <div class="ii-icon"><i class="ph ph-globe-simple"></i></div>
      <div class="ii-body"><div class="ii-lbl">${esc(t("company.website"))}</div>
        <a class="ii-val" href="${esc(c.website)}" target="_blank" rel="noopener">${esc(c.website.replace(/^https?:\/\//, ""))}</a></div>
    </div>`);
  if (c.email)
    items.push(`<div class="info-item">
      <div class="ii-icon"><i class="ph ph-envelope-simple"></i></div>
      <div class="ii-body"><div class="ii-lbl">${esc(t("company.email"))}</div>
        <a class="ii-val" href="mailto:${esc(c.email)}">${esc(c.email)}</a></div>
    </div>`);
  if (c.phone)
    items.push(`<div class="info-item">
      <div class="ii-icon"><i class="ph ph-phone"></i></div>
      <div class="ii-body"><div class="ii-lbl">${esc(t("company.phone"))}</div>
        <a class="ii-val" href="tel:${esc(c.phone)}">${esc(c.phone)}</a></div>
    </div>`);
  if (c.country || c.city)
    items.push(`<div class="info-item">
      <div class="ii-icon"><i class="ph ph-map-pin"></i></div>
      <div class="ii-body"><div class="ii-lbl">${esc(t("company.location"))}</div>
        <div class="ii-val">${esc([c.city, c.country].filter(Boolean).join(", "))}</div></div>
    </div>`);
  if (c.address)
    items.push(`<div class="info-item">
      <div class="ii-icon"><i class="ph ph-buildings"></i></div>
      <div class="ii-body"><div class="ii-lbl">${esc(t("company.address"))}</div>
        <div class="ii-val">${esc(c.address)}</div></div>
    </div>`);
  if (c.booth_number)
    items.push(`<div class="info-item">
      <div class="ii-icon"><i class="ph ph-bounding-box"></i></div>
      <div class="ii-body"><div class="ii-lbl">${esc(t("company.booth"))}</div>
        <div class="ii-val">${esc(c.booth_number)}</div></div>
    </div>`);
  if (c.founded_year)
    items.push(`<div class="info-item">
      <div class="ii-icon"><i class="ph ph-calendar-dots"></i></div>
      <div class="ii-body"><div class="ii-lbl">${esc(t("company.founded"))}</div>
        <div class="ii-val">${esc(String(c.founded_year))}</div></div>
    </div>`);

  const socials = Object.entries(c.social_links || {});
  const socialRow = socials.length
    ? `<div class="social-row">${socials
        .map(
          ([k, v]) =>
            `<a class="social-btn" href="${esc(v)}" target="_blank" rel="noopener" aria-label="${esc(k)}">
              <i class="ph ${socialIcon(k)}"></i></a>`
        )
        .join("")}</div>`
    : "";

  return `
    <aside class="detail-side-card">
      <h3>${esc(t("company.details"))}</h3>
      <div class="info-list">${items.join("")}</div>
      ${socialRow}
      <a class="btn btn-ghost btn-sm" style="width:100%;margin-top:18px"
         href="/search.html?q=${encodeURIComponent(c.name)}">
        <i class="ph ph-magnifying-glass"></i> ${esc(t("company.findInSearch"))}</a>
    </aside>`;
}
// A company with hundreds of products would otherwise render hundreds
// of product cards + gallery images on a single profile page. Cap what
// we render here and send the rest to the already-paginated products
// listing instead.
const COMPANY_PRODUCTS_LIMIT = 12;
const COMPANY_GALLERY_LIMIT = 12;

function renderCompany(c) {
  c = c || {};
  const cover = safeUrl(c.cover);
  const logo = safeUrl(c.logo);

  const meta = [];
  if (c.country || c.city)
    meta.push(`<span class="chip"><i class="ph ph-map-pin"></i> ${esc([c.city, c.country].filter(Boolean).join(", "))}</span>`);
  if (c.booth_number)
    meta.push(`<span class="chip accent"><i class="ph ph-bounding-box"></i> ${esc(
      t("company.boothChip", { booth: c.booth_number })
    )}</span>`);
  if (c.founded_year)
    meta.push(`<span class="chip ice"><i class="ph ph-calendar-dots"></i> ${esc(
      t("company.est", { year: c.founded_year })
    )}</span>`);
  meta.push(`<span class="chip"><i class="ph ph-package"></i> ${t("common.productsCount", { count: c.product_count ?? 0 })}</span>`);

  // "Gallery": collect every product's main image into an elegant mosaic
  // (capped — see COMPANY_GALLERY_LIMIT above).
  const galleryImages = (c.products || [])
    .map((p) => safeUrl(p.main_image))
    .filter(Boolean)
    .slice(0, COMPANY_GALLERY_LIMIT);
  const galleryHTML = galleryImages.length
    ? `<div class="cd-block" data-reveal>
        <div class="block-title">${esc(t("company.gallery"))}</div>
        <div class="media-grid">
          ${galleryImages.map((src) => `<div class="media-tile"><img src="${esc(src)}" alt="" loading="lazy"></div>`).join("")}
        </div>
      </div>`
    : "";

  const allProducts = c.products || [];
  const shownProducts = allProducts.slice(0, COMPANY_PRODUCTS_LIMIT);
  const viewAllHTML =
    allProducts.length > COMPANY_PRODUCTS_LIMIT
      ? `<a class="btn btn-ghost" style="margin-top:20px" href="/products.html?company_id=${encodeURIComponent(c.id)}">
          ${esc(t("company.viewAllProducts", { count: allProducts.length }))} <i class="ph ph-arrow-right"></i>
        </a>`
      : "";
  const productsHTML = allProducts.length
    ? `<div class="cd-block" data-reveal>
        <div class="block-title">${esc(t("company.productsSolutions"))}</div>
        <div class="grid grid-3">${shownProducts.map(productCard).join("")}</div>
        ${viewAllHTML}
      </div>`
    : "";

  root.innerHTML = `
    <section class="company-hero">
      <div class="ch-cover">
        ${cover ? `<img src="${esc(cover)}" alt="${esc(t("common.altCover", { name: c.name }))}">` : ""}
      </div>
      <div class="company-head">
        <div class="container">
          <div class="ch-logo" data-reveal>
            ${logo ? `<img src="${esc(logo)}" alt="${esc(t("common.altLogo", { name: c.name }))}">` : esc(initials(c.name))}
          </div>
          <div class="ch-info" data-reveal>
            <div class="breadcrumbs"><a href="/index.html" data-i18n="common.home">Home</a> <span class="sep">/</span>
              <a href="/companies.html" data-i18n="common.companies">Companies</a> <span class="sep">/</span>
              <span class="current">${esc(c.name)}</span></div>
            <h1>${esc(c.name)}</h1>
            <div class="ch-meta">${meta.join("")}</div>
          </div>
        </div>
      </div>
    </section>

    <div class="container cd-main">
      <div class="detail-layout">
        <div>
          <div class="cd-desc" data-reveal><p>${esc(c.description || t("company.memberFallback"))}</p></div>
          ${galleryHTML}
          ${productsHTML}
        </div>
        <div data-reveal>${renderSidebar(c)}</div>
      </div>
    </div>`;

  document.title = t("meta.pageTitle", { title: c.name });
}

function renderNotFound() {
  root.innerHTML = `
    <div class="container" style="padding:14vh 0">
      ${stateBlock({
        icon: "ph-buildings",
        title: t("company.notFound"),
        message: t("company.notFoundMsg"),
        actions: `<a class="btn btn-primary" href="/companies.html">${esc(t("company.browseCompanies"))}</a>`,
      })}
    </div>`;
}

async function load() {
  if (!root) return;
  if (!slug) {
    renderNotFound();
    return;
  }
  current = null;
  root.innerHTML = stateBlock({
    icon: "ph-buildings",
    title: t("company.loading"),
    message: t("company.reading"),
  });

  try {
    const company = await api.get(`/companies/${encodeURIComponent(slug)}`);
    current = company;
    renderCompany(company);
    initReveals();
  } catch (err) {
    if (err.status === 404) {
      current = null;
      renderNotFound();
      return;
    }
    current = null;
    root.innerHTML = stateBlock({
      icon: "ph-warning-circle",
      title: t("company.loadFailed"),
      message: err.message || t("common.pleaseTryAgain"),
      actions: `<button class="btn btn-outline-gold" data-retry>${esc(t("common.retry"))}</button>`,
    });
    root.querySelector("[data-retry]")?.addEventListener("click", load);
  }
}

document.addEventListener("DOMContentLoaded", () => initI18n().then(load));

/* Re-render the profile from cache when the language changes. */
subscribeI18n(() => {
  if (current) {
    renderCompany(current);
    initReveals();
  } else if (slug) {
    renderNotFound();
  }
});