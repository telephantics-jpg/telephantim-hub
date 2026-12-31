/* Platforms (Agent Alpha): Cadu and Nir sometimes hop up onto the top edge of a heading, card, avatar or button,
   stroll along it, say a short line, then hop off. Pure add-on: loaded from pets.js, uses the walker's public api
   (body/set/fling/hit/say/dragging) plus one flag, api.perched, that makes the walker skip its own physics while perched.
   Revert: delete this file, remove the one js(...platforms.js) call in pets.js and the "|| api.perched" in walker.js. */
(function () {
  "use strict";
  if (window.top !== window || window.__tpPlat) return; window.__tpPlat = 1;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var FEET = .08;            /* sprite box sinks 8% into the ledge so the art sits on it (walker only nudges at >15%) */
  var PICK = "h1,h2,h3,.bio-avatar,.bio-game,.bio-latest,.bio-card>section,.bio-card>div,.nv-jump,.xp-btn,.sheet-handle,article,figure,.sheet>.card,#ah-world-nav,#tp-mute-btn";
  var SKIP = ".mw-walker,.mw-say,.mw-menu,nav,header,.world-tabs,.world-tab,video,iframe,#tp-pets-btn,#tp-pets-mode,#tp-pets-press,#btn-music,.music-player,[id*=download],a[download],[hidden],[aria-hidden=true]";
  var S = {}, dbg = { perches: 0, hops: 0, ledges: 0, aborts: 0 };
  function pets() { var L = window.MiniWalkers || {}; return Object.keys(L).map(function (k) { return L[k]; }).filter(function (p) { return p && p.id && p.body; }); }
  /* live rectangle of a ledge: headings use their text width, everything else the element box */
  var szG = 64; try { var q0 = pets()[0]; if (q0) szG = q0.body().sz; } catch (_) {}
  function rectOf(el) { try { if (!el.isConnected) return null; var r = el.getBoundingClientRect(), L = r.left, R = r.right;
      if (/^H[1-3]$/.test(el.tagName)) { var g = document.createRange(); g.selectNodeContents(el); var t = g.getBoundingClientRect(); if (t.width > 0) { L = Math.max(L, t.left); R = Math.min(R, t.right); } }
      L = Math.max(L, 4); R = Math.min(R, innerWidth - 4); var tp = r.top; if (el.id === "ah-world-nav" || el.id === "tp-mute-btn") tp = r.bottom + szG * (1 - FEET); /* top strip: sit just under it */ return { l: L, r: R, top: tp, w: R - L, h: r.height }; } catch (_) { return null; } }
  function usable(el, r, sz) { if (!r || r.w < sz * (el.id === "tp-mute-btn" ? .3 : .6) || r.h < 10) return false; var strip = el.id === "ah-world-nav" || el.id === "tp-mute-btn"; if (!strip && r.top < 56 + sz * .95 || r.top > innerHeight - 110) return false;
    var cx = Math.max(r.l + 2, Math.min(r.r - 2, (r.l + r.r) / 2)), st = document.elementsFromPoint(cx, Math.min(innerHeight - 1, (strip ? el.getBoundingClientRect().top : r.top) + 3)), top = null;
    for (var i = 0; i < st.length; i++) if (!st[i].closest(".mw-walker,.mw-say")) { top = st[i]; break; } /* sprites sit above everything: look through them */
    return !!top && (el === top || el.contains(top) || top.contains(el)); }
  function ledges(sz) { var out = [], els = document.querySelectorAll(PICK);
    for (var i = 0; i < els.length && out.length < 40; i++) { var e = els[i]; if (e.id !== "ah-world-nav" && e.closest(SKIP)) continue; var r = rectOf(e); if (usable(e, r, sz)) out.push({ el: e, r: r }); } return out; }
  function begin(p, now, force) { var b = p.body(), sz = b.sz, cx = b.x + sz / 2, cy = b.y + sz / 2, taken = [];
    pets().forEach(function (o) { var s = S[o.id]; if (o !== p && s && s.mode !== "idle" && s.plat) taken.push(s.plat.el); });
    var L = ledges(sz).filter(function (c) { return taken.indexOf(c.el) < 0; }); if (!L.length) return false;
    L.forEach(function (c) { c.d = Math.hypot((c.r.l + c.r.r) / 2 - cx, c.r.top - cy) * (.6 + Math.random() * .8); }); L.sort(function (a, b2) { return a.d - b2.d; });
    var c = L[Math.floor(Math.random() * Math.min(3, L.length))], s = S[p.id];
    var lo = c.r.l - sz * .1, hi = c.r.r - sz * .9; if (hi < lo) lo = hi = (c.r.l + c.r.r) / 2 - sz / 2; var tx = lo + Math.random() * Math.max(0, hi - lo);
    s.mode = "hop"; s.plat = { el: c.el }; s.t0 = now; s.fx = b.x; s.fy = b.y; s.tx = tx; s.dir = Math.random() < .5 ? -1 : 1; s.said = s.ledgeSaid = false; s.dur = Math.max(750, Math.min(1500, 600 + Math.hypot(tx - b.x, c.r.top - b.y) * .7));
    s.stand = (force ? 9000 : 7000 + Math.random() * 7000); s.pause = 0; p.perched = true; dbg.perches++; return true; }
  function leave(p, s, now, abort) { p.perched = false; var b = p.body(); if (abort) dbg.aborts++; else { p.fling(s.dir * (240 + Math.random() * 120), -(380 + Math.random() * 120)); dbg.hops++; }
    s.mode = "idle"; s.plat = null; s.next = now + 16000 + Math.random() * 20000; }
  function frame(now) { requestAnimationFrame(frame); if (document.hidden) return; var dt = Math.min(.05, (now - (frame.last || now)) / 1000); frame.last = now;
    pets().forEach(function (p) { var s = S[p.id] || (S[p.id] = { mode: "idle", next: now + 9000 + Math.random() * 9000 }), b = p.body();
      if (s.mode === "idle") { if (p.pairHold) return; if (now > s.next && b.on && !p.dragging() && Math.random() < .5) { if (!begin(p, now)) s.next = now + 8000; else return; } else if (now > s.next) s.next = now + 6000; return; }
      if (!b.on && !p.perched) { s.mode = "idle"; return; }
      if (p.pairHold || p.dragging() || (p.state && p.state.mode !== "on") || (p.state && p.state.paused)) { leave(p, s, now, true); return; }
      var r = rectOf(s.plat.el), sz = b.sz; if (!usable(s.plat.el, r, sz)) { leave(p, s, now, false); return; }
      var gy = r.top - sz + sz * FEET, lo = r.l - sz * .1, hi = r.r - sz * .9; if (hi < lo) lo = hi = (r.l + r.r) / 2 - sz / 2;
      if (s.mode === "hop") { var k = Math.min(1, (now - s.t0) / s.dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, tx = Math.max(lo, Math.min(hi, s.tx)),
          nx = s.fx + (tx - s.fx) * e, ny = s.fy + (gy - s.fy) * e - Math.sin(Math.PI * k) * Math.max(50, sz * .8), vx = (nx - (b.x)) / Math.max(dt, .008), vy = (ny - b.y) / Math.max(dt, .008);
        p.set(nx, ny, vx, vy); if (k >= 1) { s.mode = "stand"; s.t1 = now; s.x = tx; p.hit(240); } return; }
      if (s.mode === "stand") { var el = now - s.t1, sp = 34 * sz / 112; s.x = Math.max(lo, Math.min(hi, s.x));
        if (s.pause > now) { p.set(s.x, gy, 0, 0); }
        else if (hi - lo < 8) { s.x = lo; p.set(s.x, gy, 0, 0); } /* ledge too narrow to stroll: just stand */
        else { s.x += s.dir * sp * dt; var vx2 = s.dir * sp;
          if (s.x <= lo || s.x >= hi) { s.x = s.x <= lo ? lo : hi; s.dir = -s.dir; s.pause = now + 700; dbg.ledges++; p.hit(300); if (!s.ledgeSaid && Math.random() < .5) { s.ledgeSaid = true; p.say("ledge"); } vx2 = 0; }
          else if (Math.random() < .004) { s.pause = now + 800 + Math.random() * 1400; vx2 = 0; }
          p.set(s.x, gy, vx2, 0); }
        if (!s.said && el > 1200) { s.said = true; if (Math.random() < .65) p.say("perch"); }
        if (el > s.stand) leave(p, s, now, false); } }); }
  requestAnimationFrame(frame);
  /* testing / tuning handle: TPPlatforms.perch("cadu"), .state(), .ledges() */
  window.TPPlatforms = { perch: function (id) { var p = (window.MiniWalkers || {})[id], now = performance.now(); if (!p) return false; var s = S[p.id] || (S[p.id] = { mode: "idle", next: 0 }); if (s.mode !== "idle") return false; return begin(p, now, true); },
    state: function () { var o = { stats: dbg }; Object.keys(S).forEach(function (k) { o[k] = S[k].mode; }); return o; }, ledges: function () { var p = pets()[0]; return p ? ledges(p.body().sz).map(function (c) { return (c.el.tagName + (c.el.id ? "#" + c.el.id : "") + (c.el.className && c.el.className.toString ? "." + c.el.className.toString().split(" ")[0] : "")) + " @" + Math.round(c.r.l) + "," + Math.round(c.r.top) + " w" + Math.round(c.r.w); }) : []; } };
})();
