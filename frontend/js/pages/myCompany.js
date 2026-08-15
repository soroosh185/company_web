/* ============================================================
   pages/myCompany.js — company profile management
   Backend: POST /companies (create), PATCH /companies/me (update),
   POST /companies/me/logo|cover?logo_url=, GET /dashboard (fetch).
   ============================================================ */

import { api } from "../core/api.js";
import { $, esc, initials } from "../core/dom.js";
import { toast } from "../core/toast.js";
import { renderDashNav } from "../components/dashNav.js";
import { mountDropzone } from "../components/upload.js";
import { CONFIG } from "../core/config.js";
import { t, initI18n } from "../core/i18n.js";

const root = $("#company-form-root");

let mode = "create"; // 'create' | 'edit'
let company = null;

const SOCIAL_FIELDS = ["linkedin", "x", "instagram", "youtube", "facebook", "github"];

function socialIcon(key) {
  return CONFIG.socialNetworks[key] || "ph-link";
}

const FORM_HTML = (c) => {
  const isEdit = Boolean(c);
  const v = (k) => esc(c?.[k] ?? "");
  const socials = c?.social_links || {};
  return `
    <div class="panel" style="margin-bottom:22px">
      <div class="panel-head">
        <h3 data-i18n="${isEdit ? "myCompany.panelEdit" : "myCompany.panelCreate"}">${esc(
          isEdit ? t("myCompany.panelEdit") : t("myCompany.panelCreate")
        )}</h3>
        ${
          isEdit && c.slug
            ? `<a class="btn btn-ghost btn-sm" href="/company.html?slug=${encodeURIComponent(c.slug)}"><i class="ph ph-eye"></i> ${esc(t("myCompany.view"))}</a>`
            : `<span class="chip" data-i18n="myCompany.free">${esc(t("myCompany.free"))}</span>`
        }
      </div>

      <form id="company-form" novalidate>
        <div class="form-grid">
          <div class="field full">
            <label for="name"><span data-i18n="myCompany.nameLabel">${esc(t("myCompany.nameLabel"))}</span> <span class="req">*</span></label>
            <input class="input" id="name" name="name" value="${v("name")}" placeholder="${esc(t("myCompany.namePlaceholder"))}" data-i18n-attr="placeholder:myCompany.namePlaceholder" required autocomplete="organization" />
            <span class="field-error" data-i18n="myCompany.nameInvalid">${esc(t("myCompany.nameInvalid"))}</span>
          </div>
          <div class="field full">
            <label for="description" data-i18n="myCompany.descriptionLabel">${esc(t("myCompany.descriptionLabel"))}</label>
            <textarea class="input" id="description" name="description" rows="5" maxlength="8000"
              placeholder="${esc(t("myCompany.descriptionPlaceholder"))}" data-i18n-attr="placeholder:myCompany.descriptionPlaceholder">${esc(c?.description || "")}</textarea>
          </div>

          <div class="field">
            <label for="website" data-i18n="myCompany.website">${esc(t("myCompany.website"))}</label>
            <input class="input" id="website" name="website" type="text" value="${v("website")}" placeholder="${esc(t("myCompany.websitePlaceholder"))}" data-i18n-attr="placeholder:myCompany.websitePlaceholder" />
          </div>
          <div class="field">
            <label for="email" data-i18n="myCompany.publicEmail">${esc(t("myCompany.publicEmail"))}</label>
            <input class="input" id="email" name="email" type="email" value="${v("email")}" placeholder="${esc(t("myCompany.publicEmailPlaceholder"))}" data-i18n-attr="placeholder:myCompany.publicEmailPlaceholder" />
          </div>
          <div class="field">
            <label for="phone" data-i18n="myCompany.phone">${esc(t("myCompany.phone"))}</label>
            <input class="input" id="phone" name="phone" type="tel" value="${v("phone")}" placeholder="${esc(t("myCompany.phonePlaceholder"))}" data-i18n-attr="placeholder:myCompany.phonePlaceholder" />
          </div>
          <div class="field">
            <label for="booth_number" data-i18n="myCompany.boothNumber">${esc(t("myCompany.boothNumber"))}</label>
            <input class="input" id="booth_number" name="booth_number" value="${v("booth_number")}" placeholder="${esc(t("myCompany.boothPlaceholder"))}" data-i18n-attr="placeholder:myCompany.boothPlaceholder" />
          </div>
          <div class="field">
            <label for="country" data-i18n="myCompany.country">${esc(t("myCompany.country"))}</label>
            <input class="input" id="country" name="country" value="${v("country")}" placeholder="${esc(t("myCompany.countryPlaceholder"))}" data-i18n-attr="placeholder:myCompany.countryPlaceholder" />
          </div>
          <div class="field">
            <label for="city" data-i18n="myCompany.city">${esc(t("myCompany.city"))}</label>
            <input class="input" id="city" name="city" value="${v("city")}" placeholder="${esc(t("myCompany.cityPlaceholder"))}" data-i18n-attr="placeholder:myCompany.cityPlaceholder" />
          </div>
          <div class="field full">
            <label for="address" data-i18n="myCompany.address">${esc(t("myCompany.address"))}</label>
            <input class="input" id="address" name="address" value="${v("address")}" placeholder="${esc(t("myCompany.addressPlaceholder"))}" data-i18n-attr="placeholder:myCompany.addressPlaceholder" />
          </div>
          <div class="field">
            <label for="founded_year" data-i18n="myCompany.foundedYear">${esc(t("myCompany.foundedYear"))}</label>
            <input class="input" id="founded_year" name="founded_year" type="number" min="1000" max="2100" value="${v("founded_year")}" placeholder="${esc(t("myCompany.foundedPlaceholder"))}" data-i18n-attr="placeholder:myCompany.foundedPlaceholder" />
          </div>
          ${
            isEdit
              ? `<div class="field"><label for="is_published" data-i18n="myCompany.visibility">${esc(t("myCompany.visibility"))}</label>
                  <label class="checkline" style="margin-top:14px">
                    <input type="checkbox" id="is_published" ${c.is_published ? "checked" : ""} />
                    <span data-i18n="myCompany.publicProfile">${esc(t("myCompany.publicProfile"))}</span>
                  </label></div>`
              : ""
          }
        </div>
        <div class="divider"></div>

        <h3 style="font-size:1.1rem;margin-bottom:6px" data-i18n="myCompany.socialLinks">${esc(t("myCompany.socialLinks"))}</h3>
        <p class="form-hint" style="margin-bottom:16px" data-i18n="myCompany.socialHint">${esc(t("myCompany.socialHint"))}</p>
        <div class="form-grid" id="social-editor">
          ${SOCIAL_FIELDS.map(
            (key) => `
            <div class="field">
              <label for="social-${key}"><i class="ph ${socialIcon(key)}"></i> ${esc(key[0].toUpperCase() + key.slice(1))}</label>
              <input class="input" id="social-${key}" type="url" value="${esc(socials[key] || "")}" placeholder="${key}.com/…" />
            </div>`
          ).join("")}
        </div>

        <div class="divider"></div>

        <h3 style="font-size:1.1rem;margin-bottom:14px" data-i18n-html="myCompany.logoCover">${esc(t("myCompany.logoCover"))}</h3>
        <div class="form-grid">
          <div class="field"><label data-i18n="myCompany.logoLabel">${esc(t("myCompany.logoLabel"))}</label><div id="logo-drop"></div></div>
          <div class="field"><label data-i18n="myCompany.coverLabel">${esc(t("myCompany.coverLabel"))}</label><div id="cover-drop"></div></div>
        </div>

        <div class="form-actions" style="margin-top:26px">
          <button class="btn btn-primary btn-lg" type="submit" id="submit-btn">
            <i class="ph ph-check-circle"></i> <span data-i18n="${isEdit ? "productForm.saveChanges" : "myCompany.createProfile"}">${esc(
              isEdit ? t("productForm.saveChanges") : t("myCompany.createProfile")
            )}</span>
          </button>
          ${
            isEdit
              ? `<span class="muted" style="font-size:.85rem" data-i18n="myCompany.changesPublic">${esc(t("myCompany.changesPublic"))}</span>`
              : `<span class="muted" style="font-size:.85rem" data-i18n="myCompany.editAnytime">${esc(t("myCompany.editAnytime"))}</span>`
          }
        </div>
      </form>
    </div>`;
};

function collectSocialLinks() {
  const out = {};
  SOCIAL_FIELDS.forEach((key) => {
    const val = $(`#social-${key}`)?.value.trim();
    if (val) out[key] = val;
  });
  return out;
}

function collectPayload() {
  const num = (sel) => {
    const val = $(sel)?.value.trim();
    return val ? Number(val) : null;
  };
  const txt = (sel) => $(sel)?.value.trim() || null;

  return {
    name: txt("#name"),
    description: txt("#description"),
    website: txt("#website"),
    email: txt("#email"),
    phone: txt("#phone"),
    country: txt("#country"),
    city: txt("#city"),
    address: txt("#address"),
    booth_number: txt("#booth_number"),
    founded_year: num("#founded_year"),
    social_links: collectSocialLinks(),
  };
}
async function saveLogoCover(kind) {
  if (mode !== "edit" || !company) return;
  const mgr = kind === "logo" ? window.logoMgr : window.coverMgr;
  if (!mgr || !mgr.items.length) return;
  try {
    const item = mgr.items[0];
    const param = kind === "cover" ? "cover_url" : "logo_url";
    await api.post(
      `/companies/me/${kind}?${param}=${encodeURIComponent(item.url)}`,
      {}
    );
    mgr.replaceURLs([]);
    toast(
      kind === "logo" ? t("myCompany.logoUpdated") : t("myCompany.coverUpdated"),
      "success"
    );
  } catch (err) {
    toast(
      t("myCompany.updateFailed", {
        kind: kind === "logo" ? t("myCompany.logoLabel") : t("myCompany.coverLabel"),
        error: err.message,
      }),
      "error"
    );
  }
}

async function wireUploads(c) {
  window.logoMgr = mountDropzone({
    mount: $("#logo-drop"),
    kind: "image",
    maxItems: 1,
    onChange: () => (mode === "edit" ? saveLogoCover("logo") : null),
  });
  window.coverMgr = mountDropzone({
    mount: $("#cover-drop"),
    kind: "image",
    maxItems: 1,
    onChange: () => (mode === "edit" ? saveLogoCover("cover") : null),
  });
}

async function handleSubmit(e) {
  e.preventDefault();

  const name = $("#name")?.value.trim();
  if (!name || name.length < 2) {
    $("#name")?.closest(".field")?.classList.add("invalid");
    return;
  }

  const btn = $("#submit-btn");
  const payload = collectPayload();
  const body = { ...payload };
  if (mode === "edit") body.is_published = $("#is_published")?.checked ?? true;

  btn.disabled = true;
  btn.innerHTML = `<i class="ph ph-circle-notch ph-spin"></i> ${esc(
    t("productForm.saving")
  )}`;

  try {
    let saved;
    if (mode === "edit") {
      saved = await api.patch("/companies/me", body);
    } else {
      saved = await api.post("/companies", body);
      mode = "edit";
      company = { ...(company || {}), ...saved };
    }

    // Push logo/cover media for the company.
    const logo = window.logoMgr?.items[0];
    const cover = window.coverMgr?.items[0];
    if (logo) {
      await api.post(`/companies/me/logo?logo_url=${encodeURIComponent(logo.url)}`, {});
    }
    if (cover) {
      await api.post(`/companies/me/cover?cover_url=${encodeURIComponent(cover.url)}`, {});
    }

    toast(mode === "edit" ? t("myCompany.updated") : t("myCompany.created"), "success");
    setTimeout(() => (location.href = "/dashboard.html"), 500);
  } catch (err) {
    btn.disabled = false;
    btn.innerHTML = `<i class="ph ph-check-circle"></i> ${esc(t("productForm.saveChanges"))}`;
    toast(err.message || t("myCompany.couldntSave"), "error");
  }
}

async function load() {
  renderDashNav($("#dash-nav"));
  if (!root) return;

  root.innerHTML = `<div class="panel"><div class="skeleton" style="height:320px"></div></div>`;

  try {
    const data = await api.get("/dashboard");
    company = data.company;
    mode = data.company ? "edit" : "create";
  } catch {
    mode = "create";
    company = null;
  }

  root.innerHTML = FORM_HTML(company);
  await wireUploads(company);
  $("#company-form").addEventListener("submit", handleSubmit);

  $("#name")?.addEventListener("input", () =>
    $("#name")?.closest(".field")?.classList.remove("invalid")
  );
}

document.addEventListener("DOMContentLoaded", async () => {
  await initI18n();
  load();
});