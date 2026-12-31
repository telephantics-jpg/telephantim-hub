/* Voice (Agent Alpha): the sprites speak out loud (speechSynthesis) and can hear the visitor (mic button, SpeechRecognition).
   VOICE OUT: every sprite bubble line is spoken (walker.js show() calls TPVoice.say). Cadu: deep calm male voice, slower. Nir: male, bolder, a bit faster.
   Voices: on by default, toggle on the Sprites panel (remembered). Silent while Hephaestus's 'ah:mute' says muted. Speech needs one tap first on phones,
   so it unlocks on the first pointer/key/touch (passive). One line at a time, queue of 2; extra lines still show as bubbles.
   VOICE IN: the Mic chip (next to Modes) and the mic button in the panel. OFF by default, never auto-starts; tap to talk, tap again or stop talking to end.
   Needs Chrome / Edge / Safari and https or localhost; audio goes to the browser vendor's speech service (not offline). The final text goes to TPTalk.hear.
   Revert: delete this file, the js(...voice.js) call in pets.js, the TPVoice hooks in walker.js show() and talk.js attach(). */
(function () {
  "use strict";
  if (window.top !== window || window.__tpVoice) return; window.__tpVoice = 1;
  var HOUSE = /^\/agent-house(\/|$)/i.test(location.pathname), KEY = "tp_voices";
  var SS = window.speechSynthesis, UT = window.SpeechSynthesisUtterance, SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var enabled = true; try { enabled = localStorage.getItem(KEY) !== "0"; } catch (_) {}
  var ahMuted = false, unlocked = false, queue = [], speaking = false, micHold = false, voices = [], cache = {}, rate = { cadu: .9, nir: 1.08 }, pitch = { cadu: .8, nir: 1 };
  var FEM = /(zira|hazel|susan|samantha|victoria|karen|moira|tessa|fiona|veena|allison|ava\b|joanna|kendra|kimberly|salli|ivy|emma|amy|serena|female|woman|catherine|linda|heather|natasha|jenny|aria|sara|michelle|libby|sonia|clara|olivia|google us english|monica|paulina|alice|ellen|nicky|kate|zoe|lucy|martha|sandy|shelley|flo\b|grandma|rocko)/i;
  var PREF = {
    cadu: [/Microsoft David/i, /\bDaniel\b/i, /Google UK English Male/i, /\bArthur\b/i, /\bFred\b/i, /\bGordon\b/i, /Microsoft Guy/i, /Microsoft Ryan/i, /\bAlex\b/i, /Microsoft (Mark|Christopher|Eric|Roger|Davis|Tony)/i, /\bAaron\b/i, /\bLee\b/i, /\bRishi\b/i, /\bOliver\b/i, /\bmale\b/i],
    nir: [/Microsoft Guy/i, /Microsoft Mark/i, /Microsoft Christopher/i, /Microsoft Davis/i, /Microsoft Tony/i, /Microsoft Eric/i, /Microsoft Ryan/i, /\bAlex\b/i, /\bAaron\b/i, /\bFred\b/i, /Microsoft David/i, /Google UK English Male/i, /\bDaniel\b/i, /\bmale\b/i] };
  function load() { try { voices = SS ? (SS.getVoices() || []) : []; } catch (_) { voices = []; } cache = {}; }
  if (SS) { load(); try { SS.addEventListener("voiceschanged", load); } catch (_) { SS.onvoiceschanged = load; } }
  function en() { return voices.filter(function (v) { return /^en/i.test(v.lang || ""); }); }
  function pickVoice(id) { if (!voices.length) load(); if (cache[id] !== undefined) return cache[id];
    var E = en(), taken = id === "nir" ? pickVoice("cadu") : null, ok = function (v) { return v && v !== taken && !FEM.test(v.name); }, found = null;
    for (var i = 0; i < PREF[id].length && !found; i++) { for (var j = 0; j < E.length; j++) { if (PREF[id][i].test(E[j].name) && ok(E[j])) { found = E[j]; break; } } }
    if (!found) { var M = E.filter(ok); found = M.length ? M[id === "nir" && M.length > 1 ? 1 : 0] : (E.filter(function (v) { return v !== taken; })[0] || E[0] || null); }
    if (E.length || voices.length) cache[id] = found; return found; }
  function ahOn() { if (ahMuted) return true; try { if (HOUSE && window.TPMute && window.TPMute.on && window.TPMute.on()) return true; } catch (_) {} return false; }
  var VOICE_OUT = false; /* 2026-12-13: Joshua wants Cadu and Nir silent (bubbles only) */
  function live() { return !!(VOICE_OUT && SS && UT && enabled && !ahOn()); }
  function cancel() { queue = []; speaking = false; try { SS && SS.cancel(); } catch (_) {} }
  function pump() { if (speaking || micHold || !queue.length || !live()) return; var it = queue.shift(), u;
    try { u = new UT(it.text); } catch (_) { return; }
    var v = pickVoice(it.id); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "en-US";
    u.rate = rate[it.id] || 1; u.pitch = pitch[it.id] || 1; u.volume = 1; speaking = true; var done = false, wd;
    function fin() { if (done) return; done = true; speaking = false; clearTimeout(wd); setTimeout(pump, 140); }
    u.onend = fin; u.onerror = fin; wd = setTimeout(fin, 2500 + it.text.length * 120);
    try { SS.speak(u); } catch (_) { fin(); } }
  var hushUntil = 0;
  function say(id, text, pri) { if (!pri && Date.now() < hushUntil) return; if (!live() || !unlocked || micHold || !text) return; if (pri) queue = []; else if (queue.length >= 2) return; queue.push({ id: id, text: String(text) }); pump(); }
  function busy() { return speaking || queue.length > 0; }
  function unlock() { if (unlocked) return; unlocked = true; try { if (VOICE_OUT && SS && UT) { var u = new UT(" "); u.volume = 0; SS.speak(u); } } catch (_) {} }
  ["pointerdown", "touchstart", "keydown", "click"].forEach(function (t) { addEventListener(t, unlock, { passive: true, capture: true }); });
  window.addEventListener("ah:mute", function (e) { ahMuted = !!(e && e.detail && e.detail.muted); if (ahMuted) cancel(); });
  addEventListener("pagehide", cancel);
  document.addEventListener("visibilitychange", function () { if (document.hidden) { cancel(); micStop(); } });
  function setEnabled(v) { enabled = !!v; try { localStorage.setItem(KEY, enabled ? "1" : "0"); } catch (_) {} if (!enabled) cancel(); paintAll(); }
  /* ---------- mic (v38: TOGGLE; continuous, auto-restarts; one ah:heard per final phrase; never mutes the game) ---------- */
  var rec = null, listening = false, micOn = false, restartT = 0, fails = 0, lastSpeakT = 0;
  var NOTE = "Mic needs Chrome/Edge on a secure link (https or localhost). Type instead", toastEl = null, toastT = 0;
  function toast(msg, ms) { if (!msg || !document.body) return; if (!toastEl || !toastEl.isConnected) { toastEl = document.createElement("div"); toastEl.id = "tp-mic-toast"; toastEl.setAttribute("role", "status"); toastEl.style.cssText = "position:fixed;z-index:2147483000;max-width:min(320px,80vw);padding:7px 11px;border-radius:9px;background:#1b2a44;color:#f3e2b3;border:1px solid #c9a24a;font:600 13px/1.3 system-ui,sans-serif;box-shadow:0 4px 14px rgba(10,20,40,.5);pointer-events:none;transition:opacity .2s"; document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.style.opacity = "1"; var a = chipEl && chipEl.getBoundingClientRect(); if (a && a.width) { toastEl.style.left = Math.max(6, Math.min(innerWidth - 330, a.left)) + "px"; toastEl.style.top = Math.max(6, a.top - 44) + "px"; toastEl.style.bottom = "auto"; } else { toastEl.style.left = "12px"; toastEl.style.bottom = "70px"; }
    clearTimeout(toastT); if (ms !== 0) toastT = setTimeout(function () { if (toastEl) toastEl.style.opacity = "0"; }, ms || 4000); }
  function heard(t, n) { if (n) toast(n, 4000); try { if (window.TPTalk && window.TPTalk.heard) window.TPTalk.heard(t, n); } catch (_) {} }
  function micOK() { return !!SR && !!window.isSecureContext; }
  /* echo guard: skip what the mic hears while the House women (speechSynthesis) talk, and for 0.5 s after */
  setInterval(function () { try { if (SS && SS.speaking) lastSpeakT = Date.now(); } catch (_) {} }, 100);
  /* 2026-12-13 mic fix: remember what the page actually spoke, so the echo guard only drops the women's own words, not his. */
  var spokenLog = [];
  try { if (SS && SS.speak && !SS.speak.__ahEchoLog) { var _natSpeak = SS.speak; var _logSpeak = function (u) { try { var tx = u && u.text ? String(u.text).trim() : ""; if (tx) { spokenLog.push({ t: tx.toLowerCase(), at: Date.now() }); if (spokenLog.length > 12) spokenLog.shift(); } } catch (_) {} return _natSpeak.apply(this, arguments); }; _logSpeak.__ahEchoLog = 1; SS.speak = _logSpeak; } } catch (_) {}
  function words(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9' ]+/g, " ").split(/\s+/).filter(Boolean); }
  function isEchoOfSpoken(text) { var w = words(text); if (!w.length) return true; var now = Date.now(), said = ""; for (var i = 0; i < spokenLog.length; i++) if (now - spokenLog[i].at < 30000) said += " " + spokenLog[i].t; var sw = words(said); if (!sw.length) return false; var hit = 0; for (var j = 0; j < w.length; j++) if (sw.indexOf(w[j]) >= 0) hit++; return hit / w.length >= 0.6; }
  function echo() { var busy = false; try { if (SS && SS.speaking) { lastSpeakT = Date.now(); busy = true; } } catch (_) {} if (!busy) busy = Date.now() - lastSpeakT < 500; return busy; }
  function send(t) { t = (t || "").trim(); if (!t) return; toast("\u201c" + t + "\u201d", 2500); if (window.TPTalk && window.TPTalk.hear) window.TPTalk.hear(t, { src: "mic" }); else { try { window.dispatchEvent(new CustomEvent("ah:heard", { detail: { text: t, source: "mic" } })); } catch (_) {} } }
  function micOff(note) { micOn = false; clearTimeout(restartT); var r = rec; rec = null; listening = false; try { if (r) r.abort(); } catch (_) {} paintAll(); toast(note || "Mic off", 2000); }
  function startRec() { if (!micOn) return; var r; try { r = new SR(); } catch (_) { micOff(NOTE); return; } rec = r;
    var lg = (navigator.language || "en-US"); r.lang = /^en/i.test(lg) ? lg : "en-US"; r.continuous = true; r.interimResults = false; r.maxAlternatives = 1;
    r.onstart = function () { if (rec !== r) return; listening = true; fails = 0; paintAll(); };
    r.onresult = function (e) { if (rec !== r) return; for (var i = e.resultIndex; i < e.results.length; i++) { var x = e.results[i]; if (!x.isFinal) continue; var saidT = x[0] && x[0].transcript; if (echo() && isEchoOfSpoken(saidT)) continue; send(saidT); } };
    r.onerror = function (e) { if (rec !== r) return; var c = e && e.error;
      if (c === "not-allowed" || c === "service-not-allowed") micOff("Mic is blocked. Allow it in the address bar, or type instead");
      else if (c === "audio-capture") micOff("No microphone found. Type instead");
      else if (c === "network") { fails++; if (fails > 3) micOff("Speech service unreachable (needs internet). Type instead"); } };
    r.onend = function () { if (rec !== r) return; listening = false; paintAll(); if (micOn) { clearTimeout(restartT); restartT = setTimeout(startRec, fails ? 1000 : 250); } };
    try { r.start(); } catch (_) { fails++; if (fails > 3) micOff(NOTE); else { clearTimeout(restartT); restartT = setTimeout(startRec, 800); } } }
  function micStop() { if (micOn) micOff(); }
  function micToggle() { if (micOn) { micOff(); return; } if (!micOK()) { heard("", NOTE); return; } micOn = true; fails = 0; paintAll(); toast("Mic on. Talk any time; tap again to turn off", 3500); startRec(); }
  /* ---------- UI: floating Mic chip + panel buttons ---------- */
  var SVG = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  var chipEl = null;
  function paintAll() { if (chipEl) { chipEl.classList.toggle("on", micOn); chipEl.setAttribute("aria-pressed", micOn ? "true" : "false"); chipEl.querySelector(".tp-mt").textContent = micOn ? "Mic on" : "Mic off"; chipEl.title = micOn ? "Mic is on. Tap to turn it off" : "Tap to turn the mic on (stays on until you tap again)"; chipEl.style.outline = micOn ? "2px solid #c9a24a" : ""; }
    var P = document.getElementById("pets-panel"); if (!P) return;
    var m = P.querySelector(".pp-mic"); if (m) { m.classList.toggle("on", micOn); m.setAttribute("aria-pressed", micOn ? "true" : "false"); }
    var v = P.querySelector('[data-k="voices"]'); if (v) { v.textContent = SS ? (enabled ? "Voices: on" : "Voices: off") : "Voices: n/a"; v.classList.toggle("on", !!SS && enabled); v.disabled = !SS; } }
  function ui(P) { if (!P || P.querySelector(".pp-mic")) return; var row = P.querySelector(".pp-talk"); if (!row) return;
    var m = document.createElement("button"); m.type = "button"; m.className = "pp-mic"; m.dataset.k = "mic"; m.setAttribute("aria-label", "Tap to talk"); m.title = "Tap to talk (mic is off until you tap)"; m.innerHTML = SVG;
    m.addEventListener("click", function (e) { e.stopPropagation(); micToggle(); }); row.insertBefore(m, row.firstChild);
    if (!VOICE_OUT) { paintAll(); return; } var vr = document.createElement("div"); vr.className = "pp-r pp-voices"; vr.innerHTML = '<button type="button" data-k="voices"></button>';
    vr.firstChild.addEventListener("click", function (e) { e.stopPropagation(); setEnabled(!enabled); if (enabled) { unlock(); } });
    row.parentNode.insertBefore(vr, row.nextSibling); paintAll(); }
  function hitsAny(x, y, w, h, skip) { var all = document.querySelectorAll("button,a,[role=button],video[controls],iframe"); for (var i = 0; i < all.length; i++) { var e = all[i]; if (skip.indexOf(e) >= 0) continue; var r = e.getBoundingClientRect(); if (!r.width || !r.height || r.width * r.height > innerWidth * innerHeight * .4) continue; if (x < r.right + 3 && x + w > r.left - 3 && y < r.bottom + 3 && y + h > r.top - 3) return true; } return false; }
  function placeChip() { var btn = document.getElementById("tp-pets-btn"), mode = document.getElementById("tp-pets-mode"); if (!btn || !chipEl) return; var br = btn.getBoundingClientRect(); if (!br.width) return;
    var w = chipEl.offsetWidth || 58, h = chipEl.offsetHeight || 30, mr = mode && mode.offsetWidth ? mode.getBoundingClientRect() : null, W = innerWidth, H = innerHeight, c = [];
    if (mr) { c.push([mr.right + 6, mr.top + (mr.height - h) / 2], [mr.left, mr.top - h - 6], [mr.left, mr.bottom + 6]); }
    c.push([br.left, br.top - h - 6], [br.left, br.bottom + 6], [br.left - w - 6, br.top + (br.height - h) / 2]);
    var skip = [btn, mode, chipEl], pk = null;
    for (var i = 0; i < c.length && !pk; i++) { var q = c[i]; if (q[0] < 6 || q[1] < 6 || q[0] + w > W - 6 || q[1] + h > H - 6) continue; if (hitsAny(q[0], q[1], w, h, skip)) continue; pk = q; }
    if (!pk) pk = c.filter(function (q) { return q[0] >= 6 && q[1] >= 6 && q[0] + w <= W - 6 && q[1] + h <= H - 6; })[0] || c[0];
    chipEl.style.left = Math.round(pk[0]) + "px"; chipEl.style.top = Math.round(pk[1]) + "px"; }
  function ensureChip() { if (chipEl && chipEl.isConnected) { placeChip(); return; } if (!document.getElementById("tp-pets-btn") || !document.body) return;
    chipEl = document.createElement("button"); chipEl.type = "button"; chipEl.id = "tp-pets-mic"; chipEl.className = "btn-chip"; chipEl.innerHTML = SVG + '<span class="tp-mt">Mic off</span>';
    chipEl.addEventListener("click", function (e) { e.stopPropagation(); micToggle(); }); chipEl.style.touchAction = "manipulation"; document.body.appendChild(chipEl); paintAll(); placeChip(); }
  setInterval(ensureChip, 700); addEventListener("resize", function () { setTimeout(placeChip, 50); });
  window.TPVoice = { say: say, hush: function (ms, stop) { hushUntil = Date.now() + (ms || 0); if (stop) cancel(); }, on: function () { return live(); }, enabled: function () { return enabled; }, set: setEnabled, busy: busy, hold: function (b) { micHold = !!b; if (!b) pump(); }, pick: function (id) { var v = pickVoice(id); return v ? v.name : null; },
    ui: ui, mic: micToggle, micOK: micOK, listening: function () { return micOn; }, unlock: unlock, state: function () { return { enabled: enabled, unlocked: unlocked, ahMuted: ahMuted, queue: queue.length, speaking: speaking, supported: !!SS, mic: micOK(), listening: listening, micOn: micOn }; } };
  var pp = document.getElementById("pets-panel"); if (pp && pp.querySelector(".pp-talk")) ui(pp);
})();
