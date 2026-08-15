/* ============================================================
   core/toast.js — auto-dismissing notifications
   ============================================================ */

import { esc, $ } from "./dom.js";

const ICONS = {
  success: "ph-check-circle",
  error: "ph-warning-circle",
  info: "ph-info",
};

export function toast(message, type = "info", duration = 3600) {
  let root = $(".toast-root");
  if (!root) {
    root = document.createElement("div");
    root.className = "toast-root";
    root.setAttribute("aria-live", "polite");
    document.body.appendChild(root);
  }

  const node = document.createElement("div");
  node.className = `toast ${type}`;
  node.innerHTML = `
    <span class="toast-icon ph ${ICONS[type] || ICONS.info}"></span>
    <span>${esc(message)}</span>`;
  root.appendChild(node);

  const dismiss = () => {
    node.classList.add("out");
    setTimeout(() => node.remove(), 360);
  };

  // Auto-dismiss (ux-guideline: 3-5s), plus click-to-dismiss.
  const timer = setTimeout(dismiss, duration);
  node.addEventListener("click", () => {
    clearTimeout(timer);
    dismiss();
  });
}

export default toast;