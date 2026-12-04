/**
 * The Relic Hall — new Relics-side art + inspectable relic collection.
 *
 * Drop-in module: loads data/relics.json, adds a "Hall" chip to the Relics tab
 * (#float-actions), and opens a light brushed-steel hall with 3D turntable cards and a
 * detail viewer. Uses its own tiny WebGL renderer, so mjolnir.js is untouched.
 * No audio, no mic, no listening — pure visual interaction.
 *
 * Add a relic: add an object to data/relics.json and (if it needs a new shape)
 * a builder to MODELS below.
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const LS_BEHELD = "telephantim-relics-beheld";
const DATA_URL = "data/relics.json?v=v190-relic-hall";

// ---------- helpers ----------
const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, html) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  return n;
};
const loadBeheld = () => {
  try { return new Set(JSON.parse(localStorage.getItem(LS_BEHELD) || "[]")); } catch (_) { return new Set(); }
};
const saveBeheld = (set) => {
  try { localStorage.setItem(LS_BEHELD, JSON.stringify([...set])); } catch (_) {}
};

// ---------- shared renderer (one WebGL context for every card + the viewer) ----------
let renderer = null;
let envTex = null;
function ensureRenderer() {
  if (renderer) return renderer;
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  envTex = buildEnvironment(renderer);
  return renderer;
}

/** Studio environment: pale steel-blue dome + soft white boxes + warm gold rim strip. */
function buildEnvironment(r) {
  const envScene = new THREE.Scene();
  const geo = new THREE.SphereGeometry(20, 48, 24);
  const pos = geo.attributes.position;
  const cols = [];
  const top = new THREE.Color(0xe9f0f8), mid = new THREE.Color(0x9fb2c9), bot = new THREE.Color(0x2c3d5c);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 20;
    const c = y > 0 ? mid.clone().lerp(top, Math.pow(y, 0.7)) : mid.clone().lerp(bot, Math.pow(-y, 0.6));
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  envScene.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const panel = (w, h, color, k, p, look) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...p); m.lookAt(...look); envScene.add(m);
  };
  panel(14, 8, 0xffffff, 3.2, [-6, 10, 8], [0, 0, 0]);   // key softbox
  panel(5, 14, 0xdfeaff, 1.6, [-14, 2, -2], [0, 0, 0]);  // cool strip
  panel(4, 12, 0xffd58a, 2.2, [13, 3, -6], [0, 0, 0]);   // warm gold rim strip
  panel(16, 4, 0xffffff, 1.4, [0, 16, -4], [0, 0, 0]);   // top bar
  const pm = new THREE.PMREMGenerator(r);
  const tex = pm.fromScene(envScene, 0.03).texture;
  pm.dispose();
  return tex;
}

// brushed-metal streak texture (procedural, tileable enough at this scale)
let streakTex = null;
function brushedMap() {
  if (streakTex) return streakTex;
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#bdbdbd"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    const v = 150 + Math.floor(Math.random() * 100);
    g.fillStyle = `rgba(${v},${v},${v},0.35)`;
    g.fillRect(0, Math.random() * 256, 256, Math.random() * 1.6 + 0.3);
  }
  streakTex = new THREE.CanvasTexture(c);
  streakTex.wrapS = streakTex.wrapT = THREE.RepeatWrapping;
  streakTex.colorSpace = THREE.NoColorSpace;
  return streakTex;
}

function mats() {
  const rough = brushedMap();
  return {
    steel: new THREE.MeshPhysicalMaterial({ color: 0xc3ced9, metalness: 1, roughness: 0.34, roughnessMap: rough, anisotropy: 0.55, envMap: envTex, envMapIntensity: 1.15 }),
    steelDark: new THREE.MeshPhysicalMaterial({ color: 0x7f8fa6, metalness: 1, roughness: 0.42, roughnessMap: rough, envMap: envTex, envMapIntensity: 1.0 }),
    gold: new THREE.MeshPhysicalMaterial({ color: 0xd9b45c, metalness: 1, roughness: 0.26, envMap: envTex, envMapIntensity: 1.25 }),
    navy: new THREE.MeshPhysicalMaterial({ color: 0x16295a, metalness: 0.35, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.2, envMap: envTex, envMapIntensity: 0.9 }),
    wrap: new THREE.MeshStandardMaterial({ color: 0x7a2326, metalness: 0.05, roughness: 0.8 }),
    ember: new THREE.MeshStandardMaterial({ color: 0xff7a2a, emissive: 0xff5a14, emissiveIntensity: 2.2, roughness: 0.25, metalness: 0.0 }),
    emberDeep: new THREE.MeshPhysicalMaterial({ color: 0x9c1d1a, emissive: 0xc2331a, emissiveIntensity: 0.9, roughness: 0.12, clearcoat: 1, metalness: 0.1, envMap: envTex }),
    eye: new THREE.MeshBasicMaterial({ color: 0xffd98a }),
  };
}

// ---------- model builders (each returns {group, update(t), cam:{dist,y,target}}) ----------
const torus = (R, tube, mat, seg = 96) => new THREE.Mesh(new THREE.TorusGeometry(R, tube, 20, seg), mat);

function feather(len, w, depth, mat) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(len * 0.45, w, len, 0);
  s.quadraticCurveTo(len * 0.5, -w * 0.55, 0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: depth * 0.4, bevelThickness: depth * 0.4, bevelSegments: 2, curveSegments: 14 });
  return new THREE.Mesh(g, mat);
}

function wingFan(side, mat, scale = 1, count = 6) {
  const g = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const f = feather((0.78 - i * 0.07) * scale, 0.085 * scale, 0.012 * scale, mat);
    f.rotation.z = THREE.MathUtils.degToRad(-8 + i * 13);
    f.position.z = i * 0.006 * scale;
    f.scale.x = side;
    g.add(f);
  }
  return g;
}

function sinePath(phase, y0, h, amp, turns, zAmp = 0.04, n = 90) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    pts.push(new THREE.Vector3(Math.sin(u * Math.PI * 2 * turns + phase) * amp * (1 - 0.25 * u), y0 + u * h, Math.cos(u * Math.PI * 2 * turns + phase) * zAmp));
  }
  return pts;
}

function lathe(points, mat, seg = 64) {
  return new THREE.Mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg), mat);
}

const MODELS = {
  mjolnir(M) {
    const g = new THREE.Group();
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.92, 0.95), M.steel); head.position.y = 1.75; g.add(head);
    for (const x of [-0.8, 0.8]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.8), M.navy); p.position.set(x, 1.75, 0); g.add(p);
      const e = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.7, 0.7), M.gold); e.position.set(x * 1.1, 1.75, 0); g.add(e); }
    for (const y of [1.27, 2.23]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.07, 1.02), M.gold); b.position.y = y; g.add(b); }
    for (const z of [0.49, -0.49]) { const inset = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.6, 0.05), M.navy); inset.position.set(0, 1.75, z); g.add(inset);
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.04), M.gold); d.rotation.z = Math.PI / 4; d.position.set(0, 1.75, z * 1.1); g.add(d); }
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.18, 40), M.gold); collar.position.y = 1.2; g.add(collar);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 1.3, 32), M.wrap); shaft.position.y = 0.55; g.add(shaft);
    for (let i = 0; i < 10; i++) { const r = torus(0.135, 0.02, M.gold, 32); r.rotation.x = Math.PI / 2; r.position.y = 0.0 + i * 0.12; g.add(r); }
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.17, 28, 20), M.gold); pom.position.y = -0.12; g.add(pom);
    g.position.y = -0.9;
    return { group: g, update: () => {}, cam: { dist: 6.3, y: 0.9, ty: 0.85 } };
  },

  caduceus(M) {
    const g = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 3.0, 24), M.gold); rod.position.y = 1.5; g.add(rod);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 28, 20), M.steel); orb.position.y = 3.08; g.add(orb);
    const base = lathe([[0, 0], [0.26, 0], [0.26, 0.05], [0.12, 0.14], [0.07, 0.3], [0, 0.3]], M.steelDark); g.add(base);
    for (const side of [1, -1]) {
      const w = wingFan(1, M.steel, 1.15, 7); w.scale.x = side; w.position.set(side * 0.08, 2.72, 0); g.add(w);
      const w2 = wingFan(1, M.gold, 0.8, 5); w2.scale.x = side; w2.position.set(side * 0.08, 2.66, -0.03); g.add(w2);
    }
    const snakes = [];
    [[0, M.steel], [Math.PI, M.gold]].forEach(([ph, m]) => {
      const curve = new THREE.CatmullRomCurve3(sinePath(ph, 0.45, 2.0, 0.36, 1.5), false, "catmullrom", 0.5);
      const t = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.052, 14, false), m); g.add(t);
      const tip = curve.getPoint(1), tan = curve.getTangent(1);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 14), m); head.scale.set(1, 0.8, 1.35); head.position.copy(tip); head.lookAt(tip.clone().add(tan)); g.add(head);
      for (const ex of [-0.035, 0.035]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), M.eye); e.position.set(ex, 0.03, 0.075); head.add(e); }
      snakes.push(t);
    });
    g.position.y = -1.3;
    return { group: g, update: () => {}, cam: { dist: 7.3, y: 0.7, ty: 0.3 } };
  },

  armillary(M) {
    const g = new THREE.Group();
    const ped = lathe([[0, 0], [0.95, 0], [0.95, 0.07], [0.78, 0.12], [0.42, 0.2], [0.24, 0.36], [0.2, 0.9], [0, 0.9]], M.steel); g.add(ped);
    const band = torus(0.82, 0.03, M.gold, 80); band.rotation.x = Math.PI / 2; band.position.y = 0.095; g.add(band);
    const navyRing = lathe([[0.55, 0.205], [0.8, 0.125], [0.84, 0.125], [0.84, 0.11], [0.55, 0.19]], M.navy); g.add(navyRing);
    const cy = 1.75;
    const core = new THREE.Group(); core.position.y = cy; g.add(core);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, cy - 0.85, 20), M.steelDark); stem.position.y = 0.85 + (cy - 0.85) / 2; g.add(stem);
    // ember heart
    const heart = new THREE.Mesh(new THREE.SphereGeometry(0.2, 40, 28), M.ember); core.add(heart);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.31, 32, 22), new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0.12, depthWrite: false })); core.add(halo);
    const heartLight = new THREE.PointLight(0xff7a2a, 2.2, 5, 2); core.add(heartLight);
    // fixed meridian (steel) with graduation ticks
    const meridian = torus(1.18, 0.04, M.steel, 128); core.add(meridian);
    const eq = torus(1.0, 0.035, M.navy, 128); eq.rotation.x = Math.PI / 2; core.add(eq);
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2; const big = i % 4 === 0;
      const tk = new THREE.Mesh(new THREE.BoxGeometry(0.014, big ? 0.07 : 0.04, 0.05), M.gold);
      tk.position.set(Math.cos(a) * 1.18, Math.sin(a) * 1.18, 0); tk.rotation.z = a - Math.PI / 2 + Math.PI / 2; core.add(tk);
    }
    // two counter-turning gold rings (out of step on purpose)
    const spinA = new THREE.Group(); core.add(spinA);
    const rA = torus(0.88, 0.032, M.gold, 128); spinA.add(rA);
    const spinB = new THREE.Group(); spinB.rotation.z = 0.55; core.add(spinB);
    const rB = torus(0.68, 0.03, M.steel, 128); rB.rotation.x = Math.PI / 2; spinB.add(rB);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.06, 18, 14), M.gold); bead.position.set(0.68, 0, 0); rB.add(bead);
    const beadA = new THREE.Mesh(new THREE.SphereGeometry(0.055, 18, 14), M.ember); beadA.position.set(0.88, 0, 0); rA.add(beadA);
    // axis rod with diamond finials
    const axis = new THREE.Group(); axis.rotation.z = 0.41; core.add(axis);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.7, 12), M.steelDark); axis.add(rod);
    for (const s of [1, -1]) { const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), M.gold); f.scale.y = 1.7; f.position.y = s * 1.38; axis.add(f); }
    g.position.y = -1.2;
    return {
      group: g,
      update(t) {
        spinA.rotation.y = t * 0.42; spinB.rotation.y = -t * 0.63;
        heart.material.emissiveIntensity = 2.0 + Math.sin(t * 1.7) * 0.5; halo.material.opacity = 0.11 + Math.sin(t * 1.7) * 0.03;
      },
      cam: { dist: 8.3, y: 1.0, ty: 0.5 },
    };
  },

  aegis(M) {
    const g = new THREE.Group();
    const shield = new THREE.Group(); shield.position.y = 1.65; g.add(shield);
    const faceG = new THREE.Group(); faceG.rotation.x = Math.PI / 2; shield.add(faceG);
    faceG.add(lathe([[0, 0.2], [0.25, 0.185], [0.55, 0.12], [0.8, 0.05], [0.95, 0.0], [0.95, -0.05], [0, -0.03]], M.steel, 96));
    const navyBand = lathe([[0.7, 0.062], [0.85, 0.022], [0.9, 0.012], [0.9, 0.034], [0.85, 0.04], [0.7, 0.085]], M.navy, 96); navyBand.position.y = 0.012; faceG.add(navyBand);
    const rim = torus(0.955, 0.06, M.gold, 128); rim.rotation.x = Math.PI / 2; rim.position.y = -0.005; faceG.add(rim);
    // boss + ember gem
    const bez = torus(0.2, 0.035, M.gold, 64); bez.rotation.x = Math.PI / 2; bez.position.y = 0.19; faceG.add(bez);
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.19, 40, 28), M.emberDeep); gem.scale.y = 0.55; gem.position.y = 0.2; faceG.add(gem);
    const gemLight = new THREE.PointLight(0xff6a2a, 1.6, 3.5, 2); gemLight.position.set(0, 0, 0.4); shield.add(gemLight);
    // wings (gold feathers inlaid on the face), mirrored
    for (const side of [1, -1]) {
      const w = wingFan(1, M.gold, 0.98, 6); w.scale.x = side; w.position.set(side * 0.26, 0.04, 0.2); shield.add(w);
    }
    // cardinal rivets on the navy band
    for (const [x, y] of [[0, 0.8], [0, -0.8], [0.8, 0], [-0.8, 0]]) {
      const r = new THREE.Mesh(new THREE.SphereGeometry(0.035, 14, 10), M.gold); r.position.set(x, y, 0.13); shield.add(r);
    }
    // stand
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.15, 20), M.steelDark); stem.position.set(0, 0.62, -0.1); g.add(stem);
    const ped = lathe([[0, 0], [0.85, 0], [0.85, 0.07], [0.68, 0.12], [0.34, 0.2], [0.14, 0.34], [0, 0.34]], M.steel); g.add(ped);
    const ring = torus(0.72, 0.028, M.gold, 80); ring.rotation.x = Math.PI / 2; ring.position.y = 0.095; g.add(ring);
    g.position.y = -1.15;
    return {
      group: g,
      update(t) { shield.position.y = 1.65 + Math.sin(t * 1.1) * 0.03; gem.material.emissiveIntensity = 0.8 + Math.sin(t * 1.9) * 0.3; },
      cam: { dist: 7.8, y: 0.8, ty: 0.7 },
    };
  },
};

// ---------- live "view" objects ----------
function makeView(relic) {
  const M = mats();
  const build = MODELS[relic.model] || MODELS.armillary;
  const scene = new THREE.Scene();
  scene.environment = envTex;
  const model = build(M);
  scene.add(model.group);
  scene.add(new THREE.HemisphereLight(0xdfeaff, 0x3a4a68, 0.5));
  const key = new THREE.DirectionalLight(0xfff3dc, 2.0); key.position.set(-3, 5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xb4cdff, 1.0); rim.position.set(4, 2, -4); scene.add(rim);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  const pad = model.cam;
  const base = new THREE.Vector3(0, pad.ty, 0);
  cam.position.set(0, pad.y, pad.dist);
  cam.lookAt(base);
  return { relic, scene, model, cam, base, pad, spin: Math.random() * 6, userSpin: false };
}

function drawView(view, canvas, t, dpr = 1) {
  const r = ensureRenderer();
  const w = Math.max(2, Math.floor(canvas.clientWidth * dpr)), h = Math.max(2, Math.floor(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  r.setPixelRatio(1);
  r.setSize(w, h, false);
  view.cam.aspect = w / h;
  view.cam.updateProjectionMatrix();
  view.model.update(t);
  r.render(view.scene, view.cam);
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(r.domElement, 0, 0);
}

// ---------- UI ----------
let data = null;
let hall = null;
let views = [];
let detail = null; // {view, controls, canvas}
let open = false;
let raf = 0;
let filter = "all";
const beheld = loadBeheld();
const t0 = performance.now();

function rarityChip(key) {
  const r = data.rarities[key] || { label: key, color: "#8fa0b6" };
  return `<span class="rh-rarity" style="--rc:${r.color}">${r.label}</span>`;
}

function statBars(stats) {
  return Object.entries(stats || {}).map(([k, v]) =>
    `<div class="rh-stat"><span>${k}</span><i><b style="width:${Math.min(100, v * 10)}%"></b></i><em>${v}</em></div>`).join("");
}

function buildHall() {
  hall = el("section", "relic-hall");
  hall.id = "relic-hall";
  hall.setAttribute("role", "dialog");
  hall.setAttribute("aria-label", data.hall?.title || "Relic Hall");
  hall.hidden = true;
  hall.innerHTML = `
    <video class="rh-bg-video" id="rh-bg-video" muted loop playsinline preload="none" poster="media/atlas-portrait.jpg?v=v190-relic-hall" aria-hidden="true">
      <source src="media/atlas-portrait.mp4" type="video/mp4" />
    </video>
    <div class="rh-bg-dim" aria-hidden="true"></div>
    <div class="rh-frame">
      <header class="rh-head">
        <div>
          <h2>${data.hall?.title || "The Relic Hall"}</h2>
          <p>${data.hall?.subtitle || ""}</p>
        </div>
        <div class="rh-head-right">
          <span class="rh-count" id="rh-count"></span>
          <button type="button" class="rh-close" id="rh-close" aria-label="Close the hall">Close</button>
        </div>
      </header>
      <nav class="rh-filters" id="rh-filters" aria-label="Filter by rarity"></nav>
      <div class="rh-grid" id="rh-grid"></div>
      <div class="rh-detail" id="rh-detail" hidden></div>
    </div>`;
  document.body.appendChild(hall);
  $("#rh-close", hall).addEventListener("click", closeHall);
  hall.addEventListener("keydown", (e) => { if (e.key === "Escape") { if (detail) closeDetail(); else closeHall(); } });

  // filters
  const fl = $("#rh-filters", hall);
  const keys = ["all", ...Object.keys(data.rarities).sort((a, b) => data.rarities[b].rank - data.rarities[a].rank).filter((k) => data.relics.some((r) => r.rarity === k))];
  fl.innerHTML = keys.map((k) => `<button type="button" class="rh-fchip${k === filter ? " on" : ""}" data-f="${k}">${k === "all" ? "All" : data.rarities[k].label}</button>`).join("");
  fl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-f]"); if (!b) return;
    filter = b.dataset.f;
    fl.querySelectorAll(".rh-fchip").forEach((n) => n.classList.toggle("on", n === b));
    renderGrid();
  });
  renderGrid();
  updateCount();
}

function updateCount() {
  const n = data.relics.filter((r) => beheld.has(r.id)).length;
  const c = $("#rh-count", hall);
  if (c) c.textContent = `Beheld ${n} / ${data.relics.length}`;
}

function renderGrid() {
  const grid = $("#rh-grid", hall);
  grid.innerHTML = "";
  views = [];
  const list = data.relics.filter((r) => filter === "all" || r.rarity === filter);
  for (const r of list) {
    const card = el("button", `rh-card${beheld.has(r.id) ? " beheld" : ""}`);
    card.type = "button";
    card.dataset.id = r.id;
    card.setAttribute("aria-label", `Inspect ${r.name}`);
    card.innerHTML = `
      ${r.isNew ? '<span class="rh-new">New</span>' : ""}
      <canvas class="rh-thumb"></canvas>
      <div class="rh-meta">
        <strong>${r.name}</strong>
        <small>${r.type} · ${r.element}</small>
        ${rarityChip(r.rarity)}
      </div>`;
    card.addEventListener("click", () => openDetail(r.id));
    grid.appendChild(card);
    views.push({ view: makeView(r), canvas: $("canvas", card) });
  }
}

function openDetail(id) {
  const r = data.relics.find((x) => x.id === id); if (!r) return;
  const box = $("#rh-detail", hall);
  beheld.add(id); saveBeheld(beheld); updateCount();
  $(`.rh-card[data-id="${id}"]`, hall)?.classList.add("beheld");
  const idx = data.relics.indexOf(r);
  box.innerHTML = `
    <div class="rh-d-view"><canvas id="rh-big" aria-label="${r.name} 3D viewer"></canvas><p class="rh-hint">Drag to turn · scroll or pinch to zoom</p></div>
    <div class="rh-d-info">
      <button type="button" class="rh-back" id="rh-back">&larr; Back to the hall</button>
      ${rarityChip(r.rarity)}
      <h3>${r.name}</h3>
      <p class="rh-epithet">${r.epithet || ""}</p>
      <dl class="rh-facts"><div><dt>Type</dt><dd>${r.type}</dd></div><div><dt>Element</dt><dd>${r.element}</dd></div><div><dt>Seat</dt><dd>${r.onStage ? "Relics stage" : "The Hall"}</dd></div></dl>
      <div class="rh-stats">${statBars(r.stats)}</div>
      <blockquote class="rh-lore">${r.lore}</blockquote>
      <div class="rh-pager"><button type="button" id="rh-prev">&larr; Prev</button><button type="button" id="rh-next">Next &rarr;</button></div>
    </div>`;
  box.hidden = false;
  const canvas = $("#rh-big", box);
  const view = makeView(r);
  const controls = new OrbitControls(view.cam, canvas);
  controls.target.copy(view.base);
  controls.enableDamping = true; controls.dampingFactor = 0.07;
  controls.enablePan = false; controls.minDistance = 3.2; controls.maxDistance = 9;
  controls.autoRotate = true; controls.autoRotateSpeed = 1.4;
  controls.minPolarAngle = Math.PI * 0.2; controls.maxPolarAngle = Math.PI * 0.62;
  detail = { view, controls, canvas, idx };
  $("#rh-back", box).addEventListener("click", closeDetail);
  const step = (d) => openDetail(data.relics[(idx + d + data.relics.length) % data.relics.length].id);
  $("#rh-prev", box).addEventListener("click", () => step(-1));
  $("#rh-next", box).addEventListener("click", () => step(1));
  $("#rh-back", box).focus();
}

function closeDetail() {
  if (!detail) return;
  detail.controls.dispose();
  detail = null;
  const box = $("#rh-detail", hall);
  box.hidden = true; box.innerHTML = "";
}

function frame(now) {
  if (!open) return;
  raf = requestAnimationFrame(frame);
  const t = (now - t0) / 1000;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (detail) {
    detail.controls.update();
    drawView(detail.view, detail.canvas, t, dpr);
  } else {
    for (const v of views) { v.view.model.group.rotation.y = v.view.spin + t * 0.5; drawView(v.view, v.canvas, t, Math.min(dpr, 1.5)); }
  }
}

function prefersReducedMotion() {
  return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}
function hallBgVideo() { return hall && $("#rh-bg-video", hall); }
function playHallBg() {
  const v = hallBgVideo(); if (!v || prefersReducedMotion()) return;
  const p = v.play(); if (p && p.catch) p.catch(() => {});
}
function pauseHallBg() {
  const v = hallBgVideo(); if (!v) return;
  try { v.pause(); } catch (_) {}
}
function openHall() {
  if (!data) return;
  ensureRenderer();
  if (!hall) buildHall();
  hall.hidden = false; open = true;
  document.body.classList.add("relic-hall-open");
  playHallBg();
  cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  $("#rh-close", hall).focus();
}
function closeHall() {
  closeDetail();
  open = false; cancelAnimationFrame(raf);
  pauseHallBg();
  if (hall) hall.hidden = true;
  document.body.classList.remove("relic-hall-open");
}

function addChip() {
  const bar = $("#float-actions");
  if (!bar || $("#btn-hall")) return;
  const b = el("button", "btn-chip btn-hall", "Relic Hall");
  b.type = "button"; b.id = "btn-hall"; b.title = "Behold every relic up close";
  b.addEventListener("click", openHall);
  bar.insertBefore(b, bar.firstChild);
}

// leave the hall when the user switches tabs
window.addEventListener("telephantim-scene", (e) => {
  const d = e.detail || {};
  if (d.scene && d.scene !== "telephantim") closeHall();
});

async function init() {
  try {
    const res = await fetch(DATA_URL, { cache: "no-cache" });
    data = await res.json();
  } catch (err) {
    console.warn("[relic-hall] data/relics.json failed to load", err);
    return;
  }
  addChip();
  window.TelephantimRelicHall = { open: openHall, close: closeHall, data };
  if (/[?&]hall=1\b/.test(location.search)) { setTimeout(openHall, 600); }
  const q = new URLSearchParams(location.search).get("relic");
  if (q) setTimeout(() => { openHall(); setTimeout(() => openDetail(q), 300); }, 700);
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
