/* Talk (Agent Alpha): type to Cadu and Nir and they answer in their own voice and actually move.
   TYPED TEXT ONLY: no microphone, no speech recognition, no network. Sources: the text box on the Sprites panel,
   plus the site's existing chat form (#chat-form / #chat-in), where they only react when named or given a command.
   Also: Agent House page (/agent-house/) greets the loaded game, and the House tab on the main site gets a nosy remark.
   Uses the walker's public api (body/set/fling/hit/say/sayText/mood), TPPlatforms.perch, MiniWalkerWho/Summon.
   Revert: delete this file, the one js(...talk.js) call in pets.js, and the attach call in panel.js open(). */
(function () {
  "use strict";
  if (window.top !== window || window.__tpTalk) return; window.__tpTalk = 1;
  var HOUSE = /^\/agent-house(\/|$)/i.test(location.pathname);
  var BAN = /head|butterfl|deeper|harder|\bcame\b|\bfog\b|fire|flame|\bheat\b/i, MEAN = /\b(hate|stupid|die|dead|kill|hurt)\b/i;
  var FALL = { cadu: { question: "A good question. Let me think, calmly.", echo: "{w}? Interesting. Say more.", chime: "I agree with Nir. Loudly, if necessary.", rejoin: "As I was saying. Calmly.", jump: "Up we go. Gently.", come: "On my way. Steady.", dance: "Swaying. Balanced rhythm.", sleep: "Zzz. Wake gently.", duel: "En garde. Calmly.", perch: "Up high for the view.", noledge: "No ledge in sight.", hide: "Stepping away.", summon: "Present and balanced.", stop: "Holding still.", hello: "Hello, friend.", thanks: "Kindness noted.", how: "Balanced, mostly.", who: "Cadu. A helix caduceus.", house: "A whole town of minds.", chat: "Noted. The strands are thinking.", alone: "No rival here. Peace wins." },
    nir: { question: "Big question! Hammer thinks... ask the helix!", echo: "{w}! Now we are talking!", chime: "Agreed! With thunder!", rejoin: "And I stand by thunder!", jump: "HA! Up I go!", come: "Charging over!", dance: "Feel the thunder beat!", sleep: "Zzz... thunder... zzz...", duel: "Hammer up! Let us go!", perch: "Up high, where hammers belong!", noledge: "No ledge! Boring!", hide: "Hiding! Strategically!", summon: "Behold! The hammer arrives!", stop: "Frozen! Heroically!", hello: "HELLO! Mighty hammer says hi!", thanks: "Praise accepted! Hammer proud!", how: "Mighty! Thunderous!", who: "I am Nir! Mjolnir! Mighty!", house: "Big town! Hammer fits anywhere!", chat: "Noted! With thunder!", alone: "No rival here! Boring!" } };
  var PTR = { x: 0, y: 0, t: 0 };
  function trk(e) { PTR.x = e.clientX; PTR.y = e.clientY; PTR.t = performance.now(); }
  addEventListener("pointermove", trk, { passive: true }); addEventListener("pointerdown", trk, { passive: true });
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function L() { return window.MW_LINES || {}; }
  function okLine(t) { if (!t || t.length > 90 || t.split(/\s+/).length > 12 || BAN.test(t) || MEAN.test(t)) return false; var B = (L()._banned || []).map(function (w) { return w.toLowerCase(); }), lw = t.toLowerCase();
    return !B.some(function (b) { return b.indexOf(" ") > 0 ? lw.indexOf(b) >= 0 : new RegExp("\\b" + b + "s?\\b").test(lw); }); }
  function all() { var l = window.MiniWalkers || {}; return Object.keys(l).map(function (k) { return l[k]; }).filter(function (p) { return p && p.id && p.body; }); }
  function live() { return all().filter(function (p) { return p.body().on; }); }
  function byId(id) { return (window.MiniWalkers || {})[id]; }
  function pick(id, key) { var o = (L()[id] || {}), g = o.heard && o.heard[key]; if (g && g.length) return rnd(g); return (FALL[id] || FALL.cadu)[key] || (FALL[id] || FALL.cadu).chat; }
  function houseLine(id, key) { var o = (L()[id] || {}), g = o.house && o.house[key]; return g && g.length ? rnd(g) : ""; }
  /* say literal text in the sprite's own bubble (walker.sayText); fall back to writing its bubble element */
  function say(p, t) { if (!p || !t) return; if (p.sayText) { p.sayText(t); return; } var b = document.getElementById(p.id === "cadu" ? "mw-say" : "mw-say-" + p.id); if (!b) return; b.textContent = t; b.classList.add("on"); clearTimeout(b.__tpT); b.__tpT = setTimeout(function () { b.classList.remove("on"); }, 3800); }
  function mind() { var A = window.MiniApp; return !!(A && A.hasMind && A.bubble && A.hasMind()); }
  var PERS = { cadu: "Cadu, a small living helix caduceus: two gold strands around a steel staff. Calm, balanced, gently witty.", nir: "Nir, a small rotating Mjolnir hammer of steel and gold. Loud, proud of the hammer, cheerfully boastful, never cruel." };
  function ask(p, text) { if (!mind()) return Promise.resolve(null);
    var sys = "You are " + (PERS[p.id] || PERS.cadu) + " A visitor typed to you. Reply with one short clean line, first person, 12 words or fewer, in character. No emojis, no quotes, no insults. Never use the words: head, butterfly, deeper, harder, came, fog, fire, flame, heat.";
    return Promise.race([window.MiniApp.bubble(sys, "The visitor said: " + text.slice(0, 120), { max: 40, temp: 1.0 }), new Promise(function (r) { setTimeout(function () { r(null); }, 7000); })])
      .then(function (t) { t = String(t || "").replace(/<[^>]*>/g, "").replace(/[*_#`"]/g, "").split(/\n/)[0].trim(); return okLine(t) ? t : null; }).catch(function () { return null; }); }
  /* ---------- which sprite(s) ---------- */
  function who(t, ps, mic) { var c = /\b(cadu|kadu|cado|cadoo|kado|katu|helix|caduceus)\b/.test(t), n = (mic ? /\b(nir|neer|near|nere|mjolnir|hammer|thor)\b/ : /\b(nir|neer|mjolnir|hammer|thor)\b/).test(t), both = /\b(both|you two|two of you|guys|everyone|everybody|y'all|boys|team)\b/.test(t);
    var cs = byId("cadu"), ns = byId("nir"), named = both || (c && n) ? ["cadu", "nir"] : c ? ["cadu"] : n ? ["nir"] : [];
    if (named.length) return { named: named, list: ps.filter(function (p) { return named.indexOf(p.id) >= 0; }), explicit: true };
    if (!ps.length) return { named: [], list: [], explicit: false };
    if (PTR.t && performance.now() - PTR.t < 30000) { var best = null, bd = 1e9; ps.forEach(function (p) { var b = p.body(), d = Math.hypot(b.x + b.sz / 2 - PTR.x, b.y + b.sz / 2 - PTR.y); if (d < bd) { bd = d; best = p; } }); return { named: [], list: [best], explicit: false }; }
    return { named: [], list: [rnd(ps)], explicit: false }; }
  /* ---------- what was said ---------- */
  var RULES = [
    ["summon", /\b(summon|appear|wake up|show up|show yourself|come back|come out|return|where are)\b/],
    ["hide", /\b(go away|hide|leave|vanish|disappear|shoo|scram|get lost|begone|bye|goodbye)\b/],
    ["stop", /\b(stop|stay|freeze|halt|hold still|calm down|quiet|shh+)\b/],
    ["pair:five", /\b(high[- ]?fives?|fist[- ]?bumps?)\b/],
    ["pair:tag", /\b(tag|chase)\b/],
    ["pair:race", /\b(race|racing)\b/],
    ["pair:poke", /\b(poke|wake (him|nir|cadu|up the other)|nudge)\b/],
    ["pair:mirror", /\b(mirror|copycat|copy me|copy each other)\b/],
    ["pair:banter", /\b(banter|chat with each other|talk to each other)\b/],
    ["come", /\b(come|come here|over here|to me|follow me|get over)\b/],
    ["pair:follow", /\bfollow\b/],
    ["duel", /\b(fight|duel|battle|brawl|clash|spar|smash)\b/],
    ["dance", /\b(dance|boogie|groove|party|twirl)\b/],
    ["jump", /\b(jump|hop|leap|bounce|spring)\b/],
    ["sleep", /\b(sleep|nap|rest|tired|snooze|zzz|bedtime|goodnight|good night)\b/],
    ["perch", /\b(climb|perch|ledge|platform|get up high|sit up)\b/],
    ["thanks", /\b(thanks|thank|good job|well done|great job|awesome|nice work|love it)\b/],
    ["how", /\b(how are|how's|how is|what's up|whats up|how do)\b/],
    ["hello", /\b(hi|hello|hey|yo|sup|howdy|greetings)\b/],
    ["who", /\b(who are|your name|what are)\b/],
    ["house", /\b(house|agent house|the game|town)\b/] ];
  function classify(t) { for (var i = 0; i < RULES.length; i++) if (RULES[i][1].test(t)) return RULES[i][0]; return "chat"; }
  /* ---------- toast: shows what was heard ---------- */
  var toast = null, toastT = 0;
  function showHeard(txt, note) { var P = document.getElementById("pets-panel"), d = P && P.querySelector(".pp-heard"); if (d) d.textContent = note ? note : 'Heard: "' + txt + '"';
    if (!toast) { toast = document.createElement("div"); toast.id = "tp-heard"; toast.setAttribute("aria-live", "polite"); document.body.appendChild(toast); }
    toast.textContent = note ? note : 'Heard: "' + txt + '"'; toast.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(function () { toast.classList.remove("on"); }, 3600); }
  /* ---------- actions ---------- */
  function jump(p) { p.fling((Math.random() - .5) * 320, -(760 + Math.random() * 120)); p.hit(420); }
  function come(p) { var b = p.body(), ok = PTR.t, tx = ok ? PTR.x : innerWidth / 2, ty = ok ? PTR.y : innerHeight / 2, vx = (tx - b.sz / 2 - b.x) * 2.2, vy = (ty - b.sz / 2 - b.y) * 2.2 - 300, m = Math.hypot(vx, vy); if (m > 1500) { vx *= 1500 / m; vy *= 1500 / m; } p.fling(vx, vy); }
  function dance(p) { var d = Math.random() < .5 ? -1 : 1, i = 0; (function step() { if (i++ >= 6 || !p.body().on) return; p.fling(d * (260 + Math.random() * 120), -(560 + Math.random() * 120)); p.hit(380); d = -d; setTimeout(step, 520); })(); }
  function nap(p) { var m = p.mood; if (!m) return; var old = m.energy; m.energy = 6; setTimeout(function () { if (m.energy < 30) m.energy = Math.max(old, 60); }, 14000); }
  function stop(p) { var b = p.body(); p.set(b.x, b.y, 0, 0); p.fling(0, 0); }
  function duel() { var c = byId("cadu"), n = byId("nir"); if (!c || !n || !c.body().on || !n.body().on) return false;
    function aim(k) { var A = c.body(), B = n.body(), dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1; c.fling(dx / d * 1500, dy / d * 1500); n.fling(-dx / d * 1500, -dy / d * 1500); if (k < 3) setTimeout(function () { aim(k + 1); }, 300); } aim(0); return true; }
  function ensure(cb) { try { if (window.TPPets && !window.TPPets.on()) window.TPPets.set(true); } catch (_) {} (function w(n) { if (window.MiniWalkerWho || n > 60) { try { cb(); } catch (_) {} } else setTimeout(function () { w(n + 1); }, 100); })(0); }
  function summon(named) { ensure(function () { var on = live().map(function (p) { return p.id; }), want = on.slice(); (named.length ? named : ["cadu", "nir"]).forEach(function (i) { if (want.indexOf(i) < 0) want.push(i); });
      var w = want.length > 1 ? "both" : want[0]; window.MiniWalkerWho(w); setTimeout(function () { if (window.MiniWalkerSummon) window.MiniWalkerSummon(); all().forEach(function (p) { var l = pick(p.id, "summon"); if (named.length === 0 || named.indexOf(p.id) >= 0) setTimeout(function () { say(p, l); }, 500); }); }, 700); }); }
  function stagger(list, fn) { list.forEach(function (p, i) { setTimeout(function () { fn(p); }, i * 1500); }); }
  function both0() { var l = window.MiniWalkers || {}; return !!(l.cadu && l.nir && l.cadu.body && l.nir.body && l.cadu.body().on && l.nir.body().on); }
  /* ---------- main entry: typed text ---------- */
  function hear(text, opt) { opt = opt || {}; text = String(text || "").replace(/\s+/g, " ").trim().slice(0, 120); if (!text) return false;
    if (!opt.soft) { try { window.dispatchEvent(new CustomEvent("ah:heard", { detail: { text: text, source: opt.src === "mic" ? "mic" : "typed" } })); } catch (_) {} } /* lets the House characters hear it too */
    var t = text.toLowerCase(), intent = classify(t), ps = live(), w = who(t, ps, opt.src === "mic"), mentioned = w.explicit || /\b(both|you two|guys|everyone)\b/.test(t);
    if (opt.soft && !mentioned && intent === "chat") return false; /* existing chat box: only react when addressed or given a command */
    showHeard(text);
    if (intent === "summon") { summon(w.named); return true; }
    if (!ps.length) { showHeard(text, "Cadu and Nir are away. Type: summon"); return true; }
    var list = w.list.length ? w.list : (w.explicit ? [] : ps);
    if (w.explicit && !list.length) { var nm = w.named[0] === "nir" ? "Nir" : "Cadu"; showHeard(text, nm + " is away. Type: summon " + nm.toLowerCase()); return true; }
    var model = { chat: 1, hello: 1, how: 1, who: 1, house: 1, thanks: 1 }[intent];
    if (model) { converse(ps, w, list, text, intent, opt); return true; }
    if (intent.indexOf("pair:") === 0) { var pk = intent.slice(5); if (window.TPPair && both0()) { window.TPPair.play(pk); } else showHeard(text, "That one needs both Cadu and Nir. Type: summon both"); return true; }
    if (intent === "duel") { if (!duel()) { stagger(list, function (p) { say(p, pick(p.id, "alone")); }); } else { var a = byId("cadu"), b = byId("nir"); setTimeout(function () { say(a, pick("cadu", "duel")); say(b, pick("nir", "duel")); }, 400); } return true; }
    if (intent === "hide") { var gone = list.map(function (p) { return p.id; }); stagger(list, function (p) { say(p, pick(p.id, "hide")); });
      setTimeout(function () { var rest = live().map(function (p) { return p.id; }).filter(function (i) { return gone.indexOf(i) < 0; }); if (window.MiniWalkerWho) window.MiniWalkerWho(rest.length > 1 ? "both" : rest.length ? rest[0] : "off"); }, 1500 * list.length + 900); return true; }
    stagger(list, function (p) {
      if (intent === "jump") jump(p); else if (intent === "come") come(p); else if (intent === "dance") dance(p); else if (intent === "sleep") nap(p); else if (intent === "stop") stop(p);
      var line = pick(p.id, intent === "perch" ? "perch" : intent);
      if (intent === "perch") { if (window.TPPlatforms && window.TPPlatforms.perch(p.id)) say(p, line); else say(p, pick(p.id, "noledge")); return; }
      if (model && !opt.noModel) { ask(p, text).then(function (r) { say(p, r || line); }); } else say(p, line); });
    return true; }
  /* ---------- group chat: the visitor plus Cadu and Nir ---------- */
  var STOP = /^(this|that|what|with|have|just|like|about|there|they|them|then|than|when|where|which|would|could|should|really|very|much|some|more|also|from|into|been|were|will|does|doing|going|think|know|want|tell|please|hello|thanks|thank|cadu|nir|both|here|okay|yeah|your|yours|mine|dont|cant|isnt|thing|things|something)$/;
  var RUDE = /fuck|shit|bitch|cunt|dick|cock|pussy|slut|whore|nigg|fag|rape|nazi|piss|\bdamn|\bhell\b|\bass/i;
  function echoWord(text) { var ws = (text.toLowerCase().match(/[a-z]{4,12}/g) || []).filter(function (w) { return !STOP.test(w) && !RUDE.test(w); }); return ws.length ? ws.sort(function (a, b) { return b.length - a.length; })[0] : ""; }
  var TOP = [["music", /\b(music|song|songs|beat|bass|sing|guitar|drum|drums|radio|tune|album)\b/], ["game", /\b(game|games|play|playing|level|boss|warframe|dota|unreal|unity)\b/], ["build", /\b(build|building|code|coding|site|website|work|working|project)\b/],
    ["sad", /\b(sad|tired|exhausted|lonely|stress|stressed|bad day|rough|upset)\b/], ["happy", /\b(happy|great|awesome|good day|won|win|excited|amazing)\b/], ["thunder", /\b(thunder|storm|lightning|hammer|thor|mjolnir|strong|strength)\b/], ["balance", /\b(balance|calm|peace|breathe|heal|healing|snake|wisdom)\b/]];
  function topicOf(t) { for (var i = 0; i < TOP.length; i++) if (TOP[i][1].test(t)) return TOP[i][0]; return ""; }
  function localReply(p, text, intent) { var t = text.toLowerCase(); if (intent !== "chat") return pick(p.id, intent);
    var tp = topicOf(t); if (tp) { var g = ((L()[p.id] || {}).heard || {})["t_" + tp]; if (g && g.length) return rnd(g); }
    if (/\?\s*$/.test(text) || /^(why|what|how|when|where|who|can|could|do|does|is|are|will|should)\b/.test(t)) return pick(p.id, "question");
    var w = echoWord(text); if (w && Math.random() < .55) { var ln = pick(p.id, "echo").replace("{w}", w); if (okLine(ln)) return ln; }
    return pick(p.id, "chat"); }
  function cleanModel(t) { t = String(t || "").replace(/<[^>]*>/g, "").replace(/[*_#`"]/g, "").split(/\n/)[0].trim(); return okLine(t) ? t : null; }
  function askRaw(p, usr) { if (!mind()) return Promise.resolve(null); var other = p.id === "cadu" ? "Nir" : "Cadu";
    var sys = "You are " + (PERS[p.id] || PERS.cadu) + " You are in a friendly group chat with the visitor and " + other + ". Reply with one short clean line, first person, 12 words or fewer, in character. No emojis, no quotes, no insults. Never use the words: head, butterfly, deeper, harder, came, fog, fire, flame, heat.";
    return Promise.race([window.MiniApp.bubble(sys, usr.slice(0, 300), { max: 40, temp: 1.0 }), new Promise(function (r) { setTimeout(function () { r(null); }, 7000); })]).then(cleanModel).catch(function () { return null; }); }
  function replyFor(p, text, intent) { return ask(p, text).then(function (r) { return r || localReply(p, text, intent); }); }
  function afterQuiet(min, fn) { setTimeout(function () { var t0 = Date.now(); (function w() { if (window.TPVoice && window.TPVoice.busy() && Date.now() - t0 < 5000) setTimeout(w, 150); else fn(); })(); }, min); }
  function converse(ps, w, list, text, intent, opt) { var first = list[0]; if (!first) return;
    var others = ps.filter(function (q) { return q !== first && list.indexOf(q) < 0; }), explicit = list.length > 1;
    var second = explicit ? list[1] : (others.length && !opt.soft && Math.random() < .6 ? others[0] : null);
    replyFor(first, text, intent).then(function (r1) { say(first, r1); if (!second) return;
      afterQuiet(1500, function () {
        var nm = first.id === "cadu" ? "Cadu" : "Nir", p2 = explicit ? replyFor(second, text, intent) : askRaw(second, 'The visitor said: "' + text + '". ' + nm + ' replied: "' + r1 + '". React to ' + nm + " in one short line.").then(function (r) { return r || pick(second.id, "chime"); });
        p2.then(function (r2) { say(second, r2); if (Math.random() < .25) afterQuiet(1500, function () { askRaw(first, 'The visitor said: "' + text + '". You said: "' + r1 + '". Then the other sprite said: "' + r2 + '". Add one last short remark.').then(function (r3) { say(first, r3 || pick(first.id, "rejoin")); }); }); }); }); }); }
  /* ---------- panel text box ---------- */
  function attach(P) { if (!P || P.querySelector(".pp-talk")) return; var w = document.createElement("div");
    w.innerHTML = '<div class="pp-l">Talk (type to them)</div><div class="pp-r pp-talk"><input type="text" maxlength="120" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Nir, jump" aria-label="Type something to Cadu and Nir"><button type="button" data-k="say">Say</button></div><div class="pp-d pp-heard" aria-live="polite">Try: Nir, jump. Cadu, dance. Duel! High five. Or just chat with both.</div>';
    while (w.firstChild) P.appendChild(w.firstChild);
    var inp = P.querySelector(".pp-talk input"), btn = P.querySelector('.pp-talk button');
    function go() { if (hear(inp.value)) inp.value = ""; try { inp.focus({ preventScroll: true }); } catch (_) {} }
    ["keydown", "keyup", "keypress"].forEach(function (ev) { inp.addEventListener(ev, function (e) { if (e.key !== "Escape") e.stopPropagation(); if (ev === "keydown" && e.key === "Enter") { e.preventDefault(); go(); } }); }); /* keep typing away from the page / game hotkeys */
    btn.addEventListener("click", function (e) { e.stopPropagation(); go(); }); if (window.TPVoice && window.TPVoice.ui) window.TPVoice.ui(P); }
  /* ---------- existing chat form (Mini Alpha and friends): react only when addressed ---------- */
  document.addEventListener("submit", function (e) { var f = e.target; if (!f || f.id !== "chat-form") return; var i = document.getElementById("chat-in"), v = i && i.value; if (v) setTimeout(function () { hear(v, { soft: true, noModel: true }); }, 400); }, true);
  /* ---------- Agent House page + House tab ---------- */
  function houseSay(key, hop) { var ps = live(); if (!ps.length) return; var p = rnd(ps), l = houseLine(p.id, key); if (l) say(p, l); if (hop) ps.forEach(function (q, i) { setTimeout(function () { jump(q); }, 200 + i * 250); }); }
  var tabAt = 0;
  document.addEventListener("pointerover", function (e) { if (HOUSE) return; var a = e.target && e.target.closest && e.target.closest('a.world-tab[href^="/agent-house"]'); if (!a) return; var n = Date.now(); if (n - tabAt < 30000) return; tabAt = n; houseSay("tab"); });
  if (HOUSE) { document.documentElement.classList.add("tp-house"); var said = 0, failed = 0;
    var chk = function () { var h = document.getElementById("home"), f = document.getElementById("fail");
      if (!said && h && h.classList.contains("in-game")) { said = 1; if (0) setTimeout(function () { houseSay("loaded", true); }, 1800); }
      if (!failed && f && f.classList.contains("on")) { failed = 1; setTimeout(function () { houseSay("fail"); }, 600); } };
    try { new MutationObserver(chk).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ["class"] }); } catch (_) {} chk(); }
  window.TPTalk = { heard: showHeard, hear: hear, attach: attach, classify: classify, say: function (id, t) { say(byId(id), t); } };
  var pp = document.getElementById("pets-panel"); if (pp) attach(pp);
})();
