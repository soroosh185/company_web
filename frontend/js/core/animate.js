/* ============================================================
   core/animate.js — GSAP wrapper
   Scroll reveals, staggered groups, count-ups, preloader,
   page transitions. Honors prefers-reduced-motion and cleans up
   its own ScrollTriggers when run more than once.
   ============================================================ */

import { isReducedMotion, $$, $ } from "./dom.js";
import { getLocale } from "./i18n.js";

export function getGsap() {
  return window.gsap || null;
}

export function prefersReduced() {
  return isReducedMotion();
}

let triggers = [];

/**
 * initReveals — reveal [data-reveal] elements on scroll and
 * stagger [data-reveal-group]… children.
 * Safe fallback: without GSAP everything becomes visible.
 */
export function initReveals() {
  const gsap = getGsap();

  // Kill previously created ScrollTriggers (idempotent re-init).
  triggers.forEach((st) => st.kill());
  triggers = [];

  const revealEls = $$("[data-reveal]");
  const groupEls = $$("[data-reveal-group]");

  if (!gsap || prefersReduced()) {
    revealEls.forEach((el) => Object.assign(el.style, { opacity: "", transform: "" }));
    groupEls.forEach((group) =>
      Array.from(group.children).forEach((c) =>
        Object.assign(c.style, { opacity: "", transform: "" })
      )
    );
    return;
  }

  if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

  revealEls.forEach((el) => {
    const tween = gsap.fromTo(
      el,
      { opacity: 0, y: 26 },
      {
        opacity: 1,
        y: 0,
        duration: 0.6,
        delay: parseFloat(el.dataset.delay || 0),
        ease: "power2.out",
        scrollTrigger: { trigger: el, start: "top 108%", once: true,},
      }
    );
    if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
  });

  groupEls.forEach((group) => {
    const tween = gsap.fromTo(
      Array.from(group.children),
      { opacity: 0, y: 20 },
      {
        opacity: 1,
        y: 0,
        duration: 0.5,
        stagger: 0.08,
        ease: "power2.out",
        scrollTrigger: { trigger: group, start: "top 108%", once: true,},
      }
    );
    if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
  });
}

/** Animated number count-up used by hero stats. */
export function countUp(el, target) {
  const gsap = getGsap();
  const fmt = (v) => Math.round(v).toLocaleString(getLocale());
  if (!gsap || prefersReduced() || !el) {
    if (el) el.textContent = fmt(target || 0);
    return;
  }
  const obj = { v: 0 };
  gsap.to(obj, {
    v: target || 0,
    duration: 1.6,
    ease: "power2.out",
    onUpdate: () => {
      el.textContent = fmt(obj.v);
    },
  });
}

/** Hide the preloader overlay. */
export function hidePreloader() {
  const loader = $(".preloader");
  if (!loader) return;
  loader.classList.add("hidden");
  setTimeout(() => loader.remove(), 700);
}

/* ─── Page transitions (GSAP wipe) ─────────────────────────── */

let transitionRoot = null;

function getOverlay() {
  if (!transitionRoot) {
    transitionRoot = document.createElement("div");
    transitionRoot.className = "page-transition";
    Object.assign(transitionRoot.style, {
      position: "fixed",
      inset: "0",
      zIndex: "350",
      background: "var(--bg-3)",
      transform: "translateY(101%)",
      pointerEvents: "none",
    });
    document.body.appendChild(transitionRoot);
  }
  return transitionRoot;
}

/** Internal-link clicks get a smooth wipe → navigate. */
export function initPageTransitions() {
  const gsap = getGsap();
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[href]");
    if (!link) return;
    const href = link.getAttribute("href");
    if (!href || !href.startsWith("/") || href === "/" || href.includes("#"))
      return;
    if (link.target === "_blank" || link.hasAttribute("download")) return;
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;

    if (!gsap || prefersReduced() || location.pathname === href.split("?")[0]) {
      return;
    }

    e.preventDefault();
    const overlay = getOverlay();
    gsap.set(overlay, { yPercent: 101 });
    gsap
      .timeline()
      .to(overlay, {
        yPercent: 0,
        duration: 0.4,
        ease: "power2.inOut",
        onComplete: () => {
          location.href = href;
        },
      });
  });

  // If we arrived via a transition, reveal the page from the wipe.
  if (sessionStorage.getItem("atlas_transition")) {
    sessionStorage.removeItem("atlas_transition");
    const overlay = getOverlay();
    overlay.style.y = "0";
    gsap?.to(overlay, {
      yPercent: -101,
      duration: 0.45,
      ease: "power2.inOut",
    });
  }
}

/** Programmatic navigation with the same wipe effect. */
export function navigate(href) {
  const gsap = getGsap();
  const page = $(".page");
  if (!gsap || prefersReduced() || !page) {
    location.href = href;
    return;
  }
  gsap.to(page, {
    opacity: 0,
    y: -12,
    duration: 0.24,
    ease: "power2.in",
    onComplete: () => {
      sessionStorage.setItem("atlas_transition", "1");
      location.href = href;
    },
  });
}

/** Magnetic hover micro-interaction (motion.csv: complex hover). */
export function magnetic(selector, strength = 0.25) {
  const gsap = getGsap();
  if (!gsap || prefersReduced()) return;
  $$(selector).forEach((el) => {
    const xTo = gsap.quickTo(el, "x", { duration: 0.4, ease: "elastic.out(1,0.4)" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.4, ease: "elastic.out(1,0.4)" });
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * strength);
      yTo((e.clientY - r.top - r.height / 2) * strength);
    });
    el.addEventListener("pointerleave", () => {
      xTo(0);
      yTo(0);
    });
  });
}