/* Gilded Steel Town v13: mobile touch controls (Atlas Gilded Steel tokens + direct town turn + Sprint). */
(function () {
  if (window.__townTouchControls) return;
  var q = new URLSearchParams(location.search);
  var forced = q.get("touch") === "1";
  var isTouch = ("ontouchstart" in window) || (navigator.maxTouchPoints > 0) || (window.matchMedia && matchMedia("(pointer: coarse)").matches);
  if (!forced && !isTouch) return;
  if (q.get("touch") === "0") return;
  window.__townTouchControls = { active: true, forced: forced, sprinting: false };
  var Z = 34;
  var css = "" +
    ":root{--gs-navy:#141B2E;--gs-steel:#3A4A68;--gs-gunmetal:#232E47;--gs-gold:#C9A24A;--gs-gold-hi:#E8C268;--gs-ember:#E8632C;--gs-text:#F2EDE4;--gs-text-dim:#B8C2D6;--gs-glass:rgba(20,27,46,0.74);--gs-bevel:inset 0 1px 0 rgba(232,194,104,0.35),0 6px 18px rgba(18,24,42,0.45);--gs-glow-gold:0 0 10px rgba(232,194,104,0.45);--gs-glow-ember:0 0 12px rgba(232,99,44,0.65);--gs-safe-t:env(safe-area-inset-top,0px);--gs-safe-r:env(safe-area-inset-right,0px);--gs-safe-b:env(safe-area-inset-bottom,0px);--gs-safe-l:env(safe-area-inset-left,0px);--gs-ease:cubic-bezier(0.22,1,0.36,1);--gs-font-ui:\"Segoe UI\",system-ui,sans-serif;}" +
    ".gs-touch-look{position:fixed;top:0;left:0;right:0;bottom:0;width:100vw;touch-action:none;z-index:" + Z + ";pointer-events:none;background:transparent;}" +
    ".gs-touch-look__hint{position:absolute;right:calc(16px + var(--gs-safe-r));bottom:12px;padding:5px 10px;font-family:var(--gs-font-ui);font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:var(--gs-text-dim);background:var(--gs-glass);border:1px solid rgba(201,162,74,0.45);clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px);pointer-events:none;opacity:0.85;transition:opacity 400ms var(--gs-ease);}" +
    ".gs-touch-look.is-active .gs-touch-look__hint{opacity:0;}" +
    ".gs-touch-pad{position:fixed;left:calc(16px + var(--gs-safe-l));bottom:calc(84px + var(--gs-safe-b));width:112px;height:112px;border-radius:50%;background:radial-gradient(circle,rgba(27,37,64,0.48),rgba(20,27,46,0.72));border:1px solid rgba(201,162,74,0.65);box-shadow:var(--gs-bevel);touch-action:none;z-index:" + (Z + 2) + ";pointer-events:auto;}" +
    ".gs-touch-pad__knob{position:absolute;left:50%;top:50%;width:44px;height:44px;border-radius:50%;transform:translate(-50%,-50%);background:linear-gradient(180deg,var(--gs-steel),var(--gs-gunmetal));border:1px solid var(--gs-gold-hi);box-shadow:var(--gs-glow-gold);pointer-events:none;transition:transform 0.04s linear;}" +
    ".gs-touch-pad.is-active .gs-touch-pad__knob{border-color:var(--gs-ember);box-shadow:var(--gs-glow-ember);}" +
    "#ttcJump,#ttcSprint{position:fixed;right:calc(16px + var(--gs-safe-r));min-width:66px;height:36px;padding:0 13px;border-radius:18px;background:var(--gs-glass);border:1.5px solid rgba(201,162,74,0.65);box-shadow:var(--gs-bevel);color:var(--gs-text);font:600 12px var(--gs-font-ui);letter-spacing:0.06em;text-transform:uppercase;touch-action:none;z-index:" + (Z + 2) + ";pointer-events:auto;}" +
    "#ttcJump{bottom:calc(84px + var(--gs-safe-b));}" +
    "#ttcSprint{bottom:calc(128px + var(--gs-safe-b));}" +
    "#ttcJump:active,#ttcSprint.is-on{background:rgba(232,99,44,0.34);border-color:var(--gs-ember);box-shadow:var(--gs-glow-ember);color:#FFF5E6;}" +
    "@media (max-height:520px){.gs-touch-pad{width:94px;height:94px;left:calc(12px + var(--gs-safe-l));bottom:calc(62px + var(--gs-safe-b));}.gs-touch-pad__knob{width:38px;height:38px;}#ttcJump{height:32px;bottom:calc(62px + var(--gs-safe-b));}#ttcSprint{height:32px;bottom:calc(100px + var(--gs-safe-b));}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  var look = document.createElement("div"); look.id = "ttcLook"; look.className = "gs-touch-look";
  var hint = document.createElement("div"); hint.className = "gs-touch-look__hint"; hint.textContent = "Drag to Look";
  look.appendChild(hint);
  var stick = document.createElement("div"); stick.id = "ttcStick"; stick.className = "gs-touch-pad";
  var nub = document.createElement("div"); nub.id = "ttcNub"; nub.className = "gs-touch-pad__knob";
  stick.appendChild(nub);
  var jump = document.createElement("button"); jump.id = "ttcJump"; jump.type = "button"; jump.textContent = "Jump";
  var sprint = document.createElement("button"); sprint.id = "ttcSprint"; sprint.type = "button"; sprint.textContent = "Sprint";
  document.body.appendChild(look); document.body.appendChild(stick); document.body.appendChild(sprint); document.body.appendChild(jump);
  function exec(cmd) { try { if (typeof window.ueExec === "function") return window.ueExec(cmd); } catch (e) {} }
  function setKey(code, down) { try { var c = document.getElementById("canvas") || document.querySelector("canvas") || document; var ev = new KeyboardEvent(down ? "keydown" : "keyup", { code: code, key: code === "Space" ? " " : code.replace("Key", "").toLowerCase(), bubbles: true, cancelable: true }); c.dispatchEvent(ev); window.dispatchEvent(ev); } catch (e) {} }
  function findTouch(list, id) { for (var i = 0; i < list.length; i++) if (list[i].identifier === id) return list[i]; return null; }
  var stickId = null, sx = 0, sy = 0, curX = 0, curY = 0, moveTimer = null;
  function sendMove(nx, ny) { curX = nx; curY = ny; exec("town move " + nx.toFixed(2) + " " + (-ny).toFixed(2)); setKey("KeyW", ny < -0.25); setKey("KeyS", ny > 0.25); setKey("KeyA", nx < -0.25); setKey("KeyD", nx > 0.25); }
  function updateStick(cx, cy) { var r = stick.getBoundingClientRect(); var maxR = Math.max(24, r.width * 0.42); var dx = cx - sx, dy = cy - sy; var d = Math.hypot(dx, dy); if (d > maxR) { dx = dx * maxR / d; dy = dy * maxR / d; } nub.style.transform = "translate(calc(-50% + " + Math.round(dx) + "px), calc(-50% + " + Math.round(dy) + "px))"; sendMove(dx / maxR, dy / maxR); }
  function endStick() { stickId = null; stick.classList.remove("is-active"); nub.style.transform = "translate(-50%,-50%)"; if (moveTimer) { clearInterval(moveTimer); moveTimer = null; } sendMove(0, 0); }
  stick.addEventListener("touchstart", function (e) { if (stickId !== null) return; var t = e.changedTouches[0]; stickId = t.identifier; var r = stick.getBoundingClientRect(); sx = r.left + r.width / 2; sy = r.top + r.height / 2; stick.classList.add("is-active"); updateStick(t.clientX, t.clientY); if (!moveTimer) moveTimer = setInterval(function () { if (stickId !== null) exec("town move " + curX.toFixed(2) + " " + (-curY).toFixed(2)); }, 80); e.preventDefault(); }, { passive: false });
  stick.addEventListener("touchmove", function (e) { var t = findTouch(e.changedTouches, stickId); if (!t) return; updateStick(t.clientX, t.clientY); e.preventDefault(); }, { passive: false });
  stick.addEventListener("touchend", function (e) { if (findTouch(e.changedTouches, stickId)) endStick(); e.preventDefault(); }, { passive: false });
  stick.addEventListener("touchcancel", function (e) { if (findTouch(e.changedTouches, stickId)) endStick(); e.preventDefault(); }, { passive: false });
  // v13g: two-finger pinch zooms the camera (town zoom <delta cm>); pinch never turns into look.
  // v13h: pinch only counts fingers that landed on the look/world area. Joystick, buttons and HUD touches are tracked separately and never join a pinch.
  var pinch = { active: false, ids: null, d0: 0 };
  var worldIds = {};
  var NOT_WORLD = "#ttcStick, #ttcJump, #ttcSprint, button, input, textarea, select, a, label, [contenteditable], .th-bottom, .th-top-btns, .th-btn, .th-chip, .th-tab, .th-tabs, .th-panel, .th-chat-drawer, .th-chat-list, .th-say-row, .th-modal, .th-tv-panel, .th-tv-ctrls, .th-tv-tabs, .th-tabula, .th-shelf-list, .th-shelf-form, .th-build-bar, .th-build-row, .th-min-btn, .th-home, .th-sigil, .th-mem, .tm-panel, .tm-menu, #townMenu, [data-town-menu]";
  function isWorldTarget(t) {
    if (!t || t === document || t === document.body || t === document.documentElement) return true;
    if (t.id === "ttcLook" || t.id === "canvas" || (t.tagName && t.tagName.toLowerCase() === "canvas")) return true;
    if (t.closest && t.closest("#ttcLook")) return true;
    if (t.closest && t.closest(NOT_WORLD)) return false;
    return true;
  }
  function trackStarts(e) { var ok = isWorldTarget(e.target); for (var i = 0; i < e.changedTouches.length; i++) { var id = e.changedTouches[i].identifier; if (ok) worldIds[id] = (e.target === look || (e.target.closest && e.target.closest("#ttcLook"))) ? "look" : "world"; else delete worldIds[id]; } }
  function trackEnds(e) { for (var i = 0; i < e.changedTouches.length; i++) delete worldIds[e.changedTouches[i].identifier]; }
  function worldTouches(list) { var out = []; for (var i = 0; i < list.length; i++) if (worldIds[list[i].identifier]) out.push(list[i]); return out; }
  document.addEventListener("touchstart", trackStarts, { passive: true, capture: true });
  document.addEventListener("touchend", trackEnds, { passive: true, capture: true });
  document.addEventListener("touchcancel", trackEnds, { passive: true, capture: true });
  var zoomAcc = 0, zoomTimer = null;
  window.__townZoom = window.__townZoom || { pinchEvents: 0, wheelEvents: 0, sent: [] };
  function queueZoom(deltaCm, kind) {
    zoomAcc += deltaCm;
    window.__townZoom[kind] = (window.__townZoom[kind] || 0) + 1;
    if (zoomTimer) return;
    zoomTimer = setTimeout(function () {
      zoomTimer = null;
      var d = Math.round(zoomAcc); zoomAcc = 0;
      if (d) { exec("town zoom " + d); window.__townZoom.sent.push(d); if (window.__townZoom.sent.length > 40) window.__townZoom.sent.shift(); }
    }, 50);
  }
  window.__townQueueZoom = queueZoom;
  function touchDist(a, b) { return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); }
  function pinchStart(e) {
    var w = worldTouches(e.touches);
    if (w.length < 2) return false;
    pinch.active = true; pinch.ids = [w[0].identifier, w[1].identifier];
    pinch.d0 = touchDist(w[0], w[1]);
    lookId = null; look.classList.remove("is-active");
    return true;
  }
  function pinchMove(e) {
    if (!pinch.active) return false;
    var a = findTouch(e.touches, pinch.ids[0]), b = findTouch(e.touches, pinch.ids[1]);
    if (!a || !b) return true;
    var d = touchDist(a, b);
    var dd = d - pinch.d0; pinch.d0 = d;
    // fingers apart (dd > 0) = zoom in = shorter arm
    if (Math.abs(dd) > 0.5) queueZoom(-dd * 2.2, "pinchEvents");
    return true;
  }
  function pinchEnd(e) {
    if (!pinch.active) return;
    var a = findTouch(e.touches, pinch.ids[0]), b = findTouch(e.touches, pinch.ids[1]);
    if (!a || !b) {
      pinch.active = false; pinch.ids = null;
      // if one look-area finger stays down, resume look from its current spot without a jump (never the joystick finger)
      var w = worldTouches(e.touches).filter(function (t) { return worldIds[t.identifier] === "look"; });
      if (w.length === 1) { lookId = w[0].identifier; lx = w[0].clientX; ly = w[0].clientY; look.classList.add("is-active"); }
    }
  }
  var lookId = null, lx = 0, ly = 0;
  function lookEvent(dx, dy) { var dyaw = +(dx * 0.28).toFixed(2); var dpitch = +(-dy * 0.24).toFixed(2); if (dyaw || dpitch) exec("town turn " + dyaw + " " + dpitch); var T = window.__townTouchControls; T.lookEvents = (T.lookEvents || 0) + 1; if (dpitch) T.pitchEvents = (T.pitchEvents || 0) + 1; if (dyaw) T.yawEvents = (T.yawEvents || 0) + 1; T.lastLook = [dyaw, dpitch]; }
  // HEP-47: the look layer covers the whole screen, so it routes touches itself: joystick zone -> stick, buttons/HUD -> left alone.
  function inRect(el, x, y, pad) { if (!el) return false; var r = el.getBoundingClientRect(); pad = pad || 0; return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad; }
  // HEP-47b: while the title gate, the loading cover or an error card is showing, touch look stays off
  // so taps (Enter Town, options, Reload) reach the screen normally.
  function loadingShowing() {
    try {
      var g = document.querySelector(".ut-title-gate");
      if (g && !g.classList.contains("is-hidden")) return true;
      var c = document.getElementById("cover");
      if (c && !c.hidden) return true;
      var err = document.getElementById("error");
      if (err && err.style.display === "block") return true;
    } catch (e) {}
    return false;
  }
  window.__townTouchControls.loadingShowing = loadingShowing;
  function routeStart(e) {
    if (loadingShowing()) return "ui";
    var t = e.changedTouches[0]; if (!t) return "none";
    if (inRect(stick, t.clientX, t.clientY, 10)) return "stick";
    var el = document.elementFromPoint(t.clientX, t.clientY);
    if (el && el !== look && el.closest && el.closest(NOT_WORLD + ", #ttcTilt")) return "ui";
    return "look";
  }
  var fwdStick = {};
  function stickStartFrom(t) { if (stickId !== null) return; stickId = t.identifier; var r = stick.getBoundingClientRect(); sx = r.left + r.width / 2; sy = r.top + r.height / 2; stick.classList.add("is-active"); updateStick(t.clientX, t.clientY); if (!moveTimer) moveTimer = setInterval(function () { if (stickId !== null) exec("town move " + curX.toFixed(2) + " " + (-curY).toFixed(2)); }, 80); }
  document.addEventListener("touchstart", function (e) {
    var route = routeStart(e);
    if (route === "ui") return; // let HUD buttons, panels and inputs get the touch
    if (route === "stick") { var st = e.changedTouches[0]; fwdStick[st.identifier] = true; stickStartFrom(st); e.preventDefault(); return; }
    worldIds[e.changedTouches[0].identifier] = "look";
    if (pinchStart(e) || pinch.active) { e.preventDefault(); return; }
    if (lookId !== null) { e.preventDefault(); return; }
    var t = e.changedTouches[0]; lookId = t.identifier; lx = t.clientX; ly = t.clientY; look.classList.add("is-active"); e.preventDefault();
  }, { passive: false });
  document.addEventListener("touchmove", function (e) {
    var fs = findTouch(e.changedTouches, stickId);
    if (fs && fwdStick[stickId]) { updateStick(fs.clientX, fs.clientY); e.preventDefault(); }
    if (pinch.active) { e.preventDefault(); return; }
    var t = findTouch(e.changedTouches, lookId); if (!t) return; var dx = t.clientX - lx, dy = t.clientY - ly; lx = t.clientX; ly = t.clientY; if (dx || dy) lookEvent(dx, dy); e.preventDefault();
  }, { passive: false });
  function lookEnd(e) {
    // HEP-47b: only swallow touchend when this gesture was a look / stick / pinch gesture.
    // Otherwise the tap belongs to a button (Enter Town etc.) and its click must still fire.
    var ours = pinch.active || lookId !== null;
    for (var i = 0; i < e.changedTouches.length; i++) {
      var id = e.changedTouches[i].identifier;
      if (fwdStick[id]) { ours = true; delete fwdStick[id]; if (id === stickId) endStick(); }
      if (id === lookId) ours = true;
    }
    pinchEnd(e); if (pinch.active) { if (e.cancelable) e.preventDefault(); return; } if (findTouch(e.changedTouches, lookId)) { lookId = null; look.classList.remove("is-active"); }
    if (ours && !loadingShowing() && e.cancelable) e.preventDefault();
  }
  document.addEventListener("touchend", lookEnd, { passive: false });
  document.addEventListener("touchcancel", lookEnd, { passive: false });
  document.addEventListener("touchstart", function (e) { if (loadingShowing()) return; if (worldTouches(e.touches).length >= 2) { if (!pinch.active) pinchStart(e); if (e.cancelable) e.preventDefault(); } }, { passive: false, capture: true });
  document.addEventListener("touchmove", function (e) { if (pinch.active && e.touches.length >= 2) { pinchMove(e); if (e.cancelable) e.preventDefault(); } else if (e.touches.length >= 2 && e.cancelable) { e.preventDefault(); } }, { passive: false, capture: true });
  document.addEventListener("touchend", function (e) { pinchEnd(e); }, { passive: true, capture: true });
  document.addEventListener("touchcancel", function (e) { pinchEnd(e); }, { passive: true, capture: true });
  var mouseLook = false;
  document.addEventListener("mousedown", function (e) { if (loadingShowing()) return; if (!isWorldTarget(e.target) || (e.target.closest && e.target.closest("#ttcTilt"))) return; mouseLook = true; lx = e.clientX; ly = e.clientY; look.classList.add("is-active"); });
  window.addEventListener("mousemove", function (e) { if (!mouseLook) return; var dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; if (dx || dy) lookEvent(dx, dy); });
  window.addEventListener("mouseup", function () { if (mouseLook) { mouseLook = false; look.classList.remove("is-active"); } });
  function doJump(e) { exec("town jump"); setKey("Space", true); setTimeout(function () { setKey("Space", false); }, 80); window.__townTouchControls.jumps = (window.__townTouchControls.jumps || 0) + 1; if (e) { e.preventDefault(); e.stopPropagation(); } }
  jump.addEventListener("touchstart", doJump, { passive: false });
  jump.addEventListener("click", function (e) { if (e.detail === 0 || !("ontouchstart" in window)) doJump(e); });
  function toggleSprint(e) { window.__townTouchControls.sprinting = !window.__townTouchControls.sprinting; var on = window.__townTouchControls.sprinting; sprint.classList.toggle("is-on", on); sprint.textContent = on ? "Sprint: On" : "Sprint"; exec("town sprint " + (on ? "on" : "off")); if (e) { e.preventDefault(); e.stopPropagation(); } }
  sprint.addEventListener("touchstart", toggleSprint, { passive: false });
  sprint.addEventListener("click", function (e) { if (e.detail === 0 || !("ontouchstart" in window)) toggleSprint(e); });
})();