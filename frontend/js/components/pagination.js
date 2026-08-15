/* ============================================================
   components/pagination.js — pagination controls
   Buttons delegate via a window-level handler each page installs.
   ============================================================ */

import { t } from "../core/i18n.js";

export function paginationHTML(total, page, pageSize, label) {
  if (!total) return "";
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return "";

  const btn = (p, html, disabled = false) =>
    `<button class="page-btn ${p === page ? "active" : ""}" data-page="${p}" ${
      disabled ? "disabled" : ""
    } aria-label="${t("pagination.pageAria", { page: p })}">${html}</button>`;

  let out = btn(page - 1, `<i class="ph ph-caret-left"></i>`, page <= 1);
  for (let p = 1; p <= pages; p++) {
    if (p === 1 || p === pages || Math.abs(p - page) <= 1) {
      out += btn(p, p);
    } else if (p === 2 || p === pages - 1) {
      out += `<span class="page-btn" aria-hidden="true">…</span>`;
    }
  }
  out += btn(page + 1, `<i class="ph ph-caret-right"></i>`, page >= pages);

  return `<nav class="pagination" data-label="${encodeURIComponent(
    label || ""
  )}" aria-label="${t("pagination.aria")}">${out}</nav>`;
}

/** Bind page-button clicks to a handler: onPage(page, label). */
export function bindPagination(onPage) {
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-page]");
    if (!btn || btn.disabled) return;
    const nav = btn.closest(".pagination");
    const page = parseInt(btn.dataset.page, 10);
    const label = nav ? decodeURIComponent(nav.dataset.label || "") : "";
    if (Number.isFinite(page)) onPage(page, label);
  });
}