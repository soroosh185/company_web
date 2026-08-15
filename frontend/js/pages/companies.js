/* ============================================================
   pages/companies.js — company directory
   Backend: GET /companies (page, page_size, country, city,
   search, sort) + GET /companies/countries.
   ============================================================ */

import { api, fetchMe } from "../core/api.js";
import { $, esc, debounce, qs } from "../core/dom.js";
import { companyCard, skeletonCards, stateBlock } from "../components/cards.js";
import { paginationHTML, bindPagination } from "../components/pagination.js";
import { initReveals } from "../core/animate.js";
import { t, subscribeI18n, initI18n } from "../core/i18n.js";

const PAGE_SIZE = 12;

const state = {
  page: 1,
  q: qs("q") || "",
  country: qs("country") || "",
  sort: qs("sort") || "name",
};

const grid = $("#companies-grid");
const paginationRoot = $("#companies-pagination");
const countEl = $("#companies-count");

function syncURL() {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.country) params.set("country", state.country);
  if (state.sort && state.sort !== "name") params.set("sort", state.sort);
  if (state.page > 1) params.set("page", String(state.page));
  const q = params.toString();
  history.replaceState(null, "", `/companies.html${q ? `?${q}` : ""}`);
}

function renderChips() {
  const chips = $("#filter-chips");
  if (!chips) return;
  const chipsHTML = [];
  if (state.q) {
    chipsHTML.push(`<span class="filter-chip">“${esc(state.q)}” <button data-clear="q" aria-label="${esc(t("catalog.clearSearch"))}">✕</button></span>`);
  }
  if (state.country) {
    chipsHTML.push(`<span class="filter-chip">${esc(state.country)} <button data-clear="country" aria-label="${esc(t("catalog.clearCountry"))}">✕</button></span>`);
  }
  chips.innerHTML = chipsHTML.join("");
  chips.querySelectorAll("[data-clear]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state[btn.dataset.clear] = "";
      state.page = 1;
      syncURL();
      loadCountries();
      load();
    });
  });
}

function renderCountries(countries) {
  const container = $("#country-filter");
  const chips = $("#country-chips");
  if (!container) return;

  const item = (c) =>
    `<button class="fg-item ${state.country === c ? "active" : ""}" data-country="${esc(c)}">
      <i class="ph ph-map-pin"></i> ${esc(c)}
    </button>`;
  const chip = (c) =>
    `<button class="country-chip ${state.country === c ? "active" : ""}" data-chip-country="${esc(c)}">${esc(c)}</button>`;

  container.innerHTML =
    `<button class="fg-item ${!state.country ? "active" : ""}" data-country="">${esc(
      t("catalog.allRegions")
    )}</button>` +
    countries.map(item).join("");

  if (chips) {
    chips.innerHTML = countries.slice(0, 8).map(chip).join("");
  }

  container.querySelectorAll("[data-country]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.country = btn.dataset.country;
      state.page = 1;
      syncURL();
      loadCountries();
      renderChips();
      load();
    });
  });
  chips?.querySelectorAll("[data-chip-country]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.country = btn.dataset.chipCountry;
      state.page = 1;
      syncURL();
      loadCountries();
      renderChips();
      load();
    });
  });
}

async function loadCountries() {
  try {
    const countries = await api.get("/companies/countries");
    renderCountries(countries);
  } catch {
    /* sidebar is a progressive enhancement */
  }
}

function renderSort() {
  const container = $("#sort-filter");
  if (!container) return;
  const opts = [
    ["name", t("catalog.sortName")],
    ["created_at", t("catalog.sortNewest")],
    ["updated_at", t("catalog.sortUpdated")],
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
  if (state.country) params.set("country", state.country);

  try {
    const data = await api.get(`/companies?${params.toString()}`);

    const from = data.total ? (data.page - 1) * data.page_size + 1 : 0;
    const to = Math.min(data.page * data.page_size, data.total);
    if (countEl) {
      countEl.textContent = data.total
        ? t("catalog.companiesCount", { from, to, total: data.total })
        : t("catalog.noCompanies");
    }

    if (!data.items.length) {
      grid.innerHTML = stateBlock({
        icon: "ph-buildings",
        title: t("catalog.noCompanies"),
        message: state.q || state.country
          ? t("catalog.clearFilters")
          : t("catalog.firstCompany"),
        actions: `<a class="btn btn-primary" href="/register.html"><i class="ph ph-plus-circle"></i> ${esc(t("catalog.addCompany"))}</a>`,
      });
    } else {
      grid.innerHTML = `<div class="grid grid-3">${data.items
        .map(companyCard)
        .join("")}</div>`;
    }

    paginationRoot.innerHTML = paginationHTML(
      data.total,
      data.page,
      data.page_size,
      "companies"
    );
    initReveals();
  } catch (err) {
    if (countEl) countEl.textContent = "";
    grid.innerHTML = stateBlock({
      icon: "ph-warning-circle",
      title: t("catalog.loadFailedCompanies"),
      message: err.message || t("common.pleaseTryAgain"),
      actions: `<button class="btn btn-outline-gold" data-retry>${esc(t("common.retry"))}</button>`,
    });
    grid.querySelector("[data-retry]")?.addEventListener("click", load);
  }
}

function boot() {
  initI18n().then(() => {
    renderSort();
    loadCountries();
    renderChips();
    load();

    const search = $("#companies-search");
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
  loadCountries();
  renderChips();
  load();
});