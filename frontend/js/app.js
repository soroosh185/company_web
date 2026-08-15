/* ============================================================
   app.js — global boot (loaded on every page before page scripts)
   Renders the shell, wires scroll chrome, preloader, page
   transitions, reveals, and runs auth guards declared via
   <body data-auth="required"> or data-auth="guest-only".
   ============================================================ */

import { renderNav } from "./components/nav.js";
import { renderFooter } from "./components/footer.js";
import {
  initReveals,
  hidePreloader,
  initPageTransitions,
} from "./core/animate.js";
import { $, isReducedMotion } from "./core/dom.js";
import { isAuthed, fetchMe } from "./core/api.js";
import { initI18n, applyI18n } from "./core/i18n.js";

function setMotionFlag() {
  document.documentElement.classList.toggle(
    "reduced-motion",
    isReducedMotion()
  );
}

function wireScrollChrome() {
  const nav = $("#navbar");
  const onScroll = () => {
    nav?.classList.toggle("is-scrolled", window.scrollY > 24);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

async function runAuthGuard() {
  const mode = document.body.dataset.auth;
  if (mode === "required") {
    if (!isAuthed()) {
      location.href =
        "/login.html?next=" +
        encodeURIComponent(location.pathname + location.search);
      return;
    }
    try {
      await fetchMe(); // refresh cached user
      renderNav(); // re-render with the fresh profile
    } catch {
      location.href =
        "/login.html?next=" +
        encodeURIComponent(location.pathname + location.search);
    }
  } else if (mode === "guest-only") {
    if (isAuthed()) {
      try {
        await fetchMe();
        if (!location.pathname.includes("reset-password")) {
          location.href = "/dashboard.html";
        }
      } catch {
        /* token invalid → treat as guest */
        location.href = "/login.html";
      }
    }
  }
}

async function boot() {
  setMotionFlag();

  // Load the active language before the shell renders so the nav,
  // footer and [data-i18n] content appear translated (no flash).
  await initI18n();
  applyI18n();

  renderNav();
  renderFooter();
  wireScrollChrome();

  // Reveal [data-reveal] sections as soon as the DOM/JS are ready.
  // IMPORTANT: this must NOT wait for the "load" event — "load" only
  // fires once every external resource (Google Fonts, icon CDN, swiper,
  // images…) has finished. On slower or restricted networks one of
  // those can stall for a long time (or forever), which used to leave
  // every section with [data-reveal]/[data-reveal-group] stuck at
  // opacity:0 — i.e. most of the homepage appeared broken/empty even
  // though the markup was there. Revealing right after boot fixes that.
  initReveals();

  // Preloader: hide after resources settle (with a floor so it reads).
  const started = performance.now();
  const finish = () => {
    const elapsed = performance.now() - started;
    setTimeout(hidePreloader, Math.max(0, 520 - elapsed));
  };
  if (document.readyState === "complete") finish();
  else window.addEventListener("load", finish, { once: true });
  // Safety net: never trap a user behind the loader.
  setTimeout(hidePreloader, 4000);

  initPageTransitions();

  await runAuthGuard();
}

document.addEventListener("DOMContentLoaded", boot);

/* Expose a small global for inline scripts / debugging. */
window.Atlas = { isReducedMotion: isReducedMotion };