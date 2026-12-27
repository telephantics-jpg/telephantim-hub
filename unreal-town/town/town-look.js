/* Gilded Steel Town HEP-47: free look. Desktop mouse look (pointer lock + click-drag) with
   horizontal yaw AND vertical pitch, sent through the engine's "town turn <dyaw> <dpitch>" bridge
   (engine clamps pitch to -75..+75). Phone Tilt Look toggle (DeviceOrientation) with iOS permission,
   recenter on toggle and smoothing. Works while moving (WASD / arrows / touch stick). */
(function () {
  if (window.__townLook47) return;
  var q = new URLSearchParams(location.search);
  var touchMode = !!window.__townTouchControls || q.get("touch") === "1";
  var L = window.__townLook47 = { ready: true, desktopYaw: 0, desktopPitch: 0, dragLook: 0, lockLook: 0, tiltOn: false, tiltEvents: 0, sent: [], pitch: 0, yaw: 0 };
  function exec(cmd) {
    try {
      if (typeof window.ueExec === "function") { window.ueExec(cmd); return true; }
      if (typeof window.SendConsoleCommand === "function") { window.SendConsoleCommand(cmd); return true; }
    } catch (e) {}
    return false;
  }
  var accYaw = 0, accPitch = 0, flushTimer = null;
  function flush() {
    flushTimer = null;
    var y = +accYaw.toFixed(2), p = +accPitch.toFixed(2);
    accYaw = 0; accPitch = 0;
    if (!y && !p) return;
    if (exec("town turn " + y + " " + p)) {
      L.yaw = +(((L.yaw + y) % 360)).toFixed(2);
      L.pitch = Math.max(-75, Math.min(75, L.pitch + p));
      L.sent.push([y, p]); if (L.sent.length > 60) L.sent.shift();
    }
  }
  function turn(dyaw, dpitch) {
    if (!dyaw && !dpitch) return;
    accYaw += dyaw; accPitch += dpitch;
    if (!flushTimer) flushTimer = setTimeout(flush, 16);
  }
  L.turn = turn;

  var UI = "button, input, textarea, select, a, label, [contenteditable], .th-bottom, .th-top-btns, .th-btn, .th-chip, .th-tab, .th-tabs, .th-panel, .th-chat-drawer, .th-chat-list, .th-say-row, .th-modal, .th-tv-panel, .th-tv-ctrls, .th-tv-tabs, .th-tabula, .th-shelf-list, .th-shelf-form, .th-build-bar, .th-build-row, .th-min-btn, .th-home, .th-sigil, .th-mem, .th-bubble, .th-nametag, .tm-panel, .tm-menu, #townMenu, [data-town-menu], .ut-title-gate, #cover, #ttcStick, #ttcJump, #ttcSprint, #ttcTilt";
  function isUi(t) { return !!(t && t.closest && t.closest(UI)); }
  function coverUp() { var c = document.getElementById("cover"); if (c && !c.hidden) return true; var g = document.querySelector(".ut-title-gate"); if (g && !g.classList.contains("is-hidden")) return true; var err = document.getElementById("error"); if (err && err.style.display === "block") return true; return false; }

  // ---- Desktop mouse look ----
  var SENS_X = 0.16, SENS_Y = 0.14;
  var drag = null; // { x, y, moved }
  window.addEventListener("mousedown", function (e) {
    if (e.pointerType === "touch") return;
    if (e.button !== 0 && e.button !== 2) return;
    if (window.__townTouchControls && window.__townTouchControls.active) return; // touch-controls already does drag look on touch devices
    if (isUi(e.target) || coverUp()) return;
    if (document.pointerLockElement) return;
    drag = { x: e.clientX, y: e.clientY, moved: false };
  }, true);
  window.addEventListener("mousemove", function (e) {
    if (document.pointerLockElement) {
      // Pointer-lock look: engine mouse look plus our bridge would double up, so only add the
      // vertical axis when the engine reports no pitch change is impossible to know; instead we
      // drive both axes here only if the engine's own mouse look is unavailable (see note below).
      var mx = e.movementX || 0, my = e.movementY || 0;
      if (!L.engineLockLook) {
        if (mx || my) { turn(mx * SENS_X, -my * SENS_Y); L.lockLook++; }
      } else if (my) {
        // Engine keeps locked horizontal look; the bridge adds vertical look so up/down always
        // responds while pointer-locked (engine clamps pitch to -75..+75).
        turn(0, -my * SENS_Y); L.lockLook++;
      }
      return;
    }
    if (!drag) return;
    if (!(e.buttons & 3)) { drag = null; return; }
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 3) return;
    drag.moved = true;
    drag.x = e.clientX; drag.y = e.clientY;
    if (dx || dy) { turn(dx * SENS_X * 1.4, -dy * SENS_Y * 1.4); L.dragLook++; }
  }, true);
  window.addEventListener("mouseup", function () { drag = null; }, true);
  window.addEventListener("blur", function () { drag = null; });
  // Right-drag look should not pop the browser menu.
  window.addEventListener("contextmenu", function (e) { if (drag && drag.moved) e.preventDefault(); });

  // Pointer lock: the engine already turns the camera from locked mouse movement (both axes),
  // so by default we leave locked look to the engine and handle click-drag ourselves.
  // ?jslocklook=1 forces the JS bridge for locked look (used only if engine lock look is off).
  L.engineLockLook = q.get("jslocklook") !== "1";

  // ---- Phone Tilt Look ----
  var tilt = { base: null, fx: 0, fy: 0, lastApply: 0, yawApplied: 0, pitchApplied: 0, raf: null };
  function screenAngle() {
    try { if (screen.orientation && typeof screen.orientation.angle === "number") return screen.orientation.angle; } catch (e) {}
    return typeof window.orientation === "number" ? window.orientation : 0;
  }
  function orientLR(ev) { // left/right tilt of the phone in the current screen orientation
    var b = ev.beta || 0, g = ev.gamma || 0, a = ((screenAngle() % 360) + 360) % 360;
    if (a === 90) return b;
    if (a === 270 || a === -90) return -b;
    if (a === 180) return -g;
    return g;
  }
  function orientFB(ev) { // front/back tilt
    var b = ev.beta || 0, g = ev.gamma || 0, a = ((screenAngle() % 360) + 360) % 360;
    if (a === 90) return -g;
    if (a === 270 || a === -90) return g;
    if (a === 180) return -b;
    return b;
  }
  function onOrient(ev) {
    if (!L.tiltOn) return;
    if (ev.beta == null && ev.gamma == null) return;
    var lr = orientLR(ev), fb = orientFB(ev);
    if (!tilt.base) { tilt.base = { lr: lr, fb: fb }; tilt.fx = 0; tilt.fy = 0; return; }
    // smoothing (low-pass) to avoid jitter
    tilt.fx = tilt.fx * 0.8 + (lr - tilt.base.lr) * 0.2;
    tilt.fy = tilt.fy * 0.8 + (fb - tilt.base.fb) * 0.2;
    L.tiltEvents++;
  }
  function tiltLoop() {
    tilt.raf = null;
    if (!L.tiltOn) return;
    if (tilt.base && document.visibilityState === "visible") {
      var dz = 1.2; // degrees dead zone
      var x = Math.abs(tilt.fx) < dz ? 0 : tilt.fx - Math.sign(tilt.fx) * dz;
      var y = Math.abs(tilt.fy) < dz ? 0 : tilt.fy - Math.sign(tilt.fy) * dz;
      // rate control: tilt angle sets turn speed, so holding a tilt keeps turning smoothly
      var dyaw = Math.max(-3.2, Math.min(3.2, x * 0.11));
      var dpitch = Math.max(-2.4, Math.min(2.4, -y * 0.09));
      if (Math.abs(dyaw) > 0.02 || Math.abs(dpitch) > 0.02) turn(dyaw, dpitch);
    }
    tilt.raf = requestAnimationFrame(tiltLoop);
  }
  function setTilt(on) {
    L.tiltOn = !!on;
    tilt.base = null; tilt.fx = 0; tilt.fy = 0; // recenter
    if (L.tiltOn) {
      window.addEventListener("deviceorientation", onOrient, true);
      if (!tilt.raf) tilt.raf = requestAnimationFrame(tiltLoop);
    } else {
      window.removeEventListener("deviceorientation", onOrient, true);
    }
    if (btn) { btn.classList.toggle("is-on", L.tiltOn); btn.textContent = L.tiltOn ? "Tilt Look: On" : "Tilt Look"; btn.setAttribute("aria-pressed", L.tiltOn ? "true" : "false"); }
  }
  L.setTilt = setTilt;
  L.recenter = function () { tilt.base = null; };

  var btn = null;
  function makeButton() {
    if (btn || !window.DeviceOrientationEvent) return;
    var css = "#ttcTilt{position:fixed;right:calc(16px + env(safe-area-inset-right,0px));bottom:calc(172px + env(safe-area-inset-bottom,0px));min-width:66px;height:36px;padding:0 13px;border-radius:18px;background:rgba(20,27,46,0.78);border:1.5px solid rgba(201,162,74,0.65);box-shadow:inset 0 1px 0 rgba(232,194,104,0.35),0 6px 18px rgba(18,24,42,0.45);color:#F2EDE4;font:600 12px \"Segoe UI\",system-ui,sans-serif;letter-spacing:0.06em;text-transform:uppercase;touch-action:none;z-index:60;cursor:pointer}" +
      "#ttcTilt.is-on{background:rgba(232,99,44,0.34);border-color:#E8632C;color:#FFF5E6;box-shadow:0 0 12px rgba(232,99,44,0.65)}" +
      "@media (pointer:fine){#ttcTilt{bottom:calc(96px + env(safe-area-inset-bottom,0px));right:calc(16px + env(safe-area-inset-right,0px))}}" +
      "@media (max-height:520px){#ttcTilt{height:32px;bottom:calc(138px + env(safe-area-inset-bottom,0px))}}";
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    btn = document.createElement("button"); btn.id = "ttcTilt"; btn.type = "button"; btn.textContent = "Tilt Look"; btn.setAttribute("aria-pressed", "false");
    btn.title = "Tilt your phone to look around";
    document.body.appendChild(btn);
    var lastTap = 0;
    function toggle(e) {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      var now = Date.now(); if (now - lastTap < 400) return; lastTap = now;
      if (L.tiltOn) { setTilt(false); return; }
      var DOE = window.DeviceOrientationEvent;
      if (DOE && typeof DOE.requestPermission === "function") {
        DOE.requestPermission().then(function (res) { if (res === "granted") setTilt(true); else { L.tiltDenied = true; btn.textContent = "Tilt Look"; } }).catch(function () { L.tiltDenied = true; });
      } else {
        setTilt(true);
      }
    }
    btn.addEventListener("click", toggle);
    btn.addEventListener("touchend", toggle, { passive: false });
  }
  if (document.body) makeButton(); else document.addEventListener("DOMContentLoaded", makeButton);
})();
