/* ============================================================
   pages/categories.js — category overview
   Backend: GET /categories
   ============================================================ */

import { api } from "../core/api.js";
import { $, esc, qs } from "../core/dom.js";
import { toast } from "../core/toast.js";
import { categoryCard, skeletonCards } from "../components/cards.js";
import { paginationHTML, bindPagination } from "../components/pagination.js";
import { t, subscribeI18n, initI18n } from "../core/i18n.js";

const grid = $("#categories-grid");
const paginationRoot = $("#categories-pagination");

// The backend /categories endpoint returns the full flat list (it isn't
// paginated), so as the taxonomy grows we'd otherwise render every card
// in one shot. Paginate on the client instead, reusing the same
// pagination component the companies/products pages use.
const PAGE_SIZE = 24;
let allCategories = null; // cached after first successful fetch
let page = parseInt(qs("page"), 10) || 1;

function renderPage() {
  if (!grid || !allCategories) return;

  if (!allCategories.length) {
    grid.innerHTML = `<p class="muted" style="text-align:center">${esc(
      t("catalog.noCategories")
    )}</p>`;
    if (paginationRoot) paginationRoot.innerHTML = "";
    return;
  }

  const pages = Math.max(1, Math.ceil(allCategories.length / PAGE_SIZE));
  page = Math.min(Math.max(1, page), pages);
  const start = (page - 1) * PAGE_SIZE;
  const slice = allCategories.slice(start, start + PAGE_SIZE);

  grid.innerHTML = `<div class="grid grid-3">${slice.map(categoryCard).join("")}</div>`;
  if (paginationRoot) {
    paginationRoot.innerHTML = paginationHTML(
      allCategories.length,
      page,
      PAGE_SIZE,
      "categories"
    );
  }
}

async function load() {
  if (!grid) return;
  grid.innerHTML = skeletonCards(6, false);
  try {
    allCategories = await api.get("/categories");
    renderPage();
  } catch (err) {
    grid.innerHTML = `<p class="muted" style="text-align:center;padding:40px 0">${esc(
      err.message || t("catalog.loadCategoriesFailed")
    )}</p>`;
    if (paginationRoot) paginationRoot.innerHTML = "";
    toast(t("catalog.loadCategoriesFailed"), "error");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  initI18n().then(load);
  bindPagination((p, label) => {
    if (label !== "categories") return;
    page = p;
    const params = new URLSearchParams(location.search);
    if (page > 1) params.set("page", String(page));
    else params.delete("page");
    const q = params.toString();
    history.replaceState(null, "", `/categories.html${q ? `?${q}` : ""}`);
    renderPage();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
});

/* Re-render the category grid (translated cards) in the active language. */
subscribeI18n(() => {
  if (allCategories) renderPage();
  else load();
});