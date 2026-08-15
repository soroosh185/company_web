/* ============================================================
   pages/productForm.js — product create/edit with media
   Backend: GET /categories, GET /dashboard (company + recent),
   GET /products/{slug} (detail), POST /products, PATCH /products/{id},
   POST /products/{id}/media, DELETE /products/{id}.
   ============================================================ */

import { api } from "../core/api.js";
import { $, esc, qs } from "../core/dom.js";
import { toast } from "../core/toast.js";
import { renderDashNav } from "../components/dashNav.js";
import { mountDropzone } from "../components/upload.js";
import { mountSpecEditor } from "../components/specEditor.js";
import { openModal } from "../components/modal.js";
import { t, initI18n } from "../core/i18n.js";

const root = $("#product-form-root");
const editId = qs("id") ? parseInt(qs("id"), 10) : null;

let product = null; // loaded product (edit mode, best-effort detail)
let categories = [];
let specs = null;
let mainImageMgr = null;
let galleryMgr = null;
let videoMgr = null;
let fileMgr = null;

const FORM_HTML = (data) => `
  <div class="panel">
    <div class="panel-head">
      <h3 data-i18n="${editId ? "productForm.panelEdit" : "productForm.panelNew"}">${esc(
        editId ? t("productForm.panelEdit") : t("productForm.panelNew")
      )}</h3>
      ${editId && product?.slug
        ? `<a class="btn btn-ghost btn-sm" href="/product.html?slug=${encodeURIComponent(product.slug)}"><i class="ph ph-eye"></i> ${esc(t("common.view"))}</a>`
        : `<span class="chip" data-i18n="productForm.belongsCompany">${esc(t("productForm.belongsCompany"))}</span>`}
    </div>

    <form id="product-form" novalidate>
      <div class="form-grid">
        <div class="field full">
          <label for="title"><span data-i18n="productForm.titleLabel">${esc(t("productForm.titleLabel"))}</span> <span class="req">*</span></label>
          <input class="input" id="title" value="${esc(data?.title || "")}" maxlength="250"
                 placeholder="${esc(t("productForm.titlePlaceholder"))}" data-i18n-attr="placeholder:productForm.titlePlaceholder" required />
          <span class="field-error" data-i18n="productForm.titleInvalid">${esc(t("productForm.titleInvalid"))}</span>
        </div>
        <div class="field full">
          <label for="description" data-i18n="productForm.descriptionLabel">${esc(t("productForm.descriptionLabel"))}</label>
          <textarea class="input" id="description" rows="5" maxlength="20000"
            placeholder="${esc(t("productForm.descriptionPlaceholder"))}" data-i18n-attr="placeholder:productForm.descriptionPlaceholder">${esc(data?.description || "")}</textarea>
        </div>
        <div class="field">
          <label for="category" data-i18n="catalog.category">${esc(t("catalog.category"))}</label>
          <select class="input" id="category">
            <option value="">${esc(t("common.uncategorised"))}</option>
            ${categories.map((c) =>
              `<option value="${c.id}" ${data?.category_id === c.id ? "selected" : ""}>${esc(c.name)}</option>`
            ).join("")}
          </select>
        </div>
        <div class="field">
          <label for="is_published" data-i18n="productForm.visibility">${esc(t("productForm.visibility"))}</label>
          <label class="checkline" style="margin-top:14px">
            <input type="checkbox" id="is_published" ${data?.is_published !== false ? "checked" : ""} />
            <span data-i18n="productForm.publishedInDirectory">${esc(t("productForm.publishedInDirectory"))}</span>
          </label>
        </div>
        <div class="field">
          <label for="brand" data-i18n="catalog.brand">${esc(t("catalog.brand"))}</label>
          <input class="input" id="brand" value="${esc(data?.brand || "")}" maxlength="150" placeholder="${esc(t("productForm.brandPlaceholder"))}" data-i18n-attr="placeholder:productForm.brandPlaceholder" />
        </div>
        <div class="field">
          <label for="model" data-i18n="productForm.modelLabel">${esc(t("productForm.modelLabel"))}</label>
          <input class="input" id="model" value="${esc(data?.model || "")}" maxlength="150" placeholder="${esc(t("productForm.modelPlaceholder"))}" data-i18n-attr="placeholder:productForm.modelPlaceholder" />
        </div>
      </div>

      <div class="divider"></div>
      <h3 style="font-size:1.1rem;margin-bottom:14px" data-i18n="productForm.media">${esc(t("productForm.media"))}</h3>
      <div class="field">
        <label data-i18n="productForm.mainImage">${esc(t("productForm.mainImage"))}</label>
        <div id="main-image-drop"></div>
      </div>
      <div class="field">
        <label><span data-i18n="productForm.galleryImages">${esc(t("productForm.galleryImages"))}</span> <span class="form-hint">(12)</span></label>
        <div id="gallery-drop"></div>
      </div>
      <div class="form-grid">
        <div class="field">
          <label><span data-i18n="productForm.videos">${esc(t("productForm.videos"))}</span> <span class="form-hint">(MP4 / MOV / WebM)</span></label>
          <div id="video-drop"></div>
        </div>
        <div class="field">
          <label><span data-i18n="productForm.documents">${esc(t("productForm.documents"))}</span> <span class="form-hint">(PDF)</span></label>
          <div id="file-drop"></div>
        </div>
      </div>

      <div class="divider"></div>
      <h3 style="font-size:1.1rem;margin-bottom:6px" data-i18n="productForm.specifications">${esc(t("productForm.specifications"))}</h3>
      <p class="form-hint" style="margin-bottom:16px" data-i18n="productForm.specHint">${esc(t("productForm.specHint"))}</p>
      <div id="spec-editor"></div>
      <div class="divider"></div>

      <div class="form-actions">
        <button class="btn btn-primary btn-lg" type="submit" id="submit-btn">
          <i class="ph ph-check-circle"></i> <span data-i18n="${editId ? "productForm.saveChanges" : "productForm.createProduct"}">${esc(
            editId ? t("productForm.saveChanges") : t("productForm.createProduct")
          )}</span>
        </button>
        ${
          editId
            ? `<button class="btn btn-danger btn-lg" type="button" id="delete-btn"><i class="ph ph-trash"></i> ${esc(t("productForm.delete"))}</button>`
            : ""
        }
        <a class="btn btn-ghost" href="/my-products.html" data-i18n="common.cancel">${esc(t("common.cancel"))}</a>
      </div>
    </form>
  </div>`;
