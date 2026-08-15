/* ============================================================
   components/dashNav.js — reusable account-area navigation
   ============================================================ */

import { currentPageKey } from "./nav.js";
import { t, subscribeI18n } from "../core/i18n.js";

const LINKS = [
  { href: "/dashboard.html", key: "common.dashboard", icon: "ph-grid-four", page: "dashboard" },
  { href: "/profile.html", key: "common.profile", icon: "ph-user", page: "profile" },
  { href: "/my-company.html", key: "nav.myCompany", icon: "ph-buildings", page: "my-company" },
  { href: "/my-products.html", key: "nav.myProducts", icon: "ph-package", page: "my-products" },
  { href: "/product-form.html", key: "nav.addProduct", icon: "ph-plus-circle", page: "product-form" },
  { href: "/settings.html", key: "common.settings", icon: "ph-gear", page: "settings" },
];

export function renderDashNav(mount) {
  if (!mount) return;
  const cur = document.body.dataset.page || currentPageKey();

  mount.innerHTML = `
    <nav class="dash-nav" aria-label="${t("dash.eyebrowAccount")}">
      ${LINKS.map(
        (l) =>
          `<a href="${l.href}" class="${cur === l.page ? "active" : ""}">
             <i class="ph ${l.icon}"></i> ${t(l.key)}
           </a>`
      ).join("")}
    </nav>`;
}

/* Re-render the dashboard nav when the language changes. */
subscribeI18n(() => renderDashNav(document.querySelector("#dash-nav")));