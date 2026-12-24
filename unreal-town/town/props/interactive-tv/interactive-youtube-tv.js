/**
 * UnrealTownYouTubeTV: drop-in interactive YouTube TV for Gilded Steel Town (Unreal Engine 5.9 WebAssembly, browser).
 * Zero dependencies. Real YouTube playback cannot be copied into a WebGL texture (cross-origin / DRM rules),
 * so the live YouTube iframe is shown in a DOM layer above the canvas in one of three modes:
 *   - "theater":   framed Gilded Steel TV overlay (press E at a TV in town -> tv.open()).
 *   - "projected": the iframe is warped with CSS matrix3d onto the 3D screen quad, using the four
 *                  screen-corner sockets projected to canvas pixels: setScreenQuad(tl, tr, bl, br).
 *   - "pip":       compact corner dock so the player can keep walking while YouTube plays.
 *
 * Events (on window):
 *   ut:tv:state  detail { playing, videoId, title, mode, open, muted }
 *   ut:tv:open   detail { mode }
 *   ut:tv:close  detail { videoId }
 */

const ID_RE = /^[A-Za-z0-9_-]{11}$/;

export const TELEPHANTIX_PRESETS = [
  { title: "Into the Wind — Telephantix", videoId: "13KmllsYBl8" },
];

/** Pull an 11-character YouTube video id out of a URL or raw id. Returns null if none found. */
export function parseYouTubeId(input) {
  if (input == null) return null;
  const s = String(input).trim();
  if (!s) return null;
  if (ID_RE.test(s)) return s;
  let url;
  try {
    url = new URL(/^[a-z]+:\/\//i.test(s) ? s : "https://" + s);
  } catch (_) {
    return null;
  }
  const hostName = url.hostname.replace(/^www\.|^m\.|^music\./, "").toLowerCase();
  let id = null;
  if (hostName === "youtu.be") {
    id = url.pathname.split("/").filter(Boolean)[0] || null;
  } else if (hostName === "youtube.com" || hostName === "youtube-nocookie.com") {
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts[0] === "watch") id = url.searchParams.get("v");
    else if (["embed", "shorts", "live", "v"].includes(parts[0])) id = parts[1] || null;
    else if (url.searchParams.get("v")) id = url.searchParams.get("v");
  }
  return id && ID_RE.test(id) ? id : null;
}

/* ---- projective mapping: unit square -> quad, as a CSS matrix3d ---- */
function adj3(m) {
  return [
    m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4],
    m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5],
    m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3],
  ];
}
function mulmm(a, b) {
  const c = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    let s = 0;
    for (let k = 0; k < 3; k++) s += a[3 * i + k] * b[3 * k + j];
    c[3 * i + j] = s;
  }
  return c;
}
function mulmv(m, v) {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
}
function basisToPoints(x1, y1, x2, y2, x3, y3, x4, y4) {
  const m = [x1, x2, x3, y1, y2, y3, 1, 1, 1];
  const v = mulmv(adj3(m), [x4, y4, 1]);
  return mulmm(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]);
}
/** Homography mapping the rect (0,0)-(w,h) onto quad tl,tr,bl,br. Returns 9 numbers or null. */
export function quadHomography(w, h, tl, tr, bl, br) {
  const s = basisToPoints(0, 0, w, 0, 0, h, w, h);
  const d = basisToPoints(tl.x, tl.y, tr.x, tr.y, bl.x, bl.y, br.x, br.y);
  const t = mulmm(d, adj3(s));
  if (!isFinite(t[8]) || Math.abs(t[8]) < 1e-12) return null;
  return t.map((v) => v / t[8]);
}
function homographyToMatrix3d(t) {
  // CSS matrix3d is column-major 4x4. 2D homography [a b c; d e f; g h i] maps to
  // columns (a,d,0,g), (b,e,0,h), (0,0,1,0), (c,f,0,i).
  const [a, b, c, d, e, f, g, h, i] = t;
  return "matrix3d(" + [a, d, 0, g, b, e, 0, h, 0, 0, 1, 0, c, f, 0, i].map((v) => +v.toFixed(6)).join(",") + ")";
}
function applyH(t, x, y) {
  const w = t[6] * x + t[7] * y + t[8];
  return { x: (t[0] * x + t[1] * y + t[2]) / w, y: (t[3] * x + t[4] * y + t[5]) / w };
}
function pt(p) {
  if (!p) return null;
  if (Array.isArray(p)) return { x: +p[0], y: +p[1] };
  return { x: +p.x, y: +p.y };
}

const MODES = ["theater", "projected", "pip"];

export class UnrealTownYouTubeTV {
  /**
   * @param {object} opts
   *   container       element to mount into (default document.body)
   *   presets         [{title, videoId|url}] Telephantix channel presets (default TELEPHANTIX_PRESETS)
   *   mode            initial mode: "theater" | "projected" | "pip" (default "theater")
   *   closeOnEscape   default true
   *   keyboardCapture when open in theater mode, stop key events from reaching the game (default true)
   *   pauseOnClose    default true (false keeps audio playing in pip instead)
   *   onState         optional callback(detail) alongside the ut:tv:state event
   */
  constructor(opts = {}) {
    this.opts = Object.assign({ container: null, presets: TELEPHANTIX_PRESETS.slice(), mode: "theater",
      closeOnEscape: true, keyboardCapture: true, pauseOnClose: true, onState: null }, opts);
    this.presets = (this.opts.presets || []).map((p) => ({ title: p.title || "Untitled", videoId: parseYouTubeId(p.videoId || p.url) })).filter((p) => p.videoId);
    this.mode = MODES.includes(this.opts.mode) ? this.opts.mode : "theater";
    this.isOpen = false;
    this.playing = false;
    this.muted = false;
    this.videoId = null;
    this.title = "";
    this.quad = null;
    this.quadMode = "homography"; // or "bounds"
    this._mounted = false;
    this._w = 640; this._h = 360;
    this._onKey = this._onKey.bind(this);
    this._onMsg = this._onMsg.bind(this);
    this._onResize = () => { if (this.mode === "projected") this._applyQuad(); };
  }

  /* ---------------- DOM ---------------- */
  mount(container) {
    if (this._mounted) return this;
    const host = container || this.opts.container || document.body;
    const root = document.createElement("div");
    root.className = "utytv-root";
    root.hidden = true;
    root.dataset.mode = this.mode;
    root.dataset.playing = "false";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-label", "Interactive YouTube TV");
    root.innerHTML = [
      '<div class="utytv-backdrop" data-act="backdrop"></div>',
      '<div class="utytv-set">',
      '  <span class="utytv-corner utytv-corner-tl"></span><span class="utytv-corner utytv-corner-tr"></span>',
      '  <span class="utytv-corner utytv-corner-bl"></span><span class="utytv-corner utytv-corner-br"></span>',
      '  <div class="utytv-topbar"><span class="utytv-lamp" aria-hidden="true"></span><span class="utytv-title">Gilded Steel TV</span><span class="utytv-brand">Telephantix</span></div>',
      '  <div class="utytv-screenrow">',
      '    <div class="utytv-speaker" aria-hidden="true"></div>',
      '    <div class="utytv-screen">',
      '      <div class="utytv-idle"><div class="utytv-idle-mark">Telephantix TV</div><div class="utytv-idle-hint">Paste a YouTube link or pick a channel video below.</div></div>',
      '    </div>',
      '    <div class="utytv-speaker" aria-hidden="true"></div>',
      '  </div>',
      '  <div class="utytv-deck">',
      '    <div class="utytv-row"><input class="utytv-input" type="text" inputmode="url" spellcheck="false" autocomplete="off" placeholder="Paste a YouTube link or video ID" aria-label="YouTube link" /><button class="utytv-btn utytv-btn-primary" data-act="load">Play</button></div>',
      '    <div class="utytv-row utytv-presets"><span class="utytv-presets-label">Channel</span></div>',
      '    <div class="utytv-row utytv-controls">',
      '      <button class="utytv-btn" data-act="playpause" aria-label="Play or pause">Pause</button>',
      '      <button class="utytv-btn" data-act="mute" aria-pressed="false">Mute</button>',
      '      <button class="utytv-btn" data-act="togglemode" title="Switch Theater / Mini dock">Mini Dock</button>',
      '      <span class="utytv-status" aria-live="polite"></span>',
      '      <button class="utytv-btn utytv-btn-close" data-act="close" aria-label="Close TV">Close ✕</button>',
      '    </div>',
      '  </div>',
      '  <div class="utytv-bottomtrim" aria-hidden="true"></div>',
      '</div>',
    ].join("");
    host.appendChild(root);
    this.root = root;
    this.setEl = root.querySelector(".utytv-set");
    this.screenEl = root.querySelector(".utytv-screen");
    this.idleEl = root.querySelector(".utytv-idle");
    this.inputEl = root.querySelector(".utytv-input");
    this.titleEl = root.querySelector(".utytv-title");
    this.statusEl = root.querySelector(".utytv-status");
    this.presetsEl = root.querySelector(".utytv-presets");
    this.playBtn = root.querySelector('[data-act="playpause"]');
    this.muteBtn = root.querySelector('[data-act="mute"]');
    this.modeBtn = root.querySelector('[data-act="togglemode"]');
    this._renderPresets();

    root.addEventListener("click", (ev) => {
      const t = ev.target.closest("[data-act], .utytv-chip");
      if (!t) return;
      if (t.classList.contains("utytv-chip")) { this.playPreset(t.dataset.videoId); return; }
      const act = t.dataset.act;
      if (act === "load") this._loadFromInput();
      else if (act === "playpause") this.togglePlay();
      else if (act === "mute") this.toggleMute();
      else if (act === "togglemode") this.toggleMode();
      else if (act === "close") this.close();
      else if (act === "backdrop" && this.mode === "theater") this.close();
    });
    this.inputEl.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") { ev.preventDefault(); this._loadFromInput(); }
    });
    this._mounted = true;
    return this;
  }

  _renderPresets() {
    this.presetsEl.querySelectorAll(".utytv-chip").forEach((c) => c.remove());
    for (const p of this.presets) {
      const b = document.createElement("button");
      b.className = "utytv-chip";
      b.type = "button";
      b.dataset.videoId = p.videoId;
      b.textContent = p.title;
      this.presetsEl.appendChild(b);
    }
  }

  /** Add a channel preset at runtime: addPreset("Title", "<url or id>"). */
  addPreset(title, urlOrId) {
    const id = parseYouTubeId(urlOrId);
    if (!id) return false;
    if (!this.presets.some((p) => p.videoId === id)) this.presets.push({ title: title || id, videoId: id });
    if (this._mounted) this._renderPresets();
    return true;
  }

  /* ---------------- open / close / modes ---------------- */
  /** Open the TV. open({ mode, url|videoId, title }) */
  open(o = {}) {
    this.mount();
    if (o.mode && MODES.includes(o.mode)) this.mode = o.mode;
    else if (this.mode === "projected" && !this.quad) this.mode = "theater";
    this.isOpen = true;
    this.root.hidden = false;
    this._applyMode();
    window.addEventListener("keydown", this._onKey, true);
    window.addEventListener("keyup", this._onKey, true);
    window.addEventListener("message", this._onMsg);
    window.addEventListener("resize", this._onResize);
    const src = o.url || o.videoId;
    if (src) this.load(src, { title: o.title, autoplay: o.autoplay !== false });
    this._emit("ut:tv:open", { mode: this.mode });
    this._emitState();
    return this;
  }

  close() {
    if (!this._mounted || !this.isOpen) return this;
    if (this.opts.pauseOnClose) { this._cmd("pauseVideo"); this.playing = false; }
    else if (this.videoId && this.mode !== "pip") { this.mode = "pip"; }
    if (this.opts.pauseOnClose || !this.videoId) {
      this.isOpen = false;
      this.root.hidden = true;
      window.removeEventListener("keydown", this._onKey, true);
      window.removeEventListener("keyup", this._onKey, true);
    } else {
      this._applyMode();
    }
    this._syncButtons();
    this._emit("ut:tv:close", { videoId: this.videoId });
    this._emitState();
    return this;
  }

  setMode(mode) {
    if (!MODES.includes(mode)) return this;
    if (mode === "projected" && !this.quad) mode = "theater";
    this.mode = mode;
    if (this._mounted) this._applyMode();
    this._emitState();
    return this;
  }

  /** Theater <-> Mini dock. From projected, goes to the mini dock. */
  toggleMode() {
    if (this.mode === "theater") return this.setMode("pip");
    return this.setMode("theater");
  }

  _applyMode() {
    this.root.dataset.mode = this.mode;
    this.root.dataset.playing = String(this.playing);
    if (this.mode === "projected") {
      this._applyQuad();
    } else {
      this.setEl.style.transform = "";
      this.setEl.style.width = "";
      this.setEl.style.height = "";
      this.setEl.classList.remove("utytv-deck-collapsed");
    }
    this._syncButtons();
  }

  /**
   * Project the player onto the 3D screen. tl, tr, bl, br are the four screen corners in CSS pixels
   * relative to the viewport (project Socket_Screen_TL/TR/BL/BR from Unreal each frame or when the camera moves).
   * Pass null to leave projected mode.
   * options.fit: "homography" (default, perspective-correct) or "bounds" (axis-aligned bounding rectangle).
   * options.hideWhenSmall: hide the projected set if the quad is narrower than this many pixels (default 48).
   */
  setScreenQuad(tl, tr, bl, br, options = {}) {
    if (tl == null) { this.quad = null; if (this.mode === "projected") this.setMode("theater"); return this; }
    const q = { tl: pt(tl), tr: pt(tr), bl: pt(bl), br: pt(br) };
    if ([q.tl, q.tr, q.bl, q.br].some((p) => !p || !isFinite(p.x) || !isFinite(p.y))) return this;
    this.quad = q;
    this.quadMode = options.fit === "bounds" ? "bounds" : "homography";
    this.quadMinWidth = options.hideWhenSmall == null ? 48 : options.hideWhenSmall;
    this.mount();
    if (this.mode !== "projected" && this.isOpen && options.switchMode !== false && this.mode !== "pip") this.mode = "projected";
    if (this.mode === "projected") this._applyMode();
    return this;
  }

  _applyQuad() {
    if (!this.quad) return;
    const { tl, tr, bl, br } = this.quad;
    const xs = [tl.x, tr.x, bl.x, br.x], ys = [tl.y, tr.y, bl.y, br.y];
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const bw = Math.max(1, maxX - minX), bh = Math.max(1, maxY - minY);
    this.setEl.style.visibility = bw < this.quadMinWidth ? "hidden" : "";
    if (this.quadMode === "bounds") {
      this._w = bw; this._h = bh;
      Object.assign(this.setEl.style, { width: bw + "px", height: bh + "px", transform: "translate(" + minX + "px," + minY + "px)" });
      return;
    }
    // Use a 16:9 source rectangle whose size roughly matches the quad, for crisp rasterization.
    const w = Math.max(160, Math.round(bw)), h = Math.round(w * 9 / 16);
    this._w = w; this._h = h;
    this.setEl.style.width = w + "px";
    this.setEl.style.height = h + "px";
    const H = quadHomography(w, h, tl, tr, bl, br);
    this.setEl.style.transform = H ? homographyToMatrix3d(H) : "translate(" + minX + "px," + minY + "px)";
  }

  /** Where a point on the source screen lands, for testing the projection. u,v in 0..1. */
  projectPoint(u, v) {
    if (!this.quad) return null;
    const { tl, tr, bl, br } = this.quad;
    const H = quadHomography(this._w, this._h, tl, tr, bl, br);
    return H ? applyH(H, u * this._w, v * this._h) : null;
  }

  /* ---------------- playback ---------------- */
  _loadFromInput() {
    const v = this.inputEl.value;
    if (!this.load(v)) this._status("That doesn't look like a YouTube link or 11-character video ID.", "error");
  }

  /** Load and play a YouTube URL or id. Returns true if the id was recognized. */
  load(urlOrId, o = {}) {
    const id = parseYouTubeId(urlOrId);
    if (!id) return false;
    this.mount();
    if (!this.isOpen) this.open();
    const preset = this.presets.find((p) => p.videoId === id);
    this.videoId = id;
    this.title = o.title || (preset && preset.title) || "YouTube video " + id;
    this.titleEl.textContent = this.title;
    const autoplay = o.autoplay !== false;
    const params = new URLSearchParams({ autoplay: autoplay ? "1" : "0", rel: "0", enablejsapi: "1", playsinline: "1", modestbranding: "1" });
    try { params.set("origin", window.location.origin); } catch (_) {}
    if (this.muted) params.set("mute", "1");
    const frame = document.createElement("iframe");
    frame.className = "utytv-frame";
    frame.title = this.title;
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.setAttribute("allowfullscreen", "");
    frame.src = "https://www.youtube-nocookie.com/embed/" + id + "?" + params.toString();
    frame.addEventListener("load", () => {
      this._listen();
      if (this.muted) this._cmd("mute");
    });
    if (this.iframe) this.iframe.remove();
    this.iframe = frame;
    this.screenEl.appendChild(frame);
    this.idleEl.hidden = true;
    this.playing = autoplay;
    this.inputEl.value = "";
    this._status("");
    this.presetsEl.querySelectorAll(".utytv-chip").forEach((c) => c.setAttribute("aria-current", String(c.dataset.videoId === id)));
    this._syncButtons();
    this._emitState();
    return true;
  }

  playPreset(videoId) { return this.load(videoId); }

  play() { if (!this.videoId) return this._loadFromInput(); this._cmd("playVideo"); this.playing = true; this._syncButtons(); this._emitState(); }
  pause() { this._cmd("pauseVideo"); this.playing = false; this._syncButtons(); this._emitState(); }
  togglePlay() { if (this.playing) this.pause(); else this.play(); }
  mute() { this.muted = true; this._cmd("mute"); this._syncButtons(); this._emitState(); }
  unmute() { this.muted = false; this._cmd("unMute"); this._syncButtons(); this._emitState(); }
  toggleMute() { if (this.muted) this.unmute(); else this.mute(); }

  _cmd(func, args = []) {
    if (!this.iframe || !this.iframe.contentWindow) return;
    try { this.iframe.contentWindow.postMessage(JSON.stringify({ event: "command", func, args }), "*"); } catch (_) {}
  }
  _listen() {
    if (!this.iframe || !this.iframe.contentWindow) return;
    try { this.iframe.contentWindow.postMessage(JSON.stringify({ event: "listening", id: "utytv", channel: "widget" }), "*"); } catch (_) {}
  }

  _onMsg(ev) {
    if (!this.iframe || ev.source !== this.iframe.contentWindow) return;
    let data = ev.data;
    if (typeof data === "string") { try { data = JSON.parse(data); } catch (_) { return; } }
    if (!data || typeof data !== "object") return;
    let st = null;
    if (data.event === "onStateChange") st = data.info;
    else if (data.event === "infoDelivery" && data.info && typeof data.info.playerState === "number") st = data.info.playerState;
    if (data.event === "infoDelivery" && data.info && data.info.videoData && data.info.videoData.title) {
      const preset = this.presets.find((p) => p.videoId === this.videoId);
      if (!preset && data.info.videoData.title !== this.title) { this.title = data.info.videoData.title; this.titleEl.textContent = this.title; this._emitState(); }
    }
    if (typeof st === "number") {
      // 1 playing, 3 buffering -> playing; 2 paused, 0 ended, 5 cued -> not playing
      const nowPlaying = st === 1 || st === 3;
      if (nowPlaying !== this.playing) { this.playing = nowPlaying; this._syncButtons(); this._emitState(); }
    }
  }

  _onKey(ev) {
    if (!this.isOpen) return;
    const typing = ev.target === this.inputEl;
    if (ev.key === "Escape" && this.opts.closeOnEscape) {
      if (ev.type === "keydown") { ev.preventDefault(); this.close(); }
      if (this.mode === "theater") ev.stopPropagation();
      return;
    }
    // Keep game movement keys from firing while the player types a link or uses theater mode.
    if (this.opts.keyboardCapture && (typing || this.mode === "theater")) ev.stopPropagation();
  }

  _syncButtons() {
    if (!this._mounted) return;
    this.root.dataset.playing = String(this.playing);
    this.playBtn.textContent = this.playing ? "Pause" : "Play";
    this.muteBtn.textContent = this.muted ? "Unmute" : "Mute";
    this.muteBtn.setAttribute("aria-pressed", String(this.muted));
    this.modeBtn.textContent = this.mode === "theater" ? "Mini Dock" : "Theater";
  }

  _status(msg, kind) {
    this.statusEl.textContent = msg || "";
    if (kind) this.statusEl.dataset.kind = kind; else delete this.statusEl.dataset.kind;
  }

  getState() {
    return { playing: !!(this.playing && this.isOpen), videoId: this.videoId, title: this.title, mode: this.mode, open: this.isOpen, muted: this.muted };
  }

  _emitState() {
    const detail = this.getState();
    this._emit("ut:tv:state", detail);
    if (typeof this.opts.onState === "function") { try { this.opts.onState(detail); } catch (_) {} }
  }
  _emit(name, detail) {
    try { window.dispatchEvent(new CustomEvent(name, { detail })); } catch (_) {}
  }

  destroy() {
    if (!this._mounted) return;
    window.removeEventListener("keydown", this._onKey, true);
    window.removeEventListener("keyup", this._onKey, true);
    window.removeEventListener("message", this._onMsg);
    window.removeEventListener("resize", this._onResize);
    this.root.remove();
    this._mounted = false;
    this.isOpen = false;
  }
}

export default UnrealTownYouTubeTV;