function wireMedia(data) {
  mainImageMgr = mountDropzone({
    mount: $("#main-image-drop"),
    kind: "image",
    maxItems: 1,
    onChange: () => {},
  });
  if (data?.main_image) mainImageMgr.replaceURLs([data.main_image]);

  galleryMgr = mountDropzone({
    mount: $("#gallery-drop"),
    kind: "image",
    maxItems: 12,
    onChange: () => {},
  });
  if (data?.images?.length) {
    galleryMgr.replaceURLs(
      data.images
        .filter((i) => i.url && i.url !== data.main_image)
        .map((i) => i.url)
    );
  }

  videoMgr = mountDropzone({
    mount: $("#video-drop"),
    kind: "video",
    maxItems: 5,
    onChange: () => {},
  });
  if (data?.videos?.length) {
    videoMgr.replaceURLs(
      data.videos.map((v) => ({ url: v.url, file_name: v.title || "video" }))
    );
  }

  fileMgr = mountDropzone({
    mount: $("#file-drop"),
    kind: "doc",
    maxItems: 5,
    onChange: () => {},
  });
  if (data?.files?.length) {
    fileMgr.replaceURLs(
      data.files.map((f) => ({
        url: f.url,
        file_name: f.file_name || "catalog.pdf",
        file_size: f.file_size,
      }))
    );
  }

  specs = mountSpecEditor($("#spec-editor"), data?.specifications || {});
}

function collectPayload() {
  const txt = (sel) => $(sel)?.value.trim() || null;
  const categoryId = parseInt($("#category")?.value || "0", 10) || null;

  return {
    title: txt("#title"),
    description: txt("#description"),
    category_id: categoryId,
    brand: txt("#brand"),
    model: txt("#model"),
    specifications: specs?.getValue() || {},
    main_image: mainImageMgr?.items[0]?.url || null,
    is_published: $("#is_published")?.checked ?? true,
  };
}

function collectMedia() {
  return {
    gallery_images: galleryMgr?.items.map((i) => i.url) || [],
    videos: (videoMgr?.items || []).map((v) => ({
      url: v.url,
      title: v.file_name || t("product.videoTitle"),
    })),
    files: (fileMgr?.items || []).map((f) => ({
      file_type: "catalog",
      file_url: f.url,
      file_name: f.file_name || "catalog.pdf",
      file_size: f.file_size || null,
    })),
  };
}

async function removeCurrent() {
  if (!editId) return;
  const confirmed = await openModal({
    title: t("productForm.deleteTitle"),
    message: t("productForm.deleteMsg"),
    confirmLabel: t("productForm.deleteConfirm"),
    danger: true,
  });
  if (!confirmed) return;
  try {
    await api.del(`/products/${editId}`);
    toast(t("productForm.deleted"), "success");
    location.href = "/my-products.html";
  } catch (err) {
    toast(err.message || t("productForm.deleteFailed"), "error");
  }
}

