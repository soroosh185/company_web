/* ============================================================
   components/upload.js — premium dropzone upload with preview,
   progress, validation and per-tile removal.
   ───────────────────────────────────────────────────────────
   mountDropzone({ mount, kind, onChange, maxItems })
     · mount: container element with a `.dropzone` markup (or auto).
     · onChange(items): fires after each add/remove.
     · items are backend upload payloads: {url, file_name, file_size}
   ============================================================ */

import { uploadFile, validateFile } from "../core/api.js";
import { esc } from "../core/dom.js";
import { toast } from "../core/toast.js";
import { CONFIG } from "../core/config.js";
import { t } from "../core/i18n.js";

const KIND_LABEL_KEY = { image: "types.image", video: "types.video", doc: "types.doc" };

const DROPZONE_HTML = (kind) => {
  const rule = CONFIG.uploadKinds[kind];
  const label = t(KIND_LABEL_KEY[kind] || "types.doc");
  return `
    <div class="dropzone" role="button" tabindex="0" aria-label="${esc(t("upload.ariaLabel", { label }))}">
      <input type="file" accept="${rule.types.join(",")}">
      <div class="dz-icon"><i class="ph ${rule.icon}"></i></div>
      <h4>${esc(t("upload.dropHint", { label }))}</h4>
      <p>${rule.types
        .map((tt) => tt.split("/")[1].toUpperCase())
        .join(" · ")}${esc(t("upload.maxSuffix", { max: rule.maxMB }))}</p>
      <div class="upload-progress" aria-hidden="true"><div class="up-fill"></div></div>
      <div class="dz-error"></div>
    </div>`;
};

export function mountDropzone({ mount, kind, onChange, maxItems = 12 }) {
  const items = [];
  mount.innerHTML = DROPZONE_HTML(kind);
  const dz = mount.querySelector(".dropzone");
  const input = dz.querySelector('input[type="file"]');
  const bar = dz.querySelector(".upload-progress");
  const fill = bar.querySelector(".up-fill");
  const errEl = dz.querySelector(".dz-error");
  const grid = document.createElement("div");
  grid.className = "media-grid";
  mount.appendChild(grid);

  const setProgress = (p) => {
    fill.style.width = `${p}%`;
    if (p >= 100) setTimeout(() => (fill.style.width = "0%"), 600);
  };

  const clearError = () => {
    dz.classList.remove("has-error");
    errEl.textContent = "";
  };

  const fail = (msg) => {
    dz.classList.add("has-error");
    errEl.textContent = msg;
    setProgress(0);
  };

  const emit = () => onChange?.(items.slice());

  const render = () => {
    grid.innerHTML = items
      .map(
        (item, i) => `
        <div class="media-tile">
          ${
            kind === "image"
              ? `<img src="${esc(item.url)}" alt="" loading="lazy">`
              : kind === "video"
                ? `<div class="mt-center"><i class="ph ph-video"></i></div>`
                : `<div class="mt-center"><i class="ph ph-file-pdf"></i></div>`
          }
          <span class="mt-meta">${esc(item.file_name || item.url.split("/").pop())}</span>
          <button class="mt-remove" data-i="${i}" aria-label="${esc(t("upload.removeAria"))}">✕</button>
        </div>`
      )
      .join("");
  };

  const addFile = async (file) => {
    if (items.length >= maxItems) {
      fail(t("upload.maxItems", { items: maxItems }));
      return;
    }
    const check = validateFile(file, kind);
    if (!check.ok) {
      fail(check.why);
      return;
    }
    let provisional = null;
    if (kind === "image") {
      const preview = URL.createObjectURL(file);
      provisional = document.createElement("div");
      provisional.className = "media-tile is-uploading";
      provisional.innerHTML = `
        <img src="${preview}" alt="">
        <span class="mt-meta">${esc(file.name)}</span>`;
      grid.appendChild(provisional);
    }
    try {
      setProgress(8);
      const uploaded = await uploadFile(file, kind, setProgress);
      provisional?.remove();
      items.push(uploaded);
      render();
      emit();
      clearError();
    } catch (err) {
      provisional?.remove();
      fail(err.validation ? err.message : err.message);
    }
  };

  input.addEventListener("change", () => {
    const files = Array.from(input.files || []);
    files.forEach((f) => addFile(f));
    input.value = "";
  });

  // Click, keyboard + drag & drop support.
  dz.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      input.click();
    }
  });

  ["dragenter", "dragover"].forEach((type) =>
    dz.addEventListener(type, (e) => {
      e.preventDefault();
      dz.classList.add("dragover");
    })
  );
  ["dragleave", "drop"].forEach((type) =>
    dz.addEventListener(type, (e) => {
      e.preventDefault();
      dz.classList.remove("dragover");
    })
  );
  dz.addEventListener("drop", (e) => {
    Array.from(e.dataTransfer?.files || []).forEach((f) => addFile(f));
  });

  grid.addEventListener("click", (e) => {
    const btn = e.target.closest(".mt-remove");
    if (!btn) return;
    const i = parseInt(btn.dataset.i, 10);
    items.splice(i, 1);
    render();
    emit();
  });

  return {
    get items() {
      return items.slice();
    },
    addURL(url, meta = {}) {
      items.push({ url, file_name: meta.file_name || url.split("/").pop(), file_size: meta.file_size });
      render();
      emit();
    },
    replaceURLs(urls) {
      items.length = 0;
      urls.forEach((u) => items.push(typeof u === "string" ? { url: u } : u));
      render();
      emit();
    },
  };
}

export { toast as uploadToast };