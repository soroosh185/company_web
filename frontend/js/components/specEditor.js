/* ============================================================
   components/specEditor.js — key/value specifications editor
   Produces { key: value } (matches backend `specifications` JSON).
   ============================================================ */

import { esc } from "../core/dom.js";
import { t } from "../core/i18n.js";

export function mountSpecEditor(mount, initial = {}) {
  mount.classList.add("spec-editor");
  const rows = Object.entries(initial || {});

  const render = () => {
    mount.innerHTML = `
      ${rows
        .map(
          ([k, v], i) => `
        <div class="spec-row" data-i="${i}">
          <input class="input spec-key" value="${esc(k)}" placeholder="${esc(t("spec.propertyPlaceholder"))}" aria-label="${esc(t("spec.propertyAria"))}">
          <input class="input spec-value" value="${esc(v)}" placeholder="${esc(t("spec.valuePlaceholder"))}" aria-label="${esc(t("spec.valueAria"))}">
          <button type="button" class="rm-spec" aria-label="${esc(t("spec.removeAria"))}"><i class="ph ph-trash"></i></button>
        </div>`
        )
        .join("")}
      <button type="button" class="btn btn-ghost btn-sm" id="add-spec">
        <i class="ph ph-plus-circle"></i> ${esc(t("spec.add"))}
      </button>`;

    mount.querySelectorAll(".rm-spec").forEach((btn) => {
      btn.addEventListener("click", () => {
        rows.splice(parseInt(btn.closest(".spec-row").dataset.i, 10), 1);
        render();
      });
    });

    // Live-edit the backing array so getValue() stays fresh.
    mount.querySelectorAll(".spec-row").forEach((rowEl) => {
      const i = parseInt(rowEl.dataset.i, 10);
      rowEl.querySelector(".spec-key").addEventListener("input", (e) => {
        rows[i] = [e.target.value, rows[i][1]];
      });
      rowEl.querySelector(".spec-value").addEventListener("input", (e) => {
        rows[i] = [rows[i][0], e.target.value];
      });
    });

    mount.querySelector("#add-spec")?.addEventListener("click", () => {
      rows.push(["", ""]);
      render();
    });
  };

  render();

  return {
    /** Build the { key: value } object (skips empty rows). */
    getValue() {
      const out = {};
      rows.forEach(([k, v]) => {
        const key = String(k || "").trim();
        if (key) out[key] = String(v ?? "").trim();
      });
      return out;
    },
  };
}