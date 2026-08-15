/* ============================================================
   components/cards.js — HTML card templates (XSS-safe)
   ============================================================ */

import { esc, safeUrl, initials } from "../core/dom.js";
import { t } from "../core/i18n.js";

/** Category icon metadata for known slugs (backend `icon` field is the fallback). */
export const CAT_ICONS = {
  ai: { icon: "ph-sparkle", bg: "rgba(201,167,106,0.12)", color: "#e6cc96", glow: "rgba(201,167,106,0.16)" },
  "cloud-infrastructure": { icon: "ph-cloud", bg: "rgba(157,184,207,0.12)", color: "#c8d9e9", glow: "rgba(157,184,207,0.16)" },
  "consumer-electronics": { icon: "ph-device-mobile", bg: "rgba(157,184,207,0.1)", color: "#bcd0e2", glow: "rgba(157,184,207,0.14)" },
  "industrial-machinery": { icon: "ph-cpu", bg: "rgba(217,164,94,0.12)", color: "#e6b97a", glow: "rgba(217,164,94,0.16)" },
  "renewable-energy": { icon: "ph-bolt", bg: "rgba(127,182,154,0.12)", color: "#93cdac", glow: "rgba(127,182,154,0.16)" },
  "medical-technology": { icon: "ph-activity", bg: "rgba(157,184,207,0.12)", color: "#c8d9e9", glow: "rgba(157,184,207,0.16)" },
  automotive: { icon: "ph-car", bg: "rgba(217,164,94,0.12)", color: "#e6b97a", glow: "rgba(217,164,94,0.16)" },
  "software-saas": { icon: "ph-code", bg: "rgba(201,167,106,0.12)", color: "#e6cc96", glow: "rgba(201,167,106,0.16)" },
};

export const catMeta = (slug) =>
  CAT_ICONS[slug] || {
    icon: "ph-squares-four",
    bg: "rgba(201,167,106,0.12)",
    color: "#e6cc96",
    glow: "rgba(201,167,106,0.16)",
  };

export function companyCard(c) {
  const cover = safeUrl(c.cover);
  const logo = safeUrl(c.logo);
  const country =
    c.country || c.city
      ? `<span class="chip"><i class="ph ph-map-pin"></i> ${esc(
          [c.city, c.country].filter(Boolean).join(", ")
        )}</span>`
      : "";
  const booth = c.booth_number
    ? `<span class="chip accent"><i class="ph ph-bounding-box"></i> ${esc(
        t("company.boothChip", { booth: c.booth_number })
      )}</span>`
    : "";

  return `
    <a class="company-card" href="/company.html?slug=${encodeURIComponent(c.slug)}">
      <div class="cc-cover">
        ${cover ? `<img src="${esc(cover)}" alt="${esc(t("common.altCover", { name: c.name }))}" loading="lazy">` : ""}
        <div class="cc-logo">
          ${logo ? `<img src="${esc(logo)}" alt="${esc(t("common.altLogo", { name: c.name }))}" loading="lazy">` : esc(initials(c.name))}
        </div>
      </div>
      <div class="cc-body">
        <h3 class="cc-name">${esc(c.name)}</h3>
        <div class="cc-chips">${country}${booth}</div>
        <p class="cc-desc">${esc(c.description || t("company.memberFallback"))}</p>
      </div>
      <div class="cc-foot">
        <span><i class="ph ph-package"></i> ${t("common.productsCount", { count: c.product_count ?? 0 })}</span>
        <span class="arrow-link">${esc(t("common.viewProfile"))} <i class="ph ph-arrow-right"></i></span>
      </div>
    </a>`;
}

export function productCard(p) {
  const img = safeUrl(p.main_image);
  const cat = p.category_name;
  const brand = [p.brand, p.model].filter(Boolean).join(" · ");

  return `
    <a class="product-card" href="/product.html?slug=${encodeURIComponent(p.slug)}">
      <div class="pc-thumb">
        ${
          cat
            ? `<span class="chip accent pc-cat"><i class="ph ph-tag"></i> ${esc(cat)}</span>`
            : ""
        }
        ${
          img
            ? `<img src="${esc(img)}" alt="${esc(p.title)}" loading="lazy">`
            : `<div class="pc-ph"><i class="ph ph-cube"></i></div>`
        }
      </div>
      <div class="pc-body">
        <h3 class="pc-title">${esc(p.title)}</h3>
        ${brand ? `<div class="pc-brand">${esc(brand)}</div>` : ""}
        <div class="pc-foot">
          <span class="pc-company">
            <span class="pc-avatar">${esc(initials(p.company_name))}</span>
            ${esc(p.company_name || "")}
          </span>
          <span class="arrow-link">${esc(t("common.view"))} <i class="ph ph-arrow-right"></i></span>
        </div>
      </div>
    </a>`;
}

export function categoryCard(cat) {
  const meta = catMeta(cat.slug);
  return `
    <a class="category-card" href="/products.html?category=${encodeURIComponent(
      cat.slug
    )}"
       style="--icon-bg: ${meta.bg}; --icon-color: ${meta.color}; --glow-c: ${meta.glow}">
      <div class="cat-icon"><i class="ph ${meta.icon}"></i></div>
      <h3>${esc(cat.name)}</h3>
      <p>${esc(cat.description || "")}</p>
      <div class="cat-count">${t("common.productsCount", { count: cat.product_count ?? 0 })}</div>
    </a>`;
}

export function skeletonCards(n = 6, withAvatar = true) {
  const avatar = withAvatar ? `<div class="skeleton skel-avatar"></div>` : "";
  const body = Array.from({ length: n })
    .map(
      () => `
      <div class="skel-card">
        <div class="skeleton skel-cover"></div>
        ${avatar}
        <div class="skeleton skel-line" style="width:70%"></div>
        <div class="skeleton skel-line" style="width:45%"></div>
      </div>`
    )
    .join("");
  return `<div class="grid grid-3">${body}</div>`;
}

/** Full-page loading / error / empty state block. */
export function stateBlock({ icon = "ph-info", title, message, actions = "" }) {
  return `
    <div class="state">
      <div class="state-icon"><i class="ph ${icon}"></i></div>
      <h3>${esc(title)}</h3>
      <p>${esc(message)}</p>
      ${actions ? `<div class="state-actions">${actions}</div>` : ""}
    </div>`;
}

export function errorState(retryFn) {
  return stateBlock({
    icon: "ph-warning-circle",
    title: t("card.errorTitle"),
    message: t("card.errorMsg"),
    actions: `<button class="btn btn-outline-gold" data-retry>${esc(t("common.retry"))}</button>`,
  });
}