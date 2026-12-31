/* House (Agent Alpha): on the Agent House page only, Cadu and Nir react to the House world. Page-side only, no Unity changes.
   Listening is passive: window CustomEvents from the page (Hephaestus): 'ah:interact' (E / double tap), 'ah:mute' {muted},
   'ah:recenter', 'ah:loaded', 'ah:idle'. Fallbacks (passive DOM listeners, used ONLY while no ah:* event has arrived yet, so
   nothing reacts twice): window keydown e / Home / Space, dblclick on the game canvas, taps on the E and center buttons,
   the Return link getting "in-game". Also: a remark when a top-menu tab (Bio/2D/3D/4D/...) is clicked, and idle comments.
   Never calls preventDefault or stopPropagation. Remarks are rate limited (min ~6 s apart). Perching on the top menu bar and
   the mute chip comes from platforms.js ledges. Revert: delete this file and the one js(...house.js) call in pets.js. */
(function () {
  "use strict";
  if (window.top !== window || window.__tpHouse) return; window.__tpHouse = 1;
  if (!/^\/agent-house(\/|$)/i.test(location.pathname)) return;
  var GAP = 6000, last = 0, ahSeen = false, log = [];
  var BAN = /head|butterfl|deeper|harder|\bcame\b|\bfog\b|fire|flame|\bheat\b/i;
  var FALL = {
    cadu: { interact: ["Someone pressed E. Curious.", "An interaction. Let us see.", "E it is. Noted, calmly."],
      mute: ["Quiet now. I shall cover my ears anyway.", "Sound off. Peaceful, actually."], unmute: ["Sound returns. Lovely.", "Audio restored. Balanced again."],
      recenter: ["Centered again. Sensible.", "Recentering. A tidy habit."], loaded: ["The House is open. Gently, now.", "Loaded. Everyone inside is awake."],
      idle: ["All quiet. Shall we look around?", "Nobody moving. I shall keep watch."],
      tab: ["Off to another world, then.", "A different view awaits."], comment: ["Busy town today.", "The House hums along nicely.", "Plenty going on inside."] },
    nir: { interact: ["E! Action! Hammer approves!", "Something happened! Did I miss it?", "Interact! Thunder style!"],
      mute: ["Muted?! Where is the thunder?!", "No sound?! Unfair!"], unmute: ["Sound returns! Thunder again!", "Ha! I can hear again!"],
      recenter: ["Centered again! Hammer stays put!", "Recentered! Dramatic!"], loaded: ["It loaded! Thunder cheers!", "House is up! Let us go in!"],
      idle: ["Hello? Anyone? Hammer is bored!", "Quiet in there! Wake it up!"],
      tab: ["Leaving? Visit again soon!", "Another world! Brave!"], comment: ["Big town! Hammer fits anywhere!", "Look at them go!", "The House is lively!"] } };
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function okLine(t) { if (!t || BAN.test(t)) return false; var B = ((window.MW_LINES || {})._banned || []).map(function (w) { return w.toLowerCase(); }), lw = t.toLowerCase();
    return !B.some(function (b) { return b.indexOf(" ") > 0 ? lw.indexOf(b) >= 0 : new RegExp("\\b" + b + "s?\\b").test(lw); }); }
  function line(id, key) { var o = (window.MW_LINES || {})[id] || {}, g = o.house && o.house[key]; if (g && g.length) { var t = rnd(g); if (okLine(t)) return t; } return rnd(FALL[id][key] || FALL[id].comment); }
  function live() { var L = window.MiniWalkers || {}; return Object.keys(L).map(function (k) { return L[k]; }).filter(function (p) { return p && p.id && p.body && p.body().on; }); }
  function say(p, t) { if (!p || !t) return; if (p.sayText) p.sayText(t); }
  function jump(p) { try { if (!p.perched) { p.fling((Math.random() - .5) * 300, -(620 + Math.random() * 120)); p.hit(400); } } catch (_) {} }
  /* react(kind, opts): one sprite speaks; opts.other lets the second add a line; opts.hop makes them hop */
  function react(kind, opts) { opts = opts || {}; var now = Date.now(); if (now - last < GAP && !opts.force) return false; var ps = live(); if (!ps.length) return false;
    last = now; log.push(kind); if (log.length > 30) log.shift();
    var p = opts.who ? (ps.filter(function (q) { return q.id === opts.who; })[0] || rnd(ps)) : rnd(ps); say(p, line(p.id, kind));
    if (opts.hop) ps.forEach(function (q, i) { setTimeout(function () { jump(q); }, 150 + i * 220); });
    if (opts.both && ps.length > 1) { var o = ps.filter(function (q) { return q !== p; })[0]; setTimeout(function () { say(o, line(o.id, kind)); }, 2100); }
    return true; }
  function inGame() { var h = document.getElementById("home"); return !!(h && h.classList.contains("in-game")); }
  /* ---------- page events from Hephaestus ---------- */
  function ah(kind, fn) { window.addEventListener(kind, function (e) { ahSeen = true; try { fn(e); } catch (_) {} }); }
  ah("ah:interact", function () { react("interact", { hop: Math.random() < .5 }); });
  ah("ah:mute", function (e) { var m = !(e && e.detail && e.detail.muted === false); react(m ? "mute" : "unmute"); });
  ah("ah:recenter", function () { react("recenter"); });
  ah("ah:loaded", function () { setTimeout(function () { react("loaded", { hop: true, force: true, both: true }); }, 1500); });
  ah("ah:idle", function () { react("idle"); });
  /* ---------- fallbacks, only until the first ah:* event ---------- */
  function editable(t) { try { return t && t !== document.body && t.id !== "unity-canvas" && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable); } catch (_) { return false; } }
  window.addEventListener("keydown", function (e) { if (ahSeen || e.repeat || editable(e.target) || !inGame()) return; var k = e.key;
    if (k === "e" || k === "E") react("interact"); else if (k === "Home" || k === " " || k === "Spacebar") react("recenter"); }, { passive: true });
  var canvas = function () { return document.getElementById("unity-canvas"); };
  document.addEventListener("dblclick", function (e) { if (ahSeen || !inGame()) return; var c = canvas(); if (c && (e.target === c || c.contains(e.target))) react("interact"); }, { passive: true });
  /* taps on the on-screen E and center buttons (touch devices); passive */
  var lt = 0;
  function btnTap(e) { if (ahSeen || !e.target || !e.target.closest) return; var n = Date.now(); if (n - lt < 400) return;
    if (e.target.closest("#ah-e-btn")) { lt = n; react("interact"); } else if (e.target.closest("#ah-c-btn")) { lt = n; react("recenter"); } }
  document.addEventListener("pointerdown", btnTap, { passive: true }); document.addEventListener("touchstart", btnTap, { passive: true });
  /* loaded fallback: the Return link gets "in-game" when the game is ready (talk.js used to do this; it now leaves it to us) */
  var loadedSaid = 0, wasIn = false;
  setInterval(function () { var ing = inGame(); if (ing && !wasIn && !loadedSaid && !ahSeen) { loadedSaid = 1; setTimeout(function () { if (!ahSeen) react("loaded", { hop: true, force: true, both: true }); }, 1800); } wasIn = ing; }, 500);
  /* ---------- top menu tabs: remark when one is clicked (the page then navigates away) ---------- */
  document.addEventListener("click", function (e) { var a = e.target && e.target.closest && e.target.closest("#ah-world-nav a.world-tab, nav.world-switch a"); if (!a || a.classList.contains("active")) return; react("tab", { force: true }); }, { passive: true });
  /* ---------- occasional idle comments about the game ---------- */
  var nextIdle = Date.now() + 20000 + Math.random() * 15000;
  setInterval(function () { if (document.hidden || !inGame() || Date.now() < nextIdle) return; nextIdle = Date.now() + 25000 + Math.random() * 20000; if (Math.random() < .85) react("comment"); }, 5000);
  window.TPHouse = { react: react, state: function () { return { ahSeen: ahSeen, log: log.slice(), sinceLast: Date.now() - last }; } };
})();