async function handleSubmit(e) {
  e.preventDefault();

  const title = $("#title")?.value.trim();
  if (!title || title.length < 2) {
    $("#title")?.closest(".field")?.classList.add("invalid");
    return;
  }

  const btn = $("#submit-btn");
  const payload = collectPayload();
  const media = collectMedia();

  btn.disabled = true;
  btn.innerHTML = `<i class="ph ph-circle-notch ph-spin"></i> ${esc(
    t("productForm.saving")
  )}`;

  try {
    if (editId) {
      // Basic fields first…
      await api.patch(`/products/${editId}`, {
        title: payload.title,
        description: payload.description,
        category_id: payload.category_id,
        brand: payload.brand,
        model: payload.model,
        specifications: payload.specifications,
        main_image: payload.main_image,
        is_published: payload.is_published,
      });
      // …then replace media wholesale (backend replaces per-array).
      await api.post(`/products/${editId}/media`, media);
    } else {
      await api.post("/products", { ...payload, ...media });
    }
    toast(editId ? t("productForm.updated") : t("productForm.published"), "success");
    setTimeout(() => (location.href = "/my-products.html"), 450);
  } catch (err) {
    btn.disabled = false;
    btn.innerHTML = `<i class="ph ph-check-circle"></i> ${esc(
      editId ? t("productForm.saveChanges") : t("productForm.createProduct")
    )}`;
    toast(err.message || t("productForm.saveFailed"), "error");
  }
}
async function loadCategories() {
  categories = await api.get("/categories");
}

/** Find the product (by id) from the dashboard's recent list. */
async function findInRecent(id) {
  try {
    const dash = await api.get("/dashboard");
    const found = (dash.recent_products || []).find((p) => p.id === id);
    return found || null;
  } catch {
    return null;
  }
}

/** Best-effort full detail: only published products expose a reader endpoint. */
async function loadProductDetail(id) {
  const basic = await findInRecent(id);
  let detail = null;
  if (basic?.slug) {
    try {
      detail = await api.get(`/products/${encodeURIComponent(basic.slug)}`);
    } catch {
      detail = null; // draft → no public reader
    }
  }
  // Merge: detail (published) has everything; drafts keep basic fields.
  return detail || basic;
}

async function load() {
  renderDashNav($("#dash-nav"));
  if (!root) return;

  try {
    // Guard: company must exist before products can be managed.
    let hasCompany = true;
    try {
      await api.get("/dashboard");
    } catch (err) {
      if (err.status === 404) hasCompany = false;
    }

    if (!hasCompany && !editId) {
      root.innerHTML = `<div class="state">
        <div class="state-icon"><i class="ph ph-buildings"></i></div>
        <h3>${esc(t("productForm.createCompanyTitle"))}</h3>
        <p>${esc(t("productForm.createCompanyMsg"))}</p>
        <div class="state-actions">
          <a class="btn btn-primary" href="/my-company.html?new=1"><i class="ph ph-plus-circle"></i> ${esc(t("productForm.createCompanyProfile"))}</a>
        </div>
      </div>`;
      return;
    }

    root.innerHTML = `<div class="panel"><div class="skeleton" style="height:440px"></div></div>`;

    await loadCategories();

    if (editId) {
      product = await loadProductDetail(editId);
      if (!product) {
        root.innerHTML = `<div class="state">
          <div class="state-icon"><i class="ph ph-package"></i></div>
          <h3>${esc(t("productForm.notFound"))}</h3>
          <p>${esc(t("productForm.notFoundMsg"))}</p>
          <div class="state-actions"><a class="btn btn-primary" href="/my-products.html">${esc(t("productForm.backToProducts"))}</a></div>
        </div>`;
        return;
      }
      const crumb = $("#crumb-current");
      if (crumb) crumb.textContent = product.title;
      const fTitle = $("#form-title");
      if (fTitle) fTitle.innerHTML = t("productForm.titleEdit");
    }

    root.innerHTML = FORM_HTML(product);
    wireMedia(product);

    $("#product-form").addEventListener("submit", handleSubmit);
    $("#title")?.addEventListener("input", () =>
      $("#title")?.closest(".field")?.classList.remove("invalid")
    );
    $("#delete-btn")?.addEventListener("click", removeCurrent);
  } catch (err) {
    root.innerHTML = `<div class="state">
      <div class="state-icon"><i class="ph ph-warning-circle"></i></div>
      <h3>${esc(t("productForm.editorLoadFailed"))}</h3>
      <p>${esc(err.message || t("common.pleaseTryAgain"))}</p>
      <div class="state-actions">
        <button class="btn btn-outline-gold" data-retry>${esc(t("common.retry"))}</button>
      </div>
    </div>`;
    root.querySelector("[data-retry]")?.addEventListener("click", load);
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  await initI18n();
  load();
});