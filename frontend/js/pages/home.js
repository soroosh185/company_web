/* ============================================================
   pages/home.js — landing page
   Hero entrance, Three.js scene, marquee, featured companies
   (Swiper), categories, featured products, live stats.
   ============================================================ */

import { api } from "../core/api.js";
import { $, esc } from "../core/dom.js";
import { isReducedMotion } from "../core/dom.js";
import { toast } from "../core/toast.js";
import { countUp, initReveals } from "../core/animate.js";
import { companyCard, productCard, categoryCard, catMeta, skeletonCards } from "../components/cards.js";
import { t, subscribeI18n, initI18n } from "../core/i18n.js";

/* ── Hero entrance timeline ─────────────────────────────── */
function heroEntrance() {
  const gsap = window.gsap;
  const els = document.querySelectorAll("[data-hero]");
  if (!gsap || isReducedMotion() || !els.length) return;
  gsap.fromTo(
    els,
    { opacity: 0, y: 34 },
    {
      opacity: 1,
      y: 0,
      duration: 0.9,
      stagger: 0.12,
      ease: "power3.out",
      delay: 0.15,
    }
  );
}

/* ── Categories → marquee + grid ────────────────────────── */
// The homepage is a teaser, not the catalogue — cap how many category
// cards / marquee chips it renders so the page doesn't get heavier and
// heavier as the taxonomy grows. The full list still lives on
// /categories.html, which we link to below.
const HOME_CATEGORIES_LIMIT = 9;
const HOME_MARQUEE_LIMIT = 24;

async function loadCategories() {
  const grid = $("#home-categories");
  const track = $("#marquee-track");
  if (grid) grid.innerHTML = skeletonCards(3, false);
  try {
    const cats = await api.get("/categories");
    if (grid) {
      const shown = cats.slice(0, HOME_CATEGORIES_LIMIT);
      const moreLink =
        cats.length > HOME_CATEGORIES_LIMIT
          ? `<a class="btn btn-ghost" id="home-categories-more" href="/categories.html" style="margin-top:24px">
              ${esc(t("home.viewAllCategories"))} <i class="ph ph-arrow-right"></i>
            </a>`
          : "";
      grid.innerHTML =
        `<div class="grid grid-3">${shown.map((c) => categoryCard(c)).join("")}</div>` +
        (moreLink ? `<div style="text-align:center">${moreLink}</div>` : "");
    }
    if (track) {
      const items = cats.length
        ? cats.slice(0, HOME_MARQUEE_LIMIT)
        : [{ name: t("nav.search"), slug: "ai" }];
      // Duplicate the (capped) list so the CSS marquee loop is seamless.
      const base = items.map(
        (c) =>
          `<span class="marquee-item"><i class="ph ${catMeta(c.slug).icon}"></i> ${esc(
            c.name
          )}</span>`
      );
      track.innerHTML = base.join("") + base.join("");
    }
  } catch {
    if (grid) {
      grid.innerHTML = `<p class="muted" style="text-align:center">${esc(
        t("home.categoriesUnavailable")
      )}</p>`;
    }
    toast(t("catalog.loadCategoriesFailed"), "error");
  }
}

/* ── Featured companies (Swiper) ────────────────────────── */
let homeSwiper = null;

async function loadFeaturedCompanies() {
  const target = $("#featured-companies");
  const prev = $("#co-prev");
  const next = $("#co-next");
  if (!target) return;
  // Destroy the previous Swiper instance before rebuilding the DOM.
  if (homeSwiper) {
    homeSwiper.destroy(true, true);
    homeSwiper = null;
  }
  target.innerHTML = skeletonCards(3);
  try {
    const data = await api.get("/companies?page_size=6&sort=created_at");
    const items = data.items;
    const slides = items
      .map((c) => `<div class="swiper-slide">${companyCard(c)}</div>`)
      .join("");

    target.innerHTML = `<div class="swiper" id="companies-swiper">
      <div class="swiper-wrapper">${slides}</div>
      <div class="swiper-pagination"></div>
    </div>`;

    if (!items.length) {
      target.innerHTML =
        `<p class="muted" style="text-align:center">${esc(t("home.noCompanies"))}</p>`;
      return;
    }

    const { default: Swiper } = await import(
      "https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.mjs"
    );
    homeSwiper = new Swiper("#companies-swiper", {
      slidesPerView: 1,
      spaceBetween: 20,
      loop: items.length > 2,
      grabCursor: true,
      speed: 620,
      pagination: { el: ".swiper-pagination", clickable: true },
      breakpoints: {
        560: { slidesPerView: 1.15 },
        820: { slidesPerView: 2 },
        1080: { slidesPerView: 3 },
      },
    });
    prev?.addEventListener("click", () => homeSwiper?.slidePrev());
    next?.addEventListener("click", () => homeSwiper?.slideNext());
  } catch {
    if (target) {
      target.innerHTML = "";
    }
    toast(t("catalog.loadFailedCompanies"), "error");
  }
}

/* ── Featured products ──────────────────────────────────── */
async function loadFeaturedProducts() {
  const grid = $("#featured-products");
  if (!grid) return;
  grid.innerHTML = skeletonCards(6);
  try {
    const data = await api.get("/products?page_size=6");
    if (data.items.length) {
      grid.innerHTML = `<div class="grid grid-3">${data.items
        .map(productCard)
        .join("")}</div>`;
    } else {
      grid.innerHTML =
        `<p class="muted" style="text-align:center">${esc(t("home.noProducts"))}</p>`;
    }
    initReveals(); // re-scan for reveals inside newly injected cards
  } catch {
    toast(t("catalog.loadFailedProducts"), "error");
  }
}

/* ── Live stats ─────────────────────────────────────────── */
async function loadStats() {
  try {
    const [companies, products, categories] = await Promise.all([
      api.get("/companies?page_size=1"),
      api.get("/products?page_size=1"),
      api.get("/categories"),
    ]);
    countUp($("#stat-companies"), companies.total);
    countUp($("#stat-products"), products.total);
    countUp($("#stat-categories"), categories.length);
  } catch {
    /* stats are decorative; leave as-is */
  }
}

/* ── Boot ───────────────────────────────────────────────── */
async function boot() {
  await initI18n();
  heroEntrance();

  // Three.js hero (only on this page). Lazy: waits for idle.
  if ("requestIdleCallback" in window) {
    requestIdleCallback(() => import("../three/hero3d.js"));
  } else {
    setTimeout(() => import("../three/hero3d.js"), 150);
  }

  loadCategories();
  loadFeaturedCompanies();
  loadFeaturedProducts();
  loadStats();
}

document.addEventListener("DOMContentLoaded", boot);

/* Re-render dynamic home blocks when the language changes. */
subscribeI18n(() => {
  loadCategories();
  loadFeaturedCompanies();
  loadFeaturedProducts();
  loadStats();
});