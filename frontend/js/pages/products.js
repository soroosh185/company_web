/* ============================================================
   pages/products.js — product directory
   Backend: GET /products (page, page_size, category_id,
   company_id, search, brand, sort) + GET /categories.
   ============================================================ */

import { api, fetchMe } from "../core/api.js";
import { $, esc, debounce, qs } from "../core/dom.js";
import { toast } from "../core/toast.js";
import { productCard, skeletonCards, stateBlock } from "../components/cards.js";
import { paginationHTML, bindPagination } from "../components/pagination.js";
import { initReveals } from "../core/animate.js";
import { t, subscribeI18n, initI18n } from "../core/i18n.js";

const PAGE_SIZE = 12;

const rawCat = qs("category"); // slug form
let categoryBySlug = {};

const state = {
  page: 1,
  q: qs("q") || "",
  categoryId: null,
  companyId: qs("company_id") || "",
  brand: qs("brand") || "",
  sort: qs("sort") || "created_at",
};

const grid = $("#products-grid");
const paginationRoot = $("#products-pagination");
const countEl = $("#products-count");

function syncURL() {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.categoryId) {
    const cat = Object.values(categoryBySlug).find((c) => c.id === state.categoryId);
    if (cat) params.set("category", cat.slug);
  }
  if (state.brand) params.set("brand", state.brand);
  if (state.companyId) params.set("company_id", state.companyId);
  if (state.sort && state.sort !== "created_at") params.set("sort", state.sort);
  if (state.page > 1) params.set("page", String(state.page));
  const q = params.toString();
  history.replaceState(null, "", `/products.html${q ? `?${q}` : ""}`);
}

function renderChips() {
  const chips = $("#filter-chips");
  if (!chips) return;
  const list = [];
  if (state.q)
    list.push(`<span class="filter-chip">“${esc(state.q)}” <button data-clear="q">✕</button></span>`);
  if (state.categoryId && categoryBySlug) {
    const cat = Object.values(categoryBySlug).find((c) => c.id === state.categoryId);
    if (cat)
      list.push(`<span class="filter-chip"><i class="ph ph-squares-four"></i> ${esc(cat.name)} <button data-clear="categoryId">✕</button></span>`);
  }
  if (state.brand)
    list.push(`<span class="filter-chip"><i class="ph ph-copyright"></i> ${esc(state.brand)} <button data-clear="brand">✕</button></span>`);
  if (state.companyId)
    list.push(`<span class="filter-chip"><i class="ph ph-buildings"></i> ${esc(t("catalog.filteredByCompany"))} <button data-clear="companyId">✕</button></span>`);
  chips.innerHTML = list.join("");
  chips.querySelectorAll("[data-clear]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state[btn.dataset.clear] = btn.dataset.clear === "categoryId" ? null : "";
      state.page = 1;
      syncURL();
      loadCategories();
      load();
    });
  });
}

function renderCategories(cats) {
  const container = $("#category-filter");
  if (!container) return;
  container.innerHTML =
    `<button class="fg-item ${!state.categoryId ? "active" : ""}" data-cat="0">${esc(
      t("catalog.allCategories")
    )}</button>` +
    cats
      .map(
        (c) => `
      <button class="fg-item ${state.categoryId === c.id ? "active" : ""}" data-cat="${c.id}">
        <i class="ph ph-tag"></i> ${esc(c.name)}
        <span class="count">${c.product_count ?? 0}</span>
      </button>`
      )
      .join("");
  container.querySelectorAll("[data-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.categoryId = parseInt(btn.dataset.cat, 10) || null;
      state.page = 1;
      syncURL();
      renderCategories(cats);
      renderChips();
      load();
    });
  });
}

async function loadCategories() {
  try {
    const cats = await api.get("/categories");
    cats.forEach((c) => {
      categoryBySlug[c.slug] = c;
    });
    renderCategories(cats);
    if (rawCat && !state.categoryId && categoryBySlug[rawCat]) {
      state.categoryId = categoryBySlug[rawCat].id;
      syncURL();
      renderChips();
      load();
    }
  } catch {
    toast(t("catalog.loadCategoriesFailed"), "error");
  }
}

function renderBrands(brands) {
  const container = $("#brand-filter");
  if (!container) return;
  if (!brands.length) {
    container.innerHTML = `<p class="muted" style="font-size:.82rem">${esc(
      t("catalog.noBrandsHere")
    )}</p>`;
    return;
  }
  container.innerHTML = brands
    .map(
      (b) => `
      <button class="fg-item ${state.brand === b ? "active" : ""}" data-brand="${esc(b)}">
        <i class="ph ph-copyright"></i> ${esc(b)}
      </button>`
    )
    .join("");
  container.querySelectorAll("[data-brand]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.brand = btn.dataset.brand === state.brand ? "" : btn.dataset.brand;
      state.page = 1;
      syncURL();
      renderChips();
      load();
    });
  });
}

function renderSort() {
  const container = $("#sort-filter");
  if (!container) return;
  const opts = [
    ["created_at", t("catalog.sortNewest")],
    ["title", t("catalog.sortTitle")],
    ["brand", t("catalog.sortBrand")],
  ];
  container.innerHTML = opts
    .map(
      ([val, label]) =>
        `<button class="fg-item ${state.sort === val ? "active" : ""}" data-sort="${val}">${label}</button>`
    )
    .join("");
  container.querySelectorAll("[data-sort]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.sort = btn.dataset.sort;
      state.page = 1;
      syncURL();
      renderSort();
      load();
    });
  });
}
async function load() {
  if (!grid) return;
  grid.innerHTML = skeletonCards(PAGE_SIZE);

  const params = new URLSearchParams({
    page: String(state.page),
    page_size: String(PAGE_SIZE),
    sort: state.sort,
  });
  if (state.q) params.set("search", state.q);
  if (state.categoryId) params.set("category_id", String(state.categoryId));
  if (state.brand) params.set("brand", state.brand);
  if (state.companyId) params.set("company_id", state.companyId);

  try {
    const data = await api.get(`/products?${params.toString()}`);

    const from = data.total ? (data.page - 1) * data.page_size + 1 : 0;
    const to = Math.min(data.page * data.page_size, data.total);
    if (countEl) {
      countEl.textContent = data.total
        ? t("catalog.productsCount", { from, to, total: data.total })
        : t("catalog.noProducts");
    }

    if (!data.items.length) {
      grid.innerHTML = stateBlock({
        icon: "ph-package",
        title: t("catalog.noProducts"),
        message: state.q || state.categoryId || state.brand
          ? t("catalog.clearFilters")
          : t("catalog.noProductsYet"),
        actions: `<a class="btn btn-primary" href="/register.html"><i class="ph ph-user-plus"></i> ${esc(t("catalog.joinPublish"))}</a>`,
      });
    } else {
      grid.innerHTML = `<div class="grid grid-3">${data.items
        .map(productCard)
        .join("")}</div>`;
      const brands = [...new Set(data.items.map((p) => p.brand).filter(Boolean))].sort();
      renderBrands(brands);
    }

    paginationRoot.innerHTML = paginationHTML(
      data.total,
      data.page,
      data.page_size,
      "products"
    );
    initReveals();
  } catch (err) {
    if (countEl) countEl.textContent = "";
    grid.innerHTML = stateBlock({
      icon: "ph-warning-circle",
      title: t("catalog.loadFailedProducts"),
      message: err.message || t("common.pleaseTryAgain"),
      actions: `<button class="btn btn-outline-gold" data-retry>${esc(t("common.retry"))}</button>`,
    });
    grid.querySelector("[data-retry]")?.addEventListener("click", load);
  }
}

function boot() {
  initI18n().then(() => {
    renderSort();
    loadCategories();
    renderChips();
    load();

    const search = $("#products-search");
    if (search) {
      search.value = state.q;
      search.addEventListener(
        "input",
        debounce(() => {
          state.q = search.value.trim();
          state.page = 1;
          syncURL();
          renderChips();
          load();
        }, 350)
      );
    }

    bindPagination((page) => {
      state.page = page;
      syncURL();
      load();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    fetchMe().catch(() => {});
  });
}

document.addEventListener("DOMContentLoaded", boot);

/* Re-render filter labels + grid in the active language. */
subscribeI18n(() => {
  renderSort();
  loadCategories();
  renderChips();
  load();
});