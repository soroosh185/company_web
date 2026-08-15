/* ============================================================
   three/hero3d.js — ATLAS hero scene (ESM, loads Three.js)
   An elegant instrument, not a game: slow-rotating constellation
   of points in brass/platinum, two thin orbital rings, gentle
   mouse parallax. GPU-friendly: no textures, ~700 points,
   pauses when hidden, respects reduced-motion.
   ============================================================ */

import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.js";

const canvas = document.querySelector("#hero-canvas");
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (canvas && window.THREE_FALLBACK !== false) {
  (() => {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch {
    return; // WebGL unavailable
  }

  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(DPR);
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b0b0e, 0.028);

  const camera = new THREE.PerspectiveCamera(
    52,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  camera.position.z = 13;

  const group = new THREE.Group();
  scene.add(group);

  /* ── Constellation points (gold + platinum + ivory) ─────── */
  const COUNT = 680;
  const positions = new Float32Array(COUNT * 3);
  const colors = new Float32Array(COUNT * 3);
  const palette = [
    new THREE.Color("#e6cc96"),
    new THREE.Color("#c9a76a"),
    new THREE.Color("#9db8cf"),
    new THREE.Color("#f4f1ea"),
  ];

  for (let i = 0; i < COUNT; i++) {
    const r = 5.5 + Math.random() * 9;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.5;
    positions[i * 3 + 2] = r * Math.cos(phi) - 1.2;

    const c = palette[(Math.random() * palette.length) | 0];
    const f = 0.4 + Math.random() * 0.6;
    colors[i * 3] = c.r * f;
    colors[i * 3 + 1] = c.g * f;
    colors[i * 3 + 2] = c.b * f;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  const points = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      size: 0.05,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  group.add(points);

  /* ── Two thin orbital rings: brass + platinum ───────────── */
  const ringMat = (color, opacity) =>
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });

  const brassRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.4, 0.012, 8, 128),
    ringMat(0xc9a76a, 0.28)
  );
  brassRing.position.set(3.9, 1.6, -2.4);
  brassRing.rotation.x = Math.PI / 2.5;
  brassRing.rotation.y = 0.3;
  group.add(brassRing);

  const iceRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.2, 0.008, 8, 96),
    ringMat(0x9db8cf, 0.22)
  );
  iceRing.position.set(-4.1, -1.1, -1.6);
  iceRing.rotation.x = Math.PI / 2.8;
  iceRing.rotation.y = -0.5;
  group.add(iceRing);

  /* ── Subtle central glow sprite ─────────────────────────── */
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = glowCanvas.height = 128;
  const gx = glowCanvas.getContext("2d");
  const grad = gx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(230,204,150,0.5)");
  grad.addColorStop(0.4, "rgba(201,167,106,0.12)");
  grad.addColorStop(1, "rgba(201,167,106,0)");
  gx.fillStyle = grad;
  gx.fillRect(0, 0, 128, 128);

  const glowTex = new THREE.CanvasTexture(glowCanvas);
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  glow.scale.set(16, 16, 1);
  glow.position.set(0, 0, -4);
  scene.add(glow);

  /* ── Animation ──────────────────────────────────────────── */
  let raf = 0;
  let t = 0;
  const target = { x: 0, y: 0 };
  const mouse = { x: 0, y: 0 };
  const slow = reduced ? 0.05 : 1;

  window.addEventListener(
    "pointermove",
    (e) => {
      target.x = (e.clientX / window.innerWidth - 0.5) * 2;
      target.y = (e.clientY / window.innerHeight - 0.5) * 2;
    },
    { passive: true }
  );

  function tick() {
    t += 0.006 * slow;

    points.rotation.y = t * 0.32;
    points.rotation.x = Math.sin(t * 0.18) * 0.07;
    brassRing.rotation.z = t * 0.28;
    iceRing.rotation.z = -t * 0.22;

    mouse.x += (target.x - mouse.x) * (reduced ? 0 : 0.05);
    mouse.y += (target.y - mouse.y) * (reduced ? 0 : 0.05);
    group.rotation.y = mouse.x * 0.18;
    group.rotation.x = -mouse.y * 0.12;
    camera.position.x = mouse.x * 0.3;
    camera.position.y = -mouse.y * 0.2;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  }

  if (reduced) {
    renderer.render(scene, camera); // one static frame
  } else {
    raf = requestAnimationFrame(tick);
  }

  window.addEventListener(
    "resize",
    () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    },
    { passive: true }
  );

  // Pause when the tab is hidden (battery friendly).
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
    } else if (!reduced) {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    }
  });
  })();
}