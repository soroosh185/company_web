/* ============================================================
   pages/product.js — product presentation page
   Backend: GET /products/{slug} (+ /products/{slug}/related)
   Features a Swiper gallery, structured spec table, videos,
   downloads and related products.
   ============================================================ */

import { api } from "../core/api.js";
import { $, esc, safeUrl, formatBytes, qs } from "../core/dom.js";
import { productCard, stateBlock } from "../components/cards.js";
import { initReveals } from "../core/animate.js";
import { t, subscribeI18n, initI18n } from "../core/i18n.js";

const root = $("#product-root");
const slug = qs("slug");
let current = null; // last loaded product (for re-render on lang change)
const swipers = []; // live Swiper instances to tear down before re-render

function galleryImages(p) {
  // main_image first, then the ordered gallery.
  const urls = [];
  if (p.main_image) urls.push(p.main_image);
  (p.images || []).forEach((img) => {
    if (safeUrl(img.url) && !urls.includes(img.url)) urls.push(img.url);
  });
  return urls;
}

async function initGallery(rootEl) {
  const mainEl = rootEl.querySelector("#pd-gallery-main");
  if (!mainEl) return;
  const { default: Swiper } = await import(
    "https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.mjs"
  );

  // Tear down previous instances so re-renders don't double-bind.
  swipers.splice(0).forEach((s) => s.destroy(true, true));

  const thumbsEl = rootEl.querySelector("#pd-gallery-thumbs");
  const thumbs = thumbsEl
    ? new Swiper(thumbsEl, {
        slidesPerView: "auto",
        spaceBetween: 8,
        watchSlidesProgress: true,
      })
    : null;
  if (thumbs) swipers.push(thumbs);

  const main = new Swiper(mainEl, {
    slidesPerView: 1,
    effect: "fade",
    fadeEffect: { crossFade: true },
    speed: 500,
    navigation: {
      nextEl: ".pd-gallery-next",
      prevEl: ".pd-gallery-prev",
    },
    thumbs: thumbs ? { swiper: thumbs } : undefined,
  });
  swipers.push(main);
}
function renderProduct(p) {
  const images = galleryImages(p);
  const gallerySlides = images.length
    ? images
        .map(
          (src) =>
            `<div class="swiper-slide"><img src="${esc(src)}" alt="${esc(
              p.title
            )}" loading="lazy"></div>`
        )
        .join("")
    : `<div class="swiper-slide"><div class="g-ph"><i class="ph ph-cube"></i></div></div>`;

  const thumbs = images
    .map(
      (src) =>
        `<div class="swiper-slide"><img src="${esc(src)}" alt="" loading="lazy"></div>`
    )
    .join("");

  // Structured spec table (never raw JSON).
  const specs = Object.entries(p.specifications || {});
  const specsHTML = specs.length
    ? `<div class="pd-block" data-reveal>
        <div class="block-title">${esc(t("product.specifications"))}</div>
        <div class="panel" style="padding:0;overflow:hidden">
          <table class="spec-table">
            <tbody>
              ${specs
                .map(
                  ([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>`
    : "";

  // Videos.
  const videosHTML = (p.videos || []).length
    ? `<div class="pd-block" data-reveal>
        <div class="block-title">${esc(t("product.videos"))}</div>
        <div class="grid grid-2">
          ${p.videos
            .map(
              (v) => `
            <div class="video-box">
              <video controls preload="none">
                <source src="${esc(v.url)}" />
              </video>
              ${
                v.title
                  ? `<p class="muted" style="padding:10px 14px;font-size:.88rem">${esc(v.title)}</p>`
                  : ""
              }
            </div>`
            )
            .join("")}
        </div>
      </div>`
    : "";

  // Downloads / files.
  const filesHTML = (p.files || []).length
    ? `<div class="pd-block" data-reveal>
        <div class="block-title">${esc(t("product.downloads"))}</div>
        <div class="downloads-list">
          ${p.files
            .map(
              (f) => `
            <a class="file-card" href="${esc(f.url)}" target="_blank" rel="noopener" download>
              <span class="fc-icon"><i class="ph ph-file-pdf"></i></span>
              <span class="fc-body">
                <span class="fc-name">${esc(f.file_name || (f.file_type || t("product.documentLabel")).toUpperCase())}</span>
                <span class="fc-meta">${esc((f.file_type || t("product.fileLabel")).toUpperCase())}${f.file_size ? ` · ${formatBytes(f.file_size)}` : ""}</span>
              </span>
              <i class="ph ph-download-simple" style="color:var(--gold)"></i>
            </a>`
            )
            .join("")}
        </div>
      </div>`
    : "";

  // Company card.
  const brandLine = [p.brand, p.model].filter(Boolean).join(" · ");
  const companyCardHTML = p.company_slug
    ? `<div class="pd-block" data-reveal>
        <div class="block-title">${esc(t("product.company"))}</div>
        <a class="pd-company-card" href="/company.html?slug=${encodeURIComponent(p.company_slug)}">
          <span class="pdc-logo">
            ${
              safeUrl(p.company_logo)
                ? `<img src="${esc(safeUrl(p.company_logo))}" alt="" loading="lazy">`
                : esc((p.company_name || "?")[0])
            }
          </span>
          <span>
            <span class="pdc-name">${esc(p.company_name || t("product.viewCompany"))}</span>
            <span class="pdc-meta">${esc(p.company_country || "")} · ${esc(t("product.viewProfile"))}</span>
          </span>
          <i class="ph ph-arrow-right" style="margin-inline-start:auto;color:var(--gold)"></i>
        </a>
      </div>`
    : "";
  root.innerHTML = `
    <div class="container pd-top">
      <div class="breadcrumbs" data-reveal>
        <a href="/index.html" data-i18n="common.home">Home</a> <span class="sep">/</span>
        <a href="/products.html" data-i18n="common.products">Products</a>
        ${
          p.category_name
            ? `<span class="sep">/</span> ${
                p.category_slug
                  ? `<a href="/products.html?category=${encodeURIComponent(p.category_slug)}">${esc(p.category_name)}</a>`
                  : `<span class="current">${esc(p.category_name)}</span>`
              }`
            : ""
        }
        <span class="sep">/</span> <span class="current">${esc(p.title)}</span>
      </div>

      <div class="detail-layout">
        <div data-reveal>
          <div class="gallery">
            <div class="swiper" id="pd-gallery-main">
              <div class="swiper-wrapper">${gallerySlides}</div>
            </div>
            ${
              thumbs
                ? `<div class="swiper gallery-thumbs" id="pd-gallery-thumbs" style="margin-top:12px"><div class="swiper-wrapper">${thumbs}</div></div>`
                : ""
            }
          </div>
        </div>

        <div data-reveal>
          <div class="detail-side-card">
            ${
              p.category_name
                ? `<span class="chip accent"><i class="ph ph-tag"></i> ${esc(p.category_name)}</span>`
                : ""
            }
            ${brandLine ? `<span class="chip ice" style="margin-inline-start:8px">${esc(brandLine)}</span>` : ""}
            <h1 class="pd-title">${esc(p.title)}</h1>
            <p style="color:var(--text-2);font-size:1.02rem;line-height:1.75">${esc(p.description || "")}</p>
            <div style="display:flex;gap:10px;margin-top:22px;flex-wrap:wrap">
              ${
                p.company_slug
                  ? `<a class="btn btn-ghost btn-sm" href="/company.html?slug=${encodeURIComponent(p.company_slug)}"><i class="ph ph-buildings"></i> ${esc(t("product.companyProfile"))}</a>`
                  : ""
              }
              <a class="btn btn-outline-gold btn-sm" href="/search.html?q=${encodeURIComponent(p.title)}">
                <i class="ph ph-magnifying-glass"></i> ${esc(t("product.findSimilar"))}</a>
            </div>
          </div>
        </div>
      </div>

      ${specsHTML}
      ${videosHTML}
      ${filesHTML}
      ${companyCardHTML}
    </div>

    <div class="container" id="related-wrap"></div>`;

  document.title = t("meta.pageTitle", { title: p.title });
  initGallery(root);
  initReveals();
}

async function renderRelated(p) {
  const wrap = $("#related-wrap");
  if (!wrap) return;
  try {
    const related = await api.get(
      `/products/${encodeURIComponent(p.slug)}/related`
    );
    if (!related.length) return;
    wrap.innerHTML = `
      <section class="section" style="padding-block:2rem 4rem">
        <div class="section-head" data-reveal>
          <div class="section-kicker">${esc(t("product.relatedKicker"))}</div>
          <h2 data-i18n-html="product.relatedTitle">You may also <em>explore</em></h2>
        </div>
        <div class="grid grid-3" data-reveal>${related.map(productCard).join("")}</div>
      </section>`;
    initReveals();
  } catch {
    /* related is progressive enhancement */
  }
}

function renderNotFound() {
  root.innerHTML = `
    <div class="container" style="padding:14vh 0">
      ${stateBlock({
        icon: "ph-cube",
        title: t("product.notFound"),
        message: t("product.notFoundMsg"),
        actions: `<a class="btn btn-primary" href="/products.html">${esc(t("product.browseProducts"))}</a>`,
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
    icon: "ph-package",
    title: t("product.loading"),
    message: t("product.preparing"),
  });

  try {
    const product = await api.get(`/products/${encodeURIComponent(slug)}`);
    current = product;
    renderProduct(product);
    renderRelated(product);
  } catch (err) {
    if (err.status === 404) {
      current = null;
      renderNotFound();
      return;
    }
    current = null;
    root.innerHTML = stateBlock({
      icon: "ph-warning-circle",
      title: t("product.loadFailed"),
      message: err.message || t("common.pleaseTryAgain"),
      actions: `<button class="btn btn-outline-gold" data-retry>${esc(t("common.retry"))}</button>`,
    });
    root.querySelector("[data-retry]")?.addEventListener("click", load);
  }
}

document.addEventListener("DOMContentLoaded", () => initI18n().then(load));

/* Re-render the product from cache when the language changes. */
subscribeI18n(() => {
  if (current) {
    renderProduct(current);
    renderRelated(current);
    initReveals();
  } else if (slug) {
    renderNotFound();
  }
});