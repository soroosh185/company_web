/* ============================================================
   components/modal.js — accessible confirm / info dialog
   ============================================================ */

import { t } from "../core/i18n.js";

export function openModal({ title, message, confirmLabel, cancelLabel, danger = false, onConfirm }) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <button class="modal-close" aria-label="${t("common.close")}"><i class="ph ph-x"></i></button>
        <h3 class="modal-h3" id="modal-title">${title}</h3>
        <p>${message}</p>
        <div class="modal-actions">
          <button class="btn btn-ghost" data-act="cancel">${cancelLabel || t("common.cancel")}</button>
          <button class="btn ${danger ? "btn-danger" : "btn-primary"}" data-act="confirm">${confirmLabel || t("common.confirm")}</button>
        </div>
      </div>`;

    const cleanup = () => {
      overlay.remove();
      document.removeEventListener("keydown", onKey);
    };

    const onKey = (e) => {
      if (e.key === "Escape") {
        cleanup();
        resolve(false);
      }
    };

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) {
        cleanup();
        resolve(false);
        return;
      }
      const act = e.target.closest("[data-act]");
      if (!act) return;
      cleanup();
      resolve(act.dataset.act === "confirm");
    });

    document.addEventListener("keydown", onKey);
    document.body.appendChild(overlay);
    // Focus the primary action after the overlay paints.
    requestAnimationFrame(() => {
      overlay.querySelector('[data-act="confirm"]')?.focus();
    });
  });
}