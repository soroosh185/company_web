/* ============================================================
   components/nav.js — top navigation shell + language switcher
   ============================================================ */

import { CONFIG, BRAND } from "../core/config.js";
import { getCachedUser, isAuthed, clearSession, setUser } from "../core/api.js";
import { $, $$, esc, initials } from "../core/dom.js";
import {
  t,
  getLang,
  setLanguage,
  LANGUAGES,
  subscribeI18n,
} from "../core/i18n.js";

const NAV_LINKS = [
  { href: "/index.html", key: "nav.home", icon: "ph-house" },
  { href: "/companies.html", key: "nav.companies", icon: "ph-buildings" },
  { href: "/products.html", key: "nav.products", icon: "ph-package" },
  { href: "/categories.html", key: "nav.categories", icon: "ph-squares-four" },
  { href: "/search.html", key: "nav.search", icon: "ph-magnifying-glass" },
];

export function currentPageKey() {
  const file = location.pathname.split("/").pop() || "index.html";
  const key = file.split(".")[0];
  if (key === "product-form" || key === "company-form") return "dashboard";
  return key === "index" ? "index" : key;
}

function renderLinks() {
  const cur = currentPageKey();
  return NAV_LINKS.map((l) => {
    const key = l.href.split("/").pop().split(".")[0];
    return `<a href="${l.href}" class="${cur === key ? "active" : ""}" aria-current="${
      cur === key ? "page" : "false"
    }"><i class="ph ${l.icon}"></i> ${esc(t(l.key))}</a>`;
  }).join("");
}

/* ── Language switcher ─────────────────────────────────── */
function renderLangSwitcher() {
  const current = getLang();
  const options = Object.entries(LANGUAGES)
    .map(
      ([code, meta]) => `
      <button type="button" class="lang-option" role="menuitem" data-lang="${code}"
              aria-current="${code === current ? "true" : "false"}">
        <span>${meta.label}</span>
        ${code === current ? '<i class="ph ph-check"></i>' : ""}
      </button>`
    )
    .join("");

  return `
    <div class="lang-switcher" id="lang-switcher">
      <button type="button" class="lang-btn" id="lang-btn" aria-haspopup="true"
              aria-expanded="false" aria-label="${esc(t("nav.chooseLanguage"))}">
        <i class="ph ph-translate"></i>
        <span class="lang-btn-label">${LANGUAGES[current].label}</span>
        <i class="lang-btn-caret ph ph-caret-down"></i>
      </button>
      <div class="lang-dropdown" role="menu" aria-label="${esc(t("nav.language"))}">
        ${options}
      </div>
    </div>`;
}

function wireLangSwitcher() {
  const sw = $("#lang-switcher");
  const btn = $("#lang-btn");
  if (!sw || !btn) return;

  const close = () => {
    sw.classList.remove("open");
    btn.setAttribute("aria-expanded", "false");
  };

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = sw.classList.toggle("open");
    btn.setAttribute("aria-expanded", String(open));
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".lang-switcher")) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });

  $$("[data-lang]", sw).forEach((opt) => {
    opt.addEventListener("click", () => {
      setLanguage(opt.dataset.lang);
    });
  });
}

function renderActions(user) {
  const authed = isAuthed();
  return `
    ${renderLangSwitcher()}
    ${
      authed
        ? `
      <a class="btn btn-ghost btn-sm link-hide-sm" href="/product-form.html">
        <i class="ph ph-plus-circle"></i> ${esc(t("nav.addProduct"))}
      </a>
      <div class="user-menu">
        <button class="user-avatar" id="user-avatar" aria-haspopup="true" aria-expanded="false"
                aria-label="${esc(t("nav.accountMenu"))}">${esc(initials(user?.full_name || user?.email || t("common.member")))}</button>
        <div class="user-dropdown" id="user-dropdown" role="menu">
          <div class="ud-head">
            <div class="ud-name">${esc(user?.full_name || t("common.member"))}</div>
            <div class="ud-mail">${esc(user?.email || "")}</div>
          </div>
          <a href="/dashboard.html" role="menuitem"><i class="ph ph-grid-four"></i> ${esc(t("common.dashboard"))}</a>
          <a href="/my-company.html" role="menuitem"><i class="ph ph-buildings"></i> ${esc(t("nav.myCompany"))}</a>
          <a href="/my-products.html" role="menuitem"><i class="ph ph-package"></i> ${esc(t("nav.myProducts"))}</a>
          <a href="/settings.html" role="menuitem"><i class="ph ph-gear"></i> ${esc(t("common.settings"))}</a>
          <button id="nav-logout" class="danger" role="menuitem">
            <i class="ph ph-sign-out"></i> ${esc(t("nav.signOut"))}
          </button>
        </div>
      </div>`
        : `
      <a class="btn btn-ghost btn-sm link-hide-sm" href="/login.html">${esc(t("nav.signIn"))}</a>
      <a class="btn btn-primary btn-sm link-hide-sm" href="/register.html">
        <i class="ph ph-user-plus"></i> ${esc(t("nav.joinFree"))}
      </a>`
    }
    <button class="burger" id="nav-burger" aria-label="${esc(t("nav.toggleMenu"))}" aria-expanded="false">
      <i class="ph ph-list"></i>
    </button>`;
}

export function renderNav() {
  const nav = document.querySelector("#navbar");
  if (!nav) return;
  nav.className = "nav";

  nav.innerHTML = `
    <div class="container nav-inner">
      <a class="nav-logo" href="/index.html" aria-label="${esc(t("nav.homeAria", { brand: BRAND }))}">
        <span class="brand-mark"><i class="ph ph-globe-hemisphere-west"></i></span>
        <span>${BRAND}</span>
      </a>
      <nav class="nav-links" id="nav-links" aria-label="${esc(t("nav.primaryLabel"))}">${renderLinks()}</nav>
      <div class="nav-actions">
        ${renderActions(getCachedUser())}
      </div>
    </div>`;

  wireNav();
}

function wireNav() {
  const links = $("#nav-links");
  const burger = $("#nav-burger");
  wireLangSwitcher();

  const closeMenu = () => {
    links?.classList.remove("open");
    burger?.setAttribute("aria-expanded", "false");
  };

  burger?.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    burger.setAttribute("aria-expanded", String(open));
  });

  // Close the mobile menu after choosing a destination.
  links?.addEventListener("click", (e) => {
    if (e.target.closest("a")) closeMenu();
  });

  // User dropdown.
  const avatar = $("#user-avatar");
  const dropdown = $("#user-dropdown");
  if (avatar && dropdown) {
    const toggle = (open) => {
      dropdown.classList.toggle("open", open);
      avatar.setAttribute("aria-expanded", String(open));
    };
    avatar.addEventListener("click", (e) => {
      e.stopPropagation();
      toggle(!dropdown.classList.contains("open"));
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".user-menu")) toggle(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") toggle(false);
    });
  }

  $("#nav-logout")?.addEventListener("click", () => {
    clearSession();
    setUser(null);
    location.href = "/login.html";
  });
}

/* Re-render the nav whenever the language changes (no reload). */
subscribeI18n(renderNav);