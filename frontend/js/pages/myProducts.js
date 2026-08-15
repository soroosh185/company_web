/* ============================================================
   pages/myProducts.js — list/manage owned products
   Backend: GET /dashboard (company + recent incl drafts),
   GET /products?company_id=… (published catalogue),
   DELETE /products/{id}.
   ============================================================ */

import { api } from "../core/api.js";
import { $, esc, safeUrl, formatDate } from "../core/dom.js";
import { toast } from "../core/toast.js";
import { stateBlock } from "../components/cards.js";
import { renderDashNav } from "../components/dashNav.js";
import { openModal } from "../components/modal.js";
import { t, initI18n, subscribeI18n } from "../core/i18n.js";

const listRoot = $("#products-list");
const metaEl = $("#catalogue-meta");

function adminRow(p) {
  const published = p.is_published !== false;
  return `
    <div class="admin-row" data-id="${p.id}">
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
          ${esc(p.category_name || t("common.uncategorised"))}
          ${p.brand ? ` · ${esc(p.brand)}` : ""}
          · ${published ? `<span class="chip green" style="padding:2px 8px">${esc(t("common.published"))}</span>` : `<span class="chip red" style="padding:2px 8px">${esc(t("common.draft"))}</span>`}
          · ${formatDate(p.created_at, { year: "numeric", month: "short", day: "numeric" })}
        </span>
      </span>
      <span class="ar-actions">
        <a class="icon-btn" href="/product-form.html?id=${p.id}" aria-label="${esc(t("myProducts.editAria"))}"><i class="ph ph-pencil-simple"></i></a>
        <a class="icon-btn" href="/product.html?slug=${encodeURIComponent(p.slug)}" aria-label="${esc(t("myProducts.viewAria"))}"><i class="ph ph-eye"></i></a>
        <button class="icon-btn danger" data-delete="${p.id}" aria-label="${esc(t("myProducts.deleteAria"))}"><i class="ph ph-trash"></i></button>
      </span>
    </div>`;
}

async function removeProduct(id) {
  const confirmed = await openModal({
    title: t("myProducts.deleteTitle"),
    message: t("myProducts.deleteMsg"),
    confirmLabel: t("myProducts.deleteConfirm"),
    danger: true,
  });
  if (!confirmed) return;
  try {
    await api.del(`/products/${id}`);
    toast(t("myProducts.deleted"), "success");
    load();
  } catch (err) {
    toast(err.message || t("myProducts.deleteFailed"), "error");
  }
}

function renderProducts(products) {
  if (!listRoot) return;
  if (!products.length) {
    listRoot.innerHTML = stateBlock({
      icon: "ph-package",
      title: t("dash.noProductsTitle"),
      message: t("myProducts.noProductsMsg"),
      actions: `<a class="btn btn-primary" href="/product-form.html"><i class="ph ph-plus-circle"></i> ${esc(t("nav.addProduct"))}</a>`,
    });
    return;
  }

  listRoot.innerHTML = products.map(adminRow).join("");

  listRoot.querySelectorAll("[data-delete]").forEach((btn) => {
    btn.addEventListener("click", () => removeProduct(parseInt(btn.dataset.delete, 10)));
  });
}

function mergeCatalogue(published, recent) {
  const map = new Map();
  published.forEach((p) => map.set(p.id, p));
  (recent || []).forEach((p) => {
    if (!map.has(p.id)) map.set(p.id, p); // drafts surface via dashboard
  });
  return [...map.values()].sort(
    (a, b) => new Date(b.created_at) - new Date(a.created_at)
  );
}

async function load() {
  renderDashNav($("#dash-nav"));
  if (!listRoot) return;

  let companyId = null;
  let recent = [];
  try {
    const dash = await api.get("/dashboard");
    companyId = dash.company?.id;
    recent = dash.recent_products || [];
  } catch (err) {
    if (err.status === 404) {
      listRoot.innerHTML = stateBlock({
        icon: "ph-buildings",
        title: t("myProducts.createCompanyTitle"),
        message: t("myProducts.createCompanyMsg"),
        actions: `<a class="btn btn-primary" href="/my-company.html?new=1"><i class="ph ph-plus-circle"></i> ${esc(t("myProducts.createCompanyProfile"))}</a>`,
      });
      return;
    }
    listRoot.innerHTML = stateBlock({
      icon: "ph-warning-circle",
      title: t("myProducts.loadFailed"),
      message: err.message || t("common.pleaseTryAgain"),
      actions: `<button class="btn btn-outline-gold" data-retry>${esc(t("common.retry"))}</button>`,
    });
    listRoot.querySelector("[data-retry]")?.addEventListener("click", load);
    return;
  }

  let published = [];
  if (companyId) {
    try {
      const data = await api.get(
        `/products?company_id=${companyId}&page_size=100&sort=created_at`
      );
      published = data.items || [];
    } catch {
      /* published list is best-effort */
    }
  }

  const all = mergeCatalogue(published, recent);
  if (metaEl) {
    metaEl.textContent = t("myProducts.metaCount", { count: all.length });
  }
  renderProducts(all);
}

document.addEventListener("DOMContentLoaded", async () => {
  await initI18n();
  load();
});

/* Re-fetch the product list in the active language. */
subscribeI18n(load);