
/* ============================================================
   core/config.js — central configuration
   ============================================================ */

export const CONFIG = {
  API: "http://127.0.0.1:8000/api/v1",

  // localStorage keys (namespaced)
  KEYS: {
    access: "atlas_access",
    refresh: "atlas_refresh",
    user: "atlas_user",
    lang: "atlas_lang",
  },

  // Backend media upload rules — mirror of app/services/media.py
  uploadKinds: {
    image: {
      types: ["image/jpeg", "image/png", "image/webp"],
      maxMB: 10,
      label: "Image",
      icon: "ph-image",
    },

    video: {
      types: ["video/mp4", "video/quicktime", "video/webm"],
      maxMB: 200,
      label: "Video",
      icon: "ph-video",
    },

    doc: {
      types: ["application/pdf"],
      maxMB: 50,
      label: "Document",
      icon: "ph-file-pdf",
    },
  },

  // Social link keys the UI knows how to render
  socialNetworks: {
    linkedin: "ph-linkedin-logo",
    x: "ph-x-logo",
    twitter: "ph-twitter-logo",
    instagram: "ph-instagram-logo",
    youtube: "ph-youtube-logo",
    facebook: "ph-facebook-logo",
    github: "ph-github-logo",
  },
};

export const BRAND = "ATLAS";

export const BRAND_TAGLINE =
  "The premium international directory for companies & products.";

export const PAGE_SIZES = [12, 24, 48];

export const DEFAULT_PAGE_SIZE = 12;

