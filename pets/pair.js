/* Pair (Agent Alpha): Cadu and Nir interact with EACH OTHER on their own, every so often, when both are on screen and free.
   Behaviours: banter (call and response), high five, follow, race to a ledge, tag/chase, one perches and the other remarks,
   one naps and the other pokes it awake, mirror jump. Typed commands run the same set (see talk.js): "high five", "follow",
   "race", "tag", "banter", "poke", "mirror". Cooldown: one interaction every ~20-45 s; typed ones skip the wait.
   Movement: drives a sprite with the walker api (set) while it carries pairHold=true; the walker skips its own physics while
   pairHold is set (one "|| api.pairHold" in walker.js), and platforms.js leaves held sprites alone (one "|| p.pairHold" there).
   Revert: delete this file, the js(...pair.js) call in pets.js, those two flags, and the "pair" hook in talk.js. */
(function () {
  "use strict";
  if (window.top !== window || window.__tpPair) return; window.__tpPair = 1;
  var RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var BAN = /head|butterfl|deeper|harder|\bcame\b|\bfog\b|fire|flame|\bheat\b/i;
  var FALL = {
    cadu: { banter: ["Nir, must every meeting be a parade?", "I heard that. The whole page heard that.", "Volume is not a personality, Nir."],
      five: ["A dignified bump. Well met.", "Well struck, Nir."], follow: ["Lead on, Nir. I shall trail behind.", "After Nir. Steady now."],
      race: ["A race? Steady pace wins.", "First to the ledge. On the mark."], tag: ["Tag. Nir is it.", "Catch me if able. Gently."],
      perch: ["Nice view up there, I suppose.", "Enjoy the perch. I will stay below."], poke: ["Wake up, Nir. The page is lively.", "Rise and shine, hammer."],
      mirror: ["Same hop. Balanced timing.", "Copy that. Gracefully."], prompt: ["Say something. Tap the mic or type."], win: ["Steady pace. First place.", "Composure wins the race."], it: ["Nir is it. Run, Nir.", "Tagged. Nir's turn."] },
    nir: { banter: ["Ha! The helix speaks! Listen well!", "Thunder does not whisper, Cadu!", "Behold the hammer. Then speak!"],
      five: ["High five! Thunder clap!", "Fist bump! Mighty!"], follow: ["Follow the hammer! Stay close!", "Where I go, Cadu goes!"],
      race: ["Race! Hammer takes the lead!", "To the ledge! Last one there polishes the hammer!"], tag: ["Tag! Cadu is it! Ha!", "Can't catch the thunder!"],
      perch: ["Nice perch! Hammer could do better!", "Show off! I can climb too!"], poke: ["Wake up, helix! Thunder calls!", "Nap time is over, Cadu!"],
      mirror: ["Copy that jump! Hammer style!", "Mirror me! Watch this!"], prompt: ["Talk to us! Tap the mic or type!"], win: ["Ha! Hammer wins!", "Thunder first! Obviously!"], it: ["Ha! Gotcha!", "Tagged! Run, helix!"] } };
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function okLine(t) { if (!t || BAN.test(t)) return false; var B = ((window.MW_LINES || {})._banned || []).map(function (w) { return w.toLowerCase(); }), lw = t.toLowerCase();
    return !B.some(function (b) { return b.indexOf(" ") > 0 ? lw.indexOf(b) >= 0 : new RegExp("\\b" + b + "s?\\b").test(lw); }); }
  function line(id, key) { var o = (window.MW_LINES || {})[id] || {}, g = o.pair && o.pair[key]; if (g && g.length) { var t = rnd(g); if (okLine(t)) return t; } return rnd(FALL[id][key]); }
  function pet(id) { return (window.MiniWalkers || {})[id]; }
  function on(p) { return !!(p && p.body && p.body().on); }
  function say(p, t) { if (!on(p) || !t) return; if (p.sayText) p.sayText(t); else p.say("banter"); }
  function both() { var c = pet("cadu"), n = pet("nir"); return on(c) && on(n) ? [c, n] : null; }
  function cx(b) { return b.x + b.sz / 2; } function cy(b) { return b.y + b.sz / 2; }
  function dist(a, b) { var A = a.body(), B = b.body(); return Math.hypot(cx(A) - cx(B), cy(A) - cy(B)); }
  function free(p) { return on(p) && !p.dragging() && !(p.state && (p.state.paused || p.state.mode !== "on")); }
  function platBusy(p) { try { var s = window.TPPlatforms && window.TPPlatforms.state(); return !!(s && s[p.id] && s[p.id] !== "idle"); } catch (_) { return false; } }
  function hold(p) { p.pairHold = true; p.perched = true; }
  function release(p, fling) { if (!p || !p.pairHold) return; p.pairHold = false; p.perched = false; if (fling) p.fling((Math.random() - .5) * 300, -(300 + Math.random() * 200)); }
  function clampX(x, sz) { return Math.max(4, Math.min(innerWidth - sz - 4, x)); }
  function clampY(y, sz) { return Math.max(56, Math.min(innerHeight - sz - 10, y)); }
  /* steer a held sprite toward (tx,ty); returns true when it arrives */
  function steer(p, tx, ty, speed, dt) { var b = p.body(), dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy);
    if (d < 6) { p.set(tx, ty, 0, 0); return true; }
    var step = Math.min(d, speed * dt), nx = b.x + dx / d * step, ny = b.y + dy / d * step; p.set(nx, ny, dx / d * speed, dy / d * speed); return d - step < 6; }
  function fx(x, y) { var f = document.createElement("div"); f.className = "mw-clash tp-pair-fx"; f.style.left = Math.round(x) + "px"; f.style.top = Math.round(y) + "px";
    f.classList.add("drawn"); for (var k = 0; k < 10; k++) { var i = document.createElement("i"); i.style.setProperty("--a", (k * 36) + "deg"); f.appendChild(i); }
    document.body.appendChild(f); setTimeout(function () { f.remove(); }, 750); }
  function quiet(fn, t0) { if (window.TPVoice && window.TPVoice.busy() && Date.now() - t0 < 4500) { S.timers.push(setTimeout(function () { quiet(fn, t0); }, 150)); return; } fn(); }
  function later(ms, fn) { S.timers.push(setTimeout(function () { quiet(fn, Date.now()); }, ms)); } /* waits for the current spoken line to finish, so exchanges never talk over each other */
  /* ---------- state ---------- */
  var S = { act: null, timers: [], next: 0, lastKind: "", busyUntil: 0, log: [], runs: 0, started: 0 };
  function cooldown() { S.next = performance.now() + 8000 + Math.random() * 7000; }
  function note(k) { S.log.push(k); if (S.log.length > 30) S.log.shift(); }
  function end(fling) { var a = S.act; if (!a) return; S.timers.forEach(clearTimeout); S.timers = []; a.held.forEach(function (p) { release(p, fling); });
    if (a.restore) a.restore(); S.act = null; cooldown(); }
  function start(kind, fn, byCmd) { var ps = both(); if (!ps) return false; if (S.act) { if (!byCmd) return false; end(false); }
    if (!free(ps[0]) || !free(ps[1])) return false;
    var a = S.act = { kind: kind, held: [], t0: performance.now(), st: {}, restore: null, step: fn };
    S.runs++; S.lastKind = kind; note(kind + (byCmd ? "(typed)" : ""));
    try { fn(a, ps, "begin"); } catch (e) { end(false); return false; } return true; }
  function holdAll(a, ps) { ps.forEach(function (p) { if (!p.perched || p.pairHold) { hold(p); if (a.held.indexOf(p) < 0) a.held.push(p); } }); }
  function heldOk(a) { return a.held.every(function (p) { return free(p); }) && both(); }
  /* ---------- behaviours. Each is a function (a, ps, phase); phase "begin" once, then "tick" every frame ---------- */
  var BEH = {};
  function meetPoint(ps) { var A = ps[0].body(), B = ps[1].body(), sz = Math.max(A.sz, B.sz), mx = (cx(A) + cx(B)) / 2, my = (cy(A) + cy(B)) / 2;
    mx = Math.max(sz * 1.3 + 4, Math.min(innerWidth - sz * 1.3 - 4, mx)); my = clampY(my - sz / 2, sz) + sz / 2; return { mx: mx, my: my, sz: sz }; }
  function approach(a, ps, dt, gap) { /* returns true once both stand side by side */
    var m = meetPoint(ps), sz = m.sz, A = ps[0].body(), leftIsA = cx(A) <= cx(ps[1].body());
    var t0 = { x: (leftIsA ? m.mx - sz * gap : m.mx) - sz / 2, y: m.my - sz / 2 }, t1 = { x: (leftIsA ? m.mx : m.mx - sz * gap) - sz / 2, y: m.my - sz / 2 };
    t0.x = clampX(t0.x, sz); t1.x = clampX(t1.x, sz);
    var d0 = steer(ps[0], t0.x, t0.y, 230, dt), d1 = steer(ps[1], t1.x, t1.y, 230, dt); return d0 && d1; }
  BEH.banter = function (a, ps, ph) {
    if (ph === "begin") { holdAll(a, ps); return; }
    if (!a.st.met) { if (approach(a, ps, a.dt, .62)) { a.st.met = 1; var first = Math.random() < .5 ? 0 : 1, f = ps[first], s = ps[1 - first];
        say(f, line(f.id, "banter")); later(2300, function () { say(s, line(s.id, "banter")); }); later(4700, function () { if (Math.random() < .6) say(f, line(f.id, "banter")); });
        later(Math.random() < .6 ? 7600 : 5400, function () { end(true); }); } return; } };
  BEH.five = function (a, ps, ph) {
    if (ph === "begin") { holdAll(a, ps); return; }
    if (!a.st.met) { if (approach(a, ps, a.dt, .55)) { a.st.met = 1; a.st.t = performance.now();
        var A = ps[0].body(), B = ps[1].body(); fx((cx(A) + cx(B)) / 2, (cy(A) + cy(B)) / 2 - A.sz * .2);
        ps.forEach(function (p) { p.hit(420); }); say(ps[0], line("cadu", "five")); later(1900, function () { say(ps[1], line("nir", "five")); });
        later(3000, function () { ps.forEach(function (p, i) { release(p, false); var b = p.body(); p.fling((cx(b) < meetPoint(ps).mx ? -1 : 1) * 380, -560); }); a.held = []; end(false); }); } return; } };
  BEH.follow = function (a, ps, ph) {
    if (ph === "begin") { var li = Math.random() < .5 ? 0 : 1; a.st.lead = ps[li]; a.st.fol = ps[1 - li]; a.st.until = performance.now() + 8000 + Math.random() * 3000;
      hold(a.st.fol); a.held.push(a.st.fol); say(a.st.fol, line(a.st.fol.id, "follow")); a.st.hist = []; return; }
    var L = a.st.lead, F = a.st.fol, now = performance.now(); if (!free(L) || !free(F)) { end(false); return; }
    var lb = L.body(), fb = F.body(); a.st.hist.push([lb.x, lb.y, now]); while (a.st.hist.length && now - a.st.hist[0][2] > 700) a.st.hist.shift();
    var h = a.st.hist[0], tx = h[0], ty = h[1];
    if (Math.hypot(tx - fb.x, ty - fb.y) > fb.sz * .5) steer(F, tx, ty, 260, a.dt); else F.set(fb.x, fb.y, 0, 0);
    if (now > a.st.until) { say(L, line(L.id, "follow")); later(1800, function () { end(true); }); a.st.until = Infinity; } };
  function ledgeTarget(sz) { var best = null; try { var els = document.querySelectorAll("h1,h2,h3,.bio-avatar,.bio-card>section,article,figure,.sheet>.card");
      for (var i = 0; i < els.length; i++) { var e = els[i]; if (e.closest(".mw-walker,nav,header,.world-tabs,[hidden]")) continue; var r = e.getBoundingClientRect();
        if (r.width < sz * .8 || r.top < 60 + sz || r.top > innerHeight - 120) continue; if (/^H[1-3]$/.test(e.tagName)) { var g = document.createRange(); g.selectNodeContents(e); var t = g.getBoundingClientRect(); if (t.width > sz * .6) r = t; }
        var d = Math.abs(r.top - innerHeight * .4) + Math.random() * 120; if (!best || d < best.d) best = { x: (r.left + r.right) / 2 - sz / 2, y: r.top - sz + sz * .08, d: d, el: e }; } } catch (_) {}
    if (!best) best = { x: clampX(innerWidth * (.25 + Math.random() * .5), sz), y: 60, d: 0 }; return best; }
  BEH.race = function (a, ps, ph) {
    if (ph === "begin") { holdAll(a, ps); var sz = ps[0].body().sz; a.st.goal = ledgeTarget(sz); a.st.until = performance.now() + 9000;
      say(ps[Math.random() < .5 ? 0 : 1], line(ps[Math.random() < .5 ? 0 : 1].id, "race")); later(1500, function () { a.st.go = 1; }); return; }
    if (!a.st.go || a.st.done) return; var g = a.st.goal, now = performance.now();
    ps.forEach(function (p, i) { if (a.st.done) return; var off = (i ? 1 : -1) * p.body().sz * .45; if (steer(p, clampX(g.x + off, p.body().sz), g.y, i ? 330 : 300, a.dt)) { a.st.done = 1; a.st.winner = p;
        p.hit(400); say(p, line(p.id, "win")); var o = ps[1 - i]; later(1900, function () { say(o, line(o.id, "race")); });
        later(2800, function () { if (g.el && window.TPPlatforms) { release(p, false); a.held = a.held.filter(function (q) { return q !== p; }); try { window.TPPlatforms.perch(p.id); } catch (_) {} } end(true); }); } });
    if (!a.st.done && now > a.st.until) end(true); };
  BEH.tag = function (a, ps, ph) {
    if (ph === "begin") { holdAll(a, ps); var it = Math.random() < .5 ? 0 : 1; a.st.it = ps[it]; a.st.run = ps[1 - it]; a.st.until = performance.now() + 6500; a.st.sw = { x: 0, y: 0 };
      say(a.st.it, line(a.st.it.id, "tag")); return; }
    if (a.st.done) return; var it2 = a.st.it, R = a.st.run, now = performance.now(), ib = it2.body(), rb = R.body(), sz = rb.sz;
    /* runner flees: away from the chaser, bouncing off the screen edges */
    var ax = cx(rb) - cx(ib), ay = cy(rb) - cy(ib), d = Math.hypot(ax, ay) || 1, fx2 = ax / d, fy2 = ay / d;
    if (rb.x < 40) fx2 = Math.abs(fx2); if (rb.x > innerWidth - sz - 40) fx2 = -Math.abs(fx2); if (rb.y < 110) fy2 = Math.abs(fy2); if (rb.y > innerHeight - sz - 60) fy2 = -Math.abs(fy2);
    if (!a.st.jit || now > a.st.jit) { a.st.jit = now + 500; a.st.jx = (Math.random() - .5) * .8; } fy2 += a.st.jx || 0;
    var n2 = Math.hypot(fx2, fy2) || 1; steer(R, clampX(rb.x + fx2 / n2 * 200, sz), clampY(rb.y + fy2 / n2 * 200, sz), 300, a.dt);
    steer(it2, rb.x, rb.y, 345, a.dt);
    if (dist(it2, R) < sz * .95) { a.st.done = 1; fx((cx(ib) + cx(rb)) / 2, (cy(ib) + cy(rb)) / 2); it2.hit(380); R.hit(380); say(it2, line(it2.id, "it"));
      later(2000, function () { say(R, line(R.id, "tag")); }); later(4200, function () { end(true); }); }
    else if (now > a.st.until) { a.st.done = 1; say(R, line(R.id, "tag")); later(2200, function () { end(true); }); } };
  BEH.perch = function (a, ps, ph) {
    if (ph === "begin") { var up = ps.filter(platBusy), cand = up.length ? up[0] : ps[Math.floor(Math.random() * 2)];
      if (!up.length) { var ok = false; try { ok = !!(window.TPPlatforms && window.TPPlatforms.perch(cand.id)); } catch (_) {} if (!ok) { /* no ledge: fall back to banter */ a.st.fallback = 1; holdAll(a, ps); return; } }
      a.st.up = cand; a.st.other = ps[cand === ps[0] ? 1 : 0]; a.st.until = performance.now() + 11000; a.st.said = 0; return; }
    if (a.st.fallback) { if (!a.st.met) { if (approach(a, ps, a.dt, .62)) { a.st.met = 1; say(ps[0], line("cadu", "banter")); later(2300, function () { say(ps[1], line("nir", "banter")); }); later(5200, function () { end(true); }); } } return; }
    var U = a.st.up, O = a.st.other, now = performance.now(); if (!on(U) || !on(O)) { end(false); return; }
    if (!platBusy(U)) { if (a.st.said) { end(false); } else if (now - a.t0 > 3500) { end(false); } return; }
    if (!a.st.said && platBusy(U) && now - a.t0 > 2200) { a.st.said = 1; if (!O.perched && free(O)) { /* other drifts below the perched one and looks up */ }
      say(O, line(O.id, "perch")); }
    if (a.st.said && !a.st.said2 && now - a.t0 > 4800) { a.st.said2 = 1; say(U, line(U.id, "perch")); }
    if (now > a.st.until) end(false); };
  BEH.poke = function (a, ps, ph) {
    if (ph === "begin") { var ni = Math.random() < .5 ? 0 : 1, N = ps[ni], P = ps[1 - ni], m = N.mood; a.st.nap = N; a.st.poker = P;
      a.st.old = m ? m.energy : 60; if (m) m.energy = 5; hold(N); a.held.push(N); hold(P); a.held.push(P); say(N, N.compose ? N.compose("sleep") : "Zzz.");
      a.restore = function () { if (m && m.energy < 30) m.energy = Math.max(a.st.old, 60); }; a.st.until = performance.now() + 14000; return; }
    var N2 = a.st.nap, P2 = a.st.poker, now = performance.now(); if (!a.st.poked) { var nb = N2.body(), pb = P2.body(), side = cx(pb) < cx(nb) ? -1 : 1;
      N2.set(nb.x, nb.y, 0, 0);
      if (steer(P2, clampX(nb.x + side * nb.sz * .8, pb.sz), nb.y, 240, a.dt)) { a.st.poked = 1; P2.hit(420); N2.hit(500); say(P2, line(P2.id, "poke"));
        later(1600, function () { if (N2.mood) N2.mood.energy = Math.max(a.st.old, 60); say(N2, line(N2.id, "poke")); release(N2, false); N2.fling(-side * 200, -600); a.held = a.held.filter(function (q) { return q !== N2; }); });
        later(3800, function () { end(true); }); } }
    if (!a.st.poked && now > a.st.until) end(true); };
  BEH.mirror = function (a, ps, ph) {
    if (ph === "begin") { var li = Math.random() < .5 ? 0 : 1; a.st.lead = ps[li]; a.st.cop = ps[1 - li]; a.st.n = 0; a.st.next = performance.now() + 300; say(a.st.cop, line(a.st.cop.id, "mirror")); return; }
    var now = performance.now(); if (a.st.n < 3 && now > a.st.next) { a.st.n++; a.st.next = now + 1500; var L = a.st.lead, C = a.st.cop;
      if (free(L) && !L.perched) { L.fling((Math.random() - .5) * 260, -(680 + Math.random() * 120)); L.hit(400); }
      later(320, function () { if (free(C) && !C.perched) { C.fling((Math.random() - .5) * 260, -(680 + Math.random() * 120)); C.hit(400); } }); }
    if (a.st.n >= 3 && now > a.st.next + 600) { say(a.st.lead, line(a.st.lead.id, "mirror")); later(2000, function () { end(false); }); a.st.n = 99; } };
  BEH.duet = function (a, ps, ph) { /* a short call-and-response from lines.json "duets"; no movement */
    if (ph !== "begin") return; var D = (window.MW_LINES && window.MW_LINES.duets) || [], ok = D.filter(function (d) { return d && d.a && d.b && okLine(d.a) && okLine(d.b); });
    if (!ok.length) { say(ps[0], line("cadu", "banter")); later(2400, function () { say(ps[1], line("nir", "banter")); }); later(5200, function () { end(false); }); return; }
    var d = rnd(ok), f = pet(d.first), s = pet(d.first === "cadu" ? "nir" : "cadu"); say(f, d.a); later(2500, function () { say(s, d.b); }); later(5600, function () { end(false); }); };
  BEH.ask = function (a, ps, ph) { /* a sprite invites the visitor to talk (mic or typed) */
    if (ph !== "begin") return; lastAsk = Date.now(); var p0 = ps[Math.random() < .5 ? 0 : 1]; say(p0, line(p0.id, "prompt")); later(3600, function () { end(false); }); };
  /* ---------- scheduler ---------- */
  var KINDS = ["banter", "five", "follow", "race", "tag", "perch", "poke", "mirror", "duet", "duet", "ask"], bag = [], lastAsk = 0;
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function nextKind() { if (!bag.length) { bag = shuffle(KINDS.slice()); if (RM) bag = bag.filter(function (k) { return k === "banter" || k === "perch" || k === "duet" || k === "ask"; }); }
    for (var i = 0; i < bag.length; i++) { var k = bag[i]; if (k === S.lastKind) continue; if (k === "ask" && Date.now() - lastAsk < 150000) continue; bag.splice(i, 1); return k; } var k0 = bag.shift(); return k0 === "ask" && Date.now() - lastAsk < 150000 ? "duet" : k0; }
  function frame(now) { requestAnimationFrame(frame); if (document.hidden) return; var dt = Math.min(.05, (now - (frame.last || now)) / 1000); frame.last = now;
    if (!S.next) S.next = now + 6000 + Math.random() * 5000;
    var a = S.act;
    if (a) { a.dt = dt; if (!heldOk(a) && a.kind !== "perch" && a.kind !== "mirror" && a.kind !== "follow") { end(false); return; }
      if (!both()) { end(false); return; } if (now - a.t0 > 22000) { end(true); return; }
      try { a.step(a, [pet("cadu"), pet("nir")], "tick"); } catch (e) { end(false); } return; }
    if (now < S.next) return;
    var ps = both(); if (!ps) { S.next = now + 3000; return; }
    if (!free(ps[0]) || !free(ps[1])) { S.next = now + 2500; return; }
    if (document.querySelector(".mw-say.on") || (window.TPVoice && window.TPVoice.busy())) { S.next = now + 1200; return; } /* one exchange at a time */
    for (var tries = 0; tries < 3; tries++) { var k0 = nextKind(); if (BEH[k0] && start(k0, BEH[k0], false)) return; } S.next = now + 3000; }
  requestAnimationFrame(frame);
  var ALIAS = { highfive: "five", five: "five", fistbump: "five", bump: "five", follow: "follow", race: "race", tag: "tag", chase: "tag", banter: "banter", chat: "banter", perch: "perch", poke: "poke", wake: "poke", mirror: "mirror", copy: "mirror", duet: "duet", ask: "ask" };
  window.TPPair = { play: function (name) { var k = ALIAS[String(name || "").toLowerCase()]; if (!k || !BEH[k]) return false; return start(k, BEH[k], true); },
    stop: function () { end(true); }, state: function () { return { act: S.act ? S.act.kind : null, nextIn: Math.max(0, Math.round((S.next - performance.now()) / 1000)), runs: S.runs, log: S.log.slice() }; }, kinds: KINDS.slice() };
})();
