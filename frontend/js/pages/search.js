/* ============================================================
   pages/search.js — global search
   Backend: GET /search?q=&kind=companies|products|all&limit
   ============================================================ */

import { api } from "../core/api.js";
import { $, esc, qs } from "../core/dom.js";
import { toast } from "../core/toast.js";
import { companyCard, productCard, stateBlock } from "../components/cards.js";
import { initReveals } from "../core/animate.js";
import { t, subscribeI18n, initI18n } from "../core/i18n.js";

const resultsRoot = $("#search-results");
const tabsRoot = $("#result-tabs");

const state = {
  q: qs("q") || "",
  kind: qs("kind") || "all",
};

const KINDS = [
  ["all", "catalog.allResults"],
  ["companies", "catalog.sectionCompanies"],
  ["products", "catalog.sectionProducts"],
];

function syncURL() {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.kind !== "all") params.set("kind", state.kind);
  const q = params.toString();
  history.replaceState(null, "", `/search.html${q ? `?${q}` : ""}`);
}

function renderTabs(counts) {
  if (!tabsRoot) return;
  tabsRoot.innerHTML = KINDS.map(([kind, labelKey]) => {
    const count = kind === "all" ? counts.all : counts[kind] ?? 0;
    return `<button class="result-tab ${state.kind === kind ? "active" : ""}" data-kind="${kind}" role="tab"
              aria-selected="${state.kind === kind ? "true" : "false"}">
              ${esc(t(labelKey))} <span class="count">${count}</span>
            </button>`;
  }).join("");
  tabsRoot.querySelectorAll("[data-kind]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.kind = btn.dataset.kind;
      syncURL();
      load();
    });
  });
}

async function load() {
  if (!resultsRoot) return;

  const trimmed = state.q.trim();
  if (!trimmed) {
    resultsRoot.innerHTML = stateBlock({
      icon: "ph-magnifying-glass",
      title: t("catalog.searchTitle"),
      message: t("catalog.typeIntro"),
    });
    if (tabsRoot) tabsRoot.innerHTML = "";
    return;
  }

  const params = new URLSearchParams({
    q: trimmed,
    kind: state.kind,
    limit: "24",
  });
  resultsRoot.innerHTML = stateBlock({
    icon: "ph-hourglass",
    title: t("catalog.searching"),
    message: t("catalog.lookingFor", { q: trimmed }),
  });

  try {
    const data = await api.get(`/search?${params.toString()}`);
    const companies = data.companies || [];
    const products = data.products || [];

    renderTabs({
      all: companies.length + products.length,
      companies: companies.length,
      products: products.length,
    });

    if (!companies.length && !products.length) {
      resultsRoot.innerHTML = stateBlock({
        icon: "ph-magnifying-glass",
        title: t("catalog.noResultsFor", { q: trimmed }),
        message: t("catalog.tryBroader"),
        actions: `<a class="btn btn-outline-gold" href="/categories.html">${esc(
          t("catalog.browseCategories")
        )}</a>`,
      });
      return;
    }

    let out = "";
    if (state.kind !== "products" && companies.length) {
      out += `<div class="section-kicker">${esc(t("catalog.sectionCompanies"))} <span style="color:var(--text-3)">(${companies.length})</span></div>
              <div class="grid grid-3" style="margin-bottom:40px">${companies
                .map(companyCard)
                .join("")}</div>`;
    }
    if (state.kind !== "companies" && products.length) {
      out += `<div class="section-kicker">${esc(t("catalog.sectionProducts"))} <span style="color:var(--text-3)">(${products.length})</span></div>
              <div class="grid grid-3">${products.map(productCard).join("")}</div>`;
    }
    resultsRoot.innerHTML = out;
    initReveals();
  } catch (err) {
    resultsRoot.innerHTML = stateBlock({
      icon: "ph-warning-circle",
      title: t("catalog.searchFailed"),
      message: err.message || t("common.pleaseTryAgain"),
      actions: `<button class="btn btn-outline-gold" data-retry>${esc(t("common.retry"))}</button>`,
    });
    resultsRoot.querySelector("[data-retry]")?.addEventListener("click", load);
  }
}

function boot() {
  const input = $("#search-input");
  if (input) {
    input.value = state.q;
    // Live re-search as the user types (debounced).
    input.addEventListener("input", () => {
      state.q = input.value;
      state.kind = "all";
      clearTimeout(boot._t);
      boot._t = setTimeout(load, 350);
    });
  }
  load();
}

document.addEventListener("DOMContentLoaded", () => initI18n().then(boot));

/* Re-run the search with the current query in the new language. */
subscribeI18n(() => {
  const input = $("#search-input");
  if (input) state.q = input.value;
  load();
});