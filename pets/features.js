/* HEP-55: Sprites app features (v1.4.0 + v1.5.0) on the website, plus the expanded Features panel.
   Loaded by pets.js after the Sprites scripts. Everything is saved only in this browser. No keys, no AI download.
   Location and motion are asked for only after the visitor taps the matching button. */
(function () {
  "use strict";
  if (window.top !== window || window.__tpFeat) return; window.__tpFeat = 1;
  var RM = false; try { RM = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_) {}
  var BAN = /\b(clock|head|purple|gray|grey|hawk|listen|pet|pets)\b/i;
  function ls(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (_) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (_) {} }
  function lsJSON(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v && typeof v === "object" ? v : d; } catch (_) { return d; } }
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function pickDeck(key, arr) { var b = DECKS[key]; if (!b || !b.length) { b = arr.slice(); for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = b[i]; b[i] = b[j]; b[j] = t; } DECKS[key] = b; } return b.pop(); }
  var DECKS = {};

  /* ---------- settings (remembered) ---------- */
  var DEF = { poke: 1, swap: 1, tumble: 1, shake: 0, chats: 1, ignore: 1, moods: 1, weather: 0, levels: 1, evolve: 1, chatty: "normal", bday: "" };
  var S = Object.assign({}, DEF, lsJSON("tp_spriteFeat", {}));
  function saveS() { lsSet("tp_spriteFeat", JSON.stringify(S)); }

  /* ---------- lines (from the app's v1.3.0 / v1.4.0 fallback pools) ---------- */
  var POKE = {
    cadu: ["Hey! Poking a Sprite mid-glide is a bold strategy.", "Boop received. Counterattack scheduled for immediately.", "Was that a poke or a very tiny high-five?", "Careful, I poke back with ember sparkle.", "Rude! Also kind of fun. Do it again?", "Poke logged. Revenge scheduled for later.", "Oi! I was mid-pose, you know.", "You poked the lookout. Bold move.", "That tickled my gold trim.", "Poke again and I might start charging rent.", "I felt that all the way to my boots.", "Surprise poke! I demand a rematch.", "Hands off the merchandise, friend.", "That poke was personal. I respect it.", "Did you just boop a Sprite? Legendary.", "I'm not a button, but I'll allow it once.", "Easy! This Sprite bruises in gold.", "You got me. Now watch the comeback.", "A poke? I expected a duel invitation.", "Fine, you win this round of tag.", "That was a poke with attitude.", "I saw that finger coming. Still got poked.", "Boop detected. Cadu is officially offended.", "Nice aim. Terrible manners.", "Poke received. Ego slightly dented, style intact."],
    nir: ["Poke acknowledged. My patience is thinner than frost.", "Do that again and I'll file a formal complaint.", "A poke. How original. How icy of you.", "I was meditating. Now I'm mildly annoyed.", "Touch the ice-steel Sprite at your own risk.", "That poke lacked commitment.", "Noted, catalogued, and not forgiven yet.", "I don't get poked. I allow brief contact.", "Bold finger. Shame about the timing.", "You poked the calm one. Interesting choice.", "Frost check: still unbothered. Mostly.", "Was that a poke or a nervous tap?", "I'll allow one poke. That was it.", "My composure survived. Barely.", "Poke received with icy indifference.", "Next time, try a wave. Less invasive.", "You rang? I don't have a doorbell.", "That poke will be remembered. Coldly.", "Careful, steel remembers every poke.", "I'm a Sprite, not a doorbell.", "Cute poke. Weak follow-through.", "Consider me poked and unimpressed.", "One poke closer to a frosty rebuttal.", "I felt that. Pretend I didn't.", "Poke logged under minor annoyances.", "Try that on Cadu. He enjoys chaos.", "Fine. You have my attention now."]
  };
  var LAST = {
    cadu: ["Ha! Nir got poked and still acts cool about it.", "Told you, Nir, nobody escapes the poke.", "Nir pretends not to care. Nir totally cares.", "Look at that frosty pout. Priceless.", "Score one for the finger, zero for Nir's composure.", "Relax, Nir, it's a poke, not a duel.", "I'd have poked back twice as hard, just saying.", "Nir's icy glare could freeze a comet right now.", "Don't worry, Nir, I'll avenge your honor. Eventually.", "Even ice-steel Sprites get booped sometimes.", "That poke landed cleaner than your last duel.", "Admit it, Nir, you liked the attention.", "Frosty got booped! Best thing all day.", "Next time duck, Nir. Works for me.", "Poked and unimpressed? Sure, Nir, sure."],
    nir: ["Cadu, you squealed. I heard it from over here.", "A single poke and Cadu forgets how to glide.", "Dramatic as ever, Cadu. It was one tap.", "Cadu calls that revenge? Adorable.", "I'd have kept my cool. Unlike some ember Sprites.", "Cadu, your outrage is louder than your sparks.", "Booped and bothered. Classic Cadu.", "Save the theatrics for the next duel, Cadu.", "One poke and Cadu declares a feud. Noted.", "Cadu, dignity called. It's still waiting.", "If pokes fueled you, you'd be unstoppable.", "Cadu offended? That's just Tuesday.", "Ember Sprite, meet consequence. Consequence, meet Cadu.", "You invited that poke with all that glowing.", "Calm down, Cadu. Or don't. This is entertaining."]
  };
  var LEVEL_L = {
    cadu: ["Level up swagger! Watch this ember strut.", "New level, new tricks. Try to keep up!", "Feeling stronger already. Who wants a rematch?", "Upgraded and unstoppable. Mostly.", "Fresh level shine! Did you see that sparkle?"],
    nir: ["New level. Same cool composure, sharper wit.", "Level gained. I'll pretend not to be impressed.", "Stronger now. Still calm. Still winning.", "Another level, another reason to stay frosty.", "Upgraded. Try poking me now."],
    cadu_last: ["Oh great, Cadu leveled up and now he's unbearable.", "Congrats, Cadu. Don't let it go to your glow.", "Level up? I'll believe it when you win a duel.", "Fine, enjoy your level. I'm still the cool one."],
    nir_last: ["Nir leveled up and somehow got even calmer.", "Nice level, Nir. Still slower than my sparks.", "Congrats, Frosty. Try not to freeze the celebration.", "Level up? Cute. Watch me catch up by dinner."]
  };
  var SWAP = {
    cadu: ["Hey! Who shuffled us around?", "Whoa, I was comfy over there!", "A swap? Warn a Sprite next time!", "Fine, new spot, same ember attitude.", "Nir, you're in my lane now. Again."],
    nir: ["A swap. How disorienting. How typical.", "I had that spot perfectly chilled.", "Next time, ask before rearranging us.", "Very well. New position, same composure.", "Cadu, stop enjoying this."]
  };
  var SHAKE = {
    cadu: ["Whoa! Nir, did you shake the whole phone?", "That tumble was totally Nir's fault!", "My sparks are still spinning. Blame Nir!", "Earthquake? Nope, just Nir being dramatic."],
    nir: ["That tumble had Cadu written all over it.", "Cadu, stop rattling the scenery.", "I blame Cadu. Obviously.", "Everything was calm until Cadu got dizzy."]
  };
  var IGNORE = {
    1: ["Psst, Nir. Nobody's tapped us in ages. Let's plot something.", "Cadu, it's awfully quiet. Shall we scheme a little?"],
    2: ["Hello? We're still here, you know.", "A little tap would be lovely right about now."],
    3: ["Ignored! The nerve! Nir, begin scheme number two.", "Fine. We'll just plan something bigger over here."],
    4: ["Attention, please! Two Sprites request one tiny tap!", "We have waited ages! Somebody notice us!"]
  };
  var NIGHT = ["Shh... sleepy Sprites drifting slowly.", "So late... even my glow is yawning.", "Quiet night. Let's keep it gentle."];
  var MORNING = ["Good morning! Time to get moving!", "Rise and shine! Big day ahead!", "Morning boost activated! Let's go!"];
  var HOL = {
    "12-31": ["Countdown time! Next year, we glow even brighter.", "New Year's Eve! Any resolutions, Nir?"],
    "1-1": ["Happy New Year! Fresh start, fresh sparks.", "New year, new tricks. Let's make it shine."],
    "12-25": ["Merry Christmas! Extra sparkle for everyone.", "Holiday cheer, gold and ice style."],
    "12-24": ["Christmas Eve! The sparkle is extra bright tonight."],
    "10-31": ["Happy Halloween! Spooky Sprites on patrol.", "Trick or treat? We only take treats."],
    "11-thanks": ["Happy Thanksgiving! Grateful for every tap.", "Thankful for good friends and good duels."],
    "7-4": ["Happy Independence Day! Bright and proud today.", "Sparks and shine for the Fourth!"],
    "2-14": ["Happy Valentine's Day! Friendship looks good on us.", "Sending a little sparkle your way today."],
    "3-17": ["Happy St. Patrick's Day! Feeling lucky?", "Luck of the Sprites be with you today."],
    bday: ["Happy birthday! Today the Sprites celebrate you.", "It's your birthday! Extra gold and ice sparkle for you."]
  };
  /* Longer back-and-forth chats: 5 lines when both are out, 3 when only one is (app v1.3.0). {n} = the visitor's name if remembered. */
  var CHATS = [
    [["cadu", "Nir, I counted every button on this page. I won."], ["nir", "Counted? Cadu, buttons don't compete."], ["cadu", "Everything competes if you believe hard enough."], ["nir", "Then I believe I am winning this argument."], ["cadu", "Fine. Rematch tomorrow, Frosty."]],
    [["nir", "Cadu, why are you glowing so much today?"], ["cadu", "It's called presence, Nir. Look it up."], ["nir", "I looked it up. It said 'please dim the lights'."], ["cadu", "Rude. Accurate, but rude."], ["nir", "I aim for both."]],
    [["cadu", "Bet I can reach the top of the page before you."], ["nir", "Bet you trip over your own sparks halfway."], ["cadu", "That happened once. Once!"], ["nir", "Twice. I kept a tally."], ["cadu", "Stop keeping tallies, Nir."]],
    [["nir", "Quiet day. I could get used to this."], ["cadu", "Quiet is just loud waiting to happen."], ["nir", "And you are the loud, I assume."], ["cadu", "Obviously. Somebody has to bring the energy."], ["nir", "Bring a little less. Just a little."]],
    [["cadu", "Nir, if we had a theme song, what would it be?"], ["nir", "Something calm. With dignity."], ["cadu", "Something loud. With drums. And more drums."], ["nir", "We would never agree on a chorus."], ["cadu", "Good. Duets are better with a little arguing."]],
    [["nir", "Cadu, the visitor{n} is watching us, you know."], ["cadu", "Then let's give them a show! Watch this pose."], ["nir", "That is not a pose. That is a wobble."], ["cadu", "A stylish wobble."], ["nir", "I'll allow it. Barely."]],
    [["cadu", "I dreamed I was a legendary hero last night."], ["nir", "And in the dream, did you win?"], ["cadu", "Of course. I even signed autographs."], ["nir", "For whom? The furniture?"], ["cadu", "They were very impressed furniture."]],
    [["nir", "Strategy beats speed, Cadu. Always."], ["cadu", "Speed writes the story, strategy reads it later."], ["nir", "And who cleans up after the story?"], ["cadu", "Whoever lost. So, not me."], ["nir", "Bold claim from someone who lost last duel."]]
  ];
  var SOLO = {
    cadu: [["Just me today. More room for swagger."], ["Nir's off somewhere being calm. I'll be loud for both of us."], ["Solo shift! Somebody cue the drums."]],
    nir: [["Just me today. Peaceful. Precisely how I like it."], ["Cadu is off somewhere being loud. I'll enjoy the quiet."], ["Solo shift. Calm, cool, and completely in charge."]]
  };

  /* ---------- sprites helpers ---------- */
  function pet(id) { return (window.MiniWalkers || {})[id]; }
  function on(p) { return !!(p && p.isOn && p.isOn()); }
  function live() { return ["cadu", "nir"].map(pet).filter(on); }
  function bothOn() { return on(pet("cadu")) && on(pet("nir")); }
  function spritesOn() { try { return !window.TPPets || window.TPPets.on(); } catch (_) { return true; } }
  function anyOn() { return spritesOn() && live().length > 0; }
  function pickSprite() { var L = live(); return L.length ? rnd(L) : null; }
  function bubbleEl(id) { return document.getElementById(id === "cadu" ? "mw-say" : "mw-say-" + id); }
  function rootEl(id) { return document.getElementById(id === "cadu" ? "mw-walker" : "mw-walker-" + id); }
  function busy() { return !!document.querySelector(".mw-say.on") || !!(window.TPVoice && window.TPVoice.busy && window.TPVoice.busy()); }
  function say(p, t, ms) { if (!p || !on(p) || !t || BAN.test(t)) return false; var id = p.id;
    if (p.sayText) p.sayText(t); else return false;
    var el = bubbleEl(id); if (el && ms) { el.style.maxWidth = "min(280px, calc(100vw - 16px))"; setTimeout(function () { if (el.classList.contains("on") && el.textContent === t) el.classList.remove("on"); }, ms + 2500); }
    return true; }
  function center(p) { var b = p.body(); return { x: b.x + b.sz / 2, y: b.y + b.sz / 2 }; }

  /* ---------- level (pokes) ---------- */
  var LEVEL_AT = [0, 10, 25, 50, 100];
  var pokes = parseInt(ls("tp_spritePokes", "0"), 10) || 0;
  function levelFor(n) { var lv = 1; for (var i = 1; i < LEVEL_AT.length; i++) if (n >= LEVEL_AT[i]) lv = i + 1; return lv; }
  var level = levelFor(pokes);
  function pokeLine(id, last) { var pool = (last ? LAST[id] : POKE[id]).slice();
    if (level >= 2) { var extra = last ? LEVEL_L[id + "_last"] : LEVEL_L[id]; pool = pool.concat(extra.slice(0, Math.min(extra.length, (level - 1) * 2))); }
    return pickDeck((last ? "l" : "p") + id + level, pool); }
  function countPoke() { if (!S.levels) return; pokes++; lsSet("tp_spritePokes", String(pokes)); var nl = levelFor(pokes);
    if (nl > level) { level = nl; setTimeout(function () { if (!anyOn()) return; var p = pickSprite(); if (!p) return; say(p, level >= 5 ? "Level up! Level 5: forged-gold glow unlocked" : "Level up! Level " + level, 5000);
      if (!RM) { var c = center(p); sparkle(c.x, c.y, 18); } }, 6500); }
    glow(); paintPanel(); }
  function glow() { ["cadu", "nir"].forEach(function (id) { var r = rootEl(id); if (r) r.classList.toggle("tp-goldglow", S.levels && level >= 5); }); }

  /* ---------- evolution (v1.5.0): traits, memories, habits, all local ---------- */
  var EK = "tp_spriteEvo", BASE = { cadu: { sass: 62, loyalty: 58, mischief: 55, chattiness: 56, warmth: 52 }, nir: { sass: 48, loyalty: 65, mischief: 50, chattiness: 48, warmth: 55 } };
  var TK = ["sass", "loyalty", "mischief", "chattiness", "warmth"];
  function loadEvo() { var d = { firstSeenMs: Date.now(), lastDecayDay: "", lastHabitDay: "", offSinceMs: 0, cadu: Object.assign({}, BASE.cadu), nir: Object.assign({}, BASE.nir), memories: [], habits: [], events: [], counts: {} };
    var r = lsJSON(EK, null); if (!r) return d; var e = Object.assign(d, r);
    e.cadu = Object.assign({}, BASE.cadu, r.cadu || {}); e.nir = Object.assign({}, BASE.nir, r.nir || {});
    ["memories", "habits", "events"].forEach(function (k) { if (!Array.isArray(e[k])) e[k] = []; }); if (!e.counts || typeof e.counts !== "object") e.counts = {}; return e; }
  var E = loadEvo();
  function saveE() { lsSet(EK, JSON.stringify(E)); }
  function clamp(t) { TK.forEach(function (k) { t[k] = Math.max(10, Math.min(95, t[k])); }); }
  function dayKey() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function decay() { var td = dayKey(); if (E.lastDecayDay === td) return; if (E.lastDecayDay) { ["cadu", "nir"].forEach(function (s) { TK.forEach(function (k) { E[s][k] += (BASE[s][k] - E[s][k]) * 0.05; }); clamp(E[s]); }); } E.lastDecayDay = td; saveE(); }
  function bump(s, o) { TK.forEach(function (k) { if (o[k]) E[s][k] += o[k]; }); }
  function evoEvent(type, sp) { if (!S.evolve) return; decay(); var C = sp === "cadu" || sp === "both", N = sp === "nir" || sp === "both";
    var T = { poke: { sass: 2.5, mischief: 1.5, warmth: 0.5 }, chat: { warmth: 3, loyalty: 2.5, chattiness: 1.5 }, ignore: { mischief: 3, sass: 1.5, warmth: -1 } }[type];
    if (T) { if (C) bump("cadu", T); if (N) bump("nir", T); }
    else if (type === "swap" || type === "shake") { var o = type === "swap" ? { sass: 2, mischief: 2, loyalty: -0.5 } : { mischief: 2, sass: 1.5 }; bump("cadu", o); bump("nir", o); }
    else if (type === "off_return") { bump("cadu", { sass: 3, warmth: -2, mischief: 1.5 }); bump("nir", { sass: 3, warmth: -2, mischief: 1.5 }); }
    clamp(E.cadu); clamp(E.nir); E.counts[type] = (E.counts[type] || 0) + 1; E.events.push(type); while (E.events.length > 24) E.events.shift();
    scoreHabits(sp, type !== "ignore"); saveE(); paintPanel(); }
  function addMemory(text) { var c = String(text || "").replace(/\s+/g, " ").trim().slice(0, 110); if (c.length < 8 || BAN.test(c)) return false;
    var low = c.toLowerCase(); if (E.memories.some(function (m) { return String(m.text).toLowerCase() === low; })) return false;
    E.memories.push({ text: c, ts: Date.now() }); while (E.memories.length > 60) E.memories.shift(); saveE(); paintPanel(); return true; }
  function extractFacts(msg) { if (!msg || BAN.test(msg) || !S.evolve) return; var m;
    m = msg.match(/(?:my name is|call me|i am called|i'm called)\s+([A-Za-z][A-Za-z0-9 _'-]{1,28})/i); if (m) addMemory("Visitor goes by " + m[1].trim());
    m = msg.match(/(?:remember that|don't forget|remember)\s+(.{6,90})/i); if (m) addMemory("Remember: " + m[1].trim().replace(/[.!?]+$/, ""));
    m = msg.match(/\b(i (?:love|like|hate|play|build|make|work on)|my favorite [^,.!?]{2,30} is)\s+([^,.!?]{3,70})/i); if (m) addMemory("Visitor said: " + (m[1] + " " + m[2]).trim()); }
  function visitorName() { for (var i = E.memories.length - 1; i >= 0; i--) { var m = /^Visitor goes by (.+)$/.exec(E.memories[i].text); if (m) return m[1]; } return ""; }
  /* Habits: once a day the Sprites look back at the day's events and pick up a habit (rule-based here, since the web has no local AI). */
  var HABIT_RULES = {
    poke: { cadu: "Acts extra bold after a poke, then demands a rematch.", nir: "Pretends not to notice pokes, then keeps a cold tally." },
    chat: { cadu: "Greets a chatting visitor like an old teammate.", nir: "Answers chats calmly, then adds one dry remark." },
    swap: { cadu: "Claims the left side of the page after every swap.", nir: "Takes the new spot without comment, then sighs." },
    shake: { cadu: "Blames every tumble on Nir.", nir: "Blames every tumble on Cadu." },
    ignore: { cadu: "Starts plotting when nobody taps for a while.", nir: "Clears his throat politely when ignored." },
    off_return: { cadu: "Sulks a little, then shows off when switched back on.", nir: "Greets a returning visitor with cool reserve." }
  };
  function dailyHabits() { if (!S.evolve) return; var td = dayKey(); if (E.lastHabitDay === td) return; var prev = E.lastHabitDay; E.lastHabitDay = td;
    if (prev && E.events.length >= 3) { var cnt = {}; E.events.forEach(function (e) { if (HABIT_RULES[e]) cnt[e] = (cnt[e] || 0) + 1; });
      var top = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0];
      if (top) { ["cadu", "nir"].forEach(function (s) { var rule = HABIT_RULES[top][s]; if (E.habits.some(function (h) { return h.sprite === s && h.rule === rule; })) return;
          var mine = E.habits.filter(function (h) { return h.sprite === s; }); if (mine.length >= 6) { mine.sort(function (a, b) { return a.strength - b.strength; }); E.habits.splice(E.habits.indexOf(mine[0]), 1); }
          E.habits.push({ id: s + Date.now() + Math.floor(Math.random() * 99), sprite: s, rule: rule, strength: 0.55 }); }); }
      E.events = []; }
    saveE(); }
  function scoreHabits(sp, engaged) { var now = Date.now(); E.habits = E.habits.filter(function (h) { if (!h.awaiting) return true; if (sp !== "both" && h.sprite !== sp) return true;
      if (engaged && now - h.shown < 90000) { h.strength = Math.min(1, h.strength + 0.12); h.awaiting = false; return true; }
      if (now - h.shown >= 90000) { h.strength -= 0.08; h.awaiting = false; } return h.strength >= 0.2; }); }
  function habitLine(p) { if (!S.evolve) return null; var mine = E.habits.filter(function (h) { return h.sprite === p.id; }); if (!mine.length || Math.random() > 0.35) return null;
    var h = rnd(mine); h.shown = Date.now(); h.awaiting = true; saveE();
    var mem = E.memories.length && Math.random() < 0.4 ? E.memories[E.memories.length - 1].text : "";
    return mem ? h.rule.replace(/\.$/, "") + " (" + mem + ")" : h.rule; }
  function dayNumber() { return Math.floor(Math.max(0, Date.now() - E.firstSeenMs) / 86400000) + 1; }

  /* ---------- sparkles (gold and ice) ---------- */
  function sparkle(x, y, n) { if (RM) return; var cols = ["#f4d782", "#d4a63a", "#bfe9ff", "#7ec8e3", "#e8eef5"];
    for (var i = 0; i < n; i++) { var s = document.createElement("i"); s.className = "tp-spark"; var a = Math.random() * Math.PI * 2, d = 26 + Math.random() * 46;
      s.style.left = x + "px"; s.style.top = y + "px"; s.style.background = cols[i % cols.length]; s.style.setProperty("--dx", (Math.cos(a) * d).toFixed(1) + "px"); s.style.setProperty("--dy", (Math.sin(a) * d).toFixed(1) + "px");
      document.body.appendChild(s); (function (el) { setTimeout(function () { el.remove(); }, 800); })(s); } }

  /* ---------- tap to poke, double-tap to swap ---------- */
  var down = null, lastTap = 0, lastTapId = "", pokeTimer = null;
  document.addEventListener("pointerdown", function (e) { var ic = e.target.closest && e.target.closest(".mw-icon"); if (!ic) { down = null; return; } var r = ic.closest(".mw-walker"); down = { id: e.pointerId, x: e.clientX, y: e.clientY, root: r, t: performance.now() }; noteInteraction(); }, true);
  document.addEventListener("pointerup", function (e) { if (!down || e.pointerId !== down.id) return; var d = down; down = null;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12 || performance.now() - d.t > 700) return; /* drag or hold, not a tap */
    var id = d.root && d.root.id === "mw-walker-nir" ? "nir" : "cadu"; var p = pet(id); if (!on(p)) return;
    var now = performance.now();
    if (S.swap && now - lastTap < 380 && bothOn()) { lastTap = 0; if (pokeTimer) { clearTimeout(pokeTimer); pokeTimer = null; } swap(); return; }
    lastTap = now; lastTapId = id;
    if (!S.poke) return;
    if (pokeTimer) clearTimeout(pokeTimer);
    pokeTimer = setTimeout(function () { pokeTimer = null; poke(id); }, S.swap && bothOn() ? 380 : 60); }, true);
  function poke(id) { var p = pet(id); if (!on(p) || !S.poke) return; noteInteraction();
    say(p, pokeLine(id, false), 4200); if (!RM) { var c = center(p); sparkle(c.x, c.y, 6); }
    evoEvent("poke", id); countPoke(); STATS.pokes++;
    var other = pet(id === "cadu" ? "nir" : "cadu");
    if (on(other) && S.chats) setTimeout(function () { if (on(other)) say(other, pokeLine(other.id, true), 4200); }, 3000); }
  var swapAnim = null;
  function swap() { if (!bothOn() || swapAnim) return; var a = pet("cadu"), b = pet("nir"); noteInteraction();
    try { window.TPPair && window.TPPair.stop && window.TPPair.stop(); } catch (_) {}
    var A = a.body(), B = b.body(); swapAnim = { t0: performance.now(), ax: A.x, ay: A.y, bx: B.x, by: B.y };
    a.pairHold = true; b.pairHold = true; STATS.swaps++;
    sparkle(A.x + A.sz / 2, A.y + A.sz / 2, 16); sparkle(B.x + B.sz / 2, B.y + B.sz / 2, 16);
    evoEvent("swap", "both");
    if (RM) { a.set(B.x, B.y, 0, 0); b.set(A.x, A.y, 0, 0); finishSwap(); return; }
    requestAnimationFrame(stepSwap);
    var first = Math.random() < 0.5 ? "cadu" : "nir", second = first === "cadu" ? "nir" : "cadu";
    setTimeout(function () { say(pet(first), rnd(SWAP[first]), 4200); }, 550);
    setTimeout(function () { say(pet(second), rnd(SWAP[second]), 4200); }, 3400); }
  function finishSwap() { var a = pet("cadu"), b = pet("nir"); if (a) a.pairHold = false; if (b) b.pairHold = false; swapAnim = null; }
  function stepSwap(now) { if (!swapAnim) return; var a = pet("cadu"), b = pet("nir"); if (!a || !b) { finishSwap(); return; }
    var t = (now - swapAnim.t0) / 450, s = swapAnim;
    if (t >= 1) { a.set(s.bx, s.by, 0, 0); b.set(s.ax, s.ay, 0, 0); finishSwap(); return; }
    var e = t * t * (3 - 2 * t), arc = Math.sin(Math.PI * t) * 60;
    a.set(s.ax + (s.bx - s.ax) * e, s.ay + (s.by - s.ay) * e - arc, 0, 0);
    b.set(s.bx + (s.ax - s.bx) * e, s.by + (s.ay - s.by) * e + arc, 0, 0);
    requestAnimationFrame(stepSwap); }

  /* ---------- tumbling (button, or phone shake once allowed) ---------- */
  var lastShake = -1e9;
  function tumble(src) { if (!S.tumble || !anyOn()) return false; var now = performance.now(); if (now - lastShake < 6000) return false; lastShake = now; noteInteraction(); STATS.tumbles++;
    live().forEach(function (p) { if (p.dragging && p.dragging()) return; if (RM) { p.hit(300); return; } p.fling((Math.random() - 0.5) * 1800, -600 - Math.random() * 900); p.hit(500);
      var r = rootEl(p.id); if (r) { r.classList.remove("tp-tumble"); void r.offsetWidth; r.classList.add("tp-tumble"); setTimeout(function () { r.classList.remove("tp-tumble"); }, 1400); } });
    evoEvent("shake", "both");
    setTimeout(function () { var p = pickSprite(); if (p) say(p, rnd(SHAKE[p.id]), 4500); }, 1800); return true; }
  var motionOn = false;
  function onMotion(e) { var a = e.accelerationIncludingGravity; if (!a || a.x == null || !S.shake) return; if (Math.hypot(a.x, a.y, a.z) > 24) tumble("shake"); }
  function startMotion() { if (motionOn) return; motionOn = true; addEventListener("devicemotion", onMotion); }
  function enableShake(done) { try { if (window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === "function") {
        DeviceMotionEvent.requestPermission().then(function (r) { if (r === "granted") { S.shake = 1; startMotion(); } else S.shake = 0; saveS(); done(S.shake ? "Phone shake is on." : "Motion access was not allowed."); }).catch(function () { done("Motion access was not allowed."); }); return; } } catch (_) {}
    if (!window.DeviceMotionEvent) { done("This browser has no motion sensor. Use the Tumble button."); return; }
    S.shake = 1; startMotion(); saveS(); done("Phone shake is on."); }
  if (S.shake && window.DeviceMotionEvent && !(typeof DeviceMotionEvent.requestPermission === "function")) startMotion(); /* already allowed earlier; Android needs no prompt */

  /* ---------- ignore streak, moods, longer chats ---------- */
  var lastInteract = Date.now(), ignoreStage = 0, nextIgnore = 0;
  function noteInteraction() { lastInteract = Date.now(); ignoreStage = 0; }
  ["keydown", "scroll"].forEach(function (t) { addEventListener(t, noteInteraction, { passive: true }); });
  function chattyMul() { var m = S.chatty === "quiet" ? 2.2 : S.chatty === "chatty" ? 0.5 : 1; if (S.evolve) { var c = (E.cadu.chattiness + E.nir.chattiness) / 2; m *= Math.max(0.72, Math.min(1.35, 1.35 - (c - 10) / 85 * 0.63)); } return m; }
  function hour() { return new Date().getHours(); }
  function isNight() { var h = hour(); return h >= 23 || h < 5; }
  function holidayLine() { var d = new Date(), m = d.getMonth() + 1, day = d.getDate();
    if (S.bday) { var b = S.bday.split("-"); if (+b[0] === m && +b[1] === day) return rnd(HOL.bday); }
    if (HOL[m + "-" + day]) return rnd(HOL[m + "-" + day]);
    if (m === 11 && d.getDay() === 4 && day >= 22 && day <= 28) return rnd(HOL["11-thanks"]); return null; }
  var weatherMood = "";
  function weatherLine() { return weatherMood ? rnd(WEATHER[weatherMood] || []) || null : null; }
  var WEATHER = {
    storm: ["Thunder out there! Even my sparks jumped.", "A storm? Stay inside and watch us duel."],
    snow: ["Snowy day out there. Bundle up, friend.", "Cold and snowy outside. Good thing we're cozy in here."],
    rain: ["Rainy out there. Perfect weather for Sprite chats.", "Drip, drip. Rain makes everything sound calmer."],
    hot: ["It's hot out there! Even I need a cool breeze.", "Scorching day. Nir, lend me some frost."],
    cold: ["Chilly out there! Warm up with a duel.", "Cold day. My gold trim feels extra shiny."],
    mild: ["Calm, mild weather. A fine day for mischief.", "Nice weather out there. Nice in here too."]
  };
  function fetchWeather(done) { if (!navigator.geolocation) { done("This browser can't share a location."); return; }
    navigator.geolocation.getCurrentPosition(function (pos) { var lat = pos.coords.latitude.toFixed(2), lon = pos.coords.longitude.toFixed(2);
      fetch("https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon + "&current=temperature_2m,weather_code").then(function (r) { return r.json(); }).then(function (j) {
        var c = j && j.current || {}, code = +c.weather_code, t = +c.temperature_2m;
        weatherMood = code >= 95 ? "storm" : ((code >= 71 && code <= 77) || code === 85 || code === 86) ? "snow" : ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) ? "rain" : t >= 30 ? "hot" : t <= 2 ? "cold" : "mild";
        S.weather = 1; saveS(); done("Weather mood is on."); paintPanel();
      }).catch(function () { done("Couldn't get the weather right now."); });
    }, function () { S.weather = 0; saveS(); done("Location was not shared, so weather mood stays off."); paintPanel(); }, { timeout: 15000, maximumAge: 3600000 }); }
  if (S.weather && navigator.permissions && navigator.permissions.query) { /* only refetch if location was already granted; never prompts */
    try { navigator.permissions.query({ name: "geolocation" }).then(function (p) { if (p.state === "granted") fetchWeather(function () {}); }).catch(function () {}); } catch (_) {} }

  var nextMood = Date.now() + 40000, nextChat = Date.now() + 25000, chatSeq = null;
  function tick() { setTimeout(tick, 5000); if (document.hidden || !anyOn()) return; var now = Date.now();
    dailyHabits();
    if (S.ignore && now - lastInteract >= 25 * 60000) { if (!ignoreStage) { ignoreStage = 1; nextIgnore = now; }
      if (now >= nextIgnore && !busy()) { nextIgnore = now + 150000 + Math.random() * 60000; var st = Math.min(ignoreStage, 4); ignoreStage++; evoEvent("ignore", "both"); var p = pickSprite(); if (p) say(p, rnd(IGNORE[st]), 5000); } }
    if (chatSeq) { stepChat(now); return; }
    if (S.moods && now >= nextMood && !busy()) { nextMood = now + ((isNight() ? 120000 : 60000) + Math.random() * 30000) * chattyMul();
      var q = pickSprite(), line = holidayLine() || (S.weather ? weatherLine() : null) || (isNight() ? rnd(NIGHT) : (hour() >= 5 && hour() < 8 ? rnd(MORNING) : null));
      if (q && line) { say(q, line, 5000); return; } }
    if (S.chats && now >= nextChat && !busy()) { nextChat = now + (isNight() ? 150000 : 70000) * chattyMul() + Math.random() * 20000; startChat(); }
  }
  function startChat() { var L = live(); if (!L.length) return; STATS.chats++;
    if (L.length === 2) { var c = rnd(CHATS), nm = visitorName(); chatSeq = { i: 0, next: Date.now(), lines: c.map(function (x) { return [x[0], x[1].replace("{n}", nm ? " " + nm : "")]; }) }; }
    else { var id = L[0].id, s = rnd(SOLO[id]); chatSeq = { i: 0, next: Date.now(), lines: [[id, s[0]], [id, rnd(id === "cadu" ? POKE.cadu : POKE.nir)], [id, holidayLine() || rnd(id === "cadu" ? LEVEL_L.cadu : LEVEL_L.nir)]] }; }
    if (isNight() && chatSeq.lines.length > 3) chatSeq.lines = chatSeq.lines.slice(0, 3);
    stepChat(Date.now()); }
  function stepChat(now) { if (!chatSeq) return; if (now < chatSeq.next) return; if (busy() && now < chatSeq.next + 8000) return;
    var ln = chatSeq.lines[chatSeq.i], p = pet(ln[0]); if (!on(p)) { chatSeq = null; return; }
    var t = ln[1]; if (chatSeq.i === 0) { var h = habitLine(p); if (h && !BAN.test(h)) t = h; }
    say(p, t, 5200); chatSeq.i++; chatSeq.next = now + Math.max(4200, Math.min(7000, 3000 + t.length * 45));
    if (chatSeq.i >= chatSeq.lines.length) { chatSeq = null; evoEvent("chat", bothOn() ? "both" : p.id); } }

  /* ---------- off / return tracking ---------- */
  var wasOn = spritesOn();
  setInterval(function () { var o = spritesOn(); if (o !== wasOn) { wasOn = o; if (!o) { E.offSinceMs = Date.now(); saveE(); } else if (E.offSinceMs) { if (Date.now() - E.offSinceMs >= 2 * 3600000) evoEvent("off_return", "both"); E.offSinceMs = 0; saveE(); } } glow(); }, 2000);

  /* typed talk feeds memories */
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest('#pets-panel .pp-talk button'); if (!b) return; var i = document.querySelector("#pets-panel .pp-talk input"); if (i && i.value.trim()) { extractFacts(i.value.trim()); noteInteraction(); evoEvent("chat", "both"); } }, true);
  document.addEventListener("keydown", function (e) { if (e.key !== "Enter" || !e.target.matches || !e.target.matches("#pets-panel .pp-talk input")) return; if (e.target.value.trim()) { extractFacts(e.target.value.trim()); noteInteraction(); evoEvent("chat", "both"); } }, true);

  /* ---------- Features button + expanded panel ---------- */
  var STATS = { pokes: 0, swaps: 0, tumbles: 0, chats: 0 };
  var fbtn = null, note = "";
  function mkBtn() { if (fbtn || !document.body) return; fbtn = document.createElement("button"); fbtn.type = "button"; fbtn.id = "tp-pets-feat"; fbtn.className = "btn-chip";
    fbtn.innerHTML = '<span aria-hidden="true">&#10022;</span> Features'; fbtn.title = "Sprite Features: pokes, swaps, tumbling, moods, levels and evolution"; fbtn.setAttribute("aria-label", "Sprite Features"); fbtn.setAttribute("aria-expanded", "false"); fbtn.setAttribute("aria-controls", "pets-panel");
    fbtn.addEventListener("click", function (e) { e.stopPropagation(); if (!window.PetsPanel) return; var P = document.getElementById("pets-panel");
      if (window.PetsPanel.isOpen() && P && P.classList.contains("tp-feat-open")) { window.PetsPanel.close(); syncBtn(); return; }
      window.PetsPanel.open(fbtn); expand(true); });
    document.body.appendChild(fbtn); placeFeat(); }
  function syncBtn() { var P = document.getElementById("pets-panel"); if (fbtn) fbtn.setAttribute("aria-expanded", window.PetsPanel && window.PetsPanel.isOpen() && P && P.classList.contains("tp-feat-open") ? "true" : "false"); }
  function placeFeat() { if (!fbtn) return; var chip = document.getElementById("tp-pets-mode"), btn = document.getElementById("tp-pets-btn"), a = chip && chip.offsetWidth ? chip : btn; if (!a) return;
    var r = a.getBoundingClientRect(), w = fbtn.offsetWidth || 80, h = fbtn.offsetHeight || 30, W = innerWidth, H = innerHeight;
    var c = [[r.right + 6, r.top + (r.height - h) / 2], [r.left - w - 6, r.top + (r.height - h) / 2], [r.left + (r.width - w) / 2, r.bottom + 6], [r.left + (r.width - w) / 2, r.top - h - 6]];
    if (chip && btn) { var b2 = btn.getBoundingClientRect(); c.push([b2.right + 6, b2.top + (b2.height - h) / 2], [b2.left - w - 6, b2.top + (b2.height - h) / 2], [b2.left, b2.bottom + 6]); }
    var pk = null; for (var i = 0; i < c.length && !pk; i++) { var q = c[i]; if (q[0] < 4 || q[1] < 4 || q[0] + w > W - 4 || q[1] + h > H - 4) continue; if (!overlaps(q[0], q[1], w, h)) pk = q; }
    if (!pk) pk = [Math.max(4, Math.min(W - w - 4, c[0][0])), Math.max(4, Math.min(H - h - 4, c[0][1]))];
    fbtn.style.left = Math.round(pk[0]) + "px"; fbtn.style.top = Math.round(pk[1]) + "px"; }
  function overlaps(x, y, w, h) { var all = document.querySelectorAll("button,a,.btn-chip,[role=button],video[controls]"); for (var i = 0; i < all.length; i++) { var e = all[i]; if (e === fbtn || fbtn.contains(e)) continue; var r = e.getBoundingClientRect();
      if (!r.width || !r.height || r.width * r.height > innerWidth * innerHeight * .4) continue; var cs = getComputedStyle(e); if (cs.visibility === "hidden" || cs.display === "none") continue;
      if (x < r.right + 3 && x + w > r.left - 3 && y < r.bottom + 3 && y + h > r.top - 3) return true; } return false; }

  function seg(label, attr, opts) { return '<div class="pp-l">' + label + '</div><div class="pp-r pp-seg">' + opts.map(function (o) { return '<button type="button" data-' + attr + '="' + o[0] + '">' + o[1] + "</button>"; }).join("") + "</div>"; }
  function tog(k, label) { return '<button type="button" data-f="' + k + '">' + label + "</button>"; }
  function addOff(P) { var row = P.querySelector(".pp-seg [data-w]"); row = row && row.parentNode; if (!row || row.querySelector('[data-fw="off"]')) return; var b = document.createElement("button"); b.type = "button"; b.dataset.fw = "off"; b.textContent = "Off"; row.appendChild(b);
    b.addEventListener("click", function (e) { e.stopPropagation(); setWho("off"); setTimeout(function () { paintPanel(); try { window.PetsPanel.paint(); } catch (_) {} }, 120); }); }
  function buildFeatures(P) { if (P.querySelector(".pp-feat")) return; addOff(P);
    var d = document.createElement("div"); d.className = "pp-feat";
    d.innerHTML = '<div class="pp-r pp-featbar"><button type="button" data-k="feat" aria-expanded="false">Features &#9662;</button></div>' +
      '<div class="pp-featbody">' +
      seg("Chattiness", "fc", [["quiet", "Quiet"], ["normal", "Normal"], ["chatty", "Chatty"]]) +
      '<div class="pp-l">Sprite features</div><div class="pp-grid">' + tog("poke", "Tap to poke") + tog("swap", "Double-tap swap") + tog("chats", "Long chats") + tog("tumble", "Tumbling") + tog("ignore", "Ignore streak") + tog("moods", "Holiday &amp; time moods") + tog("levels", "Levels &amp; gold glow") + tog("evolve", "Evolving Sprites") + "</div>" +
      '<div class="pp-r"><button type="button" data-k="tumble" class="pp-wide">Tumble the Sprites</button></div>' +
      '<div class="pp-r"><button type="button" data-k="shake" class="pp-wide">Phone shake: Off</button></div>' +
      '<div class="pp-r"><button type="button" data-k="weather" class="pp-wide">Weather mood: Off</button></div>' +
      '<div class="pp-l">Your birthday (optional, MM/DD)</div><div class="pp-r pp-talk pp-bday"><input type="text" inputmode="numeric" maxlength="5" placeholder="MM/DD" aria-label="Your birthday, month and day"><button type="button" data-k="bday">Save</button></div>' +
      '<div class="pp-l">Sprite level</div><div class="pp-d pp-level"></div>' +
      '<div class="pp-l">Sprite evolution</div><div class="pp-evo pp-evostatus"></div><div class="pp-evo pp-traits"></div>' +
      '<div class="pp-l">Self-written habits</div><div class="pp-evo pp-habits"></div>' +
      '<div class="pp-l">Sprite memory</div><div class="pp-evo pp-mem"></div>' +
      '<div class="pp-r"><button type="button" data-k="clearmem" class="pp-wide pp-warn">Reset memories</button></div>' +
      '<div class="pp-d pp-note" aria-live="polite"></div>' +
      '<div class="pp-d">Saved only in this browser. Weather asks for location only when you turn it on.</div>' +
      "</div>";
    P.appendChild(d);
    d.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; e.stopPropagation(); var k = b.dataset.k;
      if (k === "feat") { expand(!P.classList.contains("tp-feat-open")); return; }
      if (b.dataset.fw) { setWho(b.dataset.fw); }
      if (b.dataset.fm) { if (window.MiniWalkerMode) window.MiniWalkerMode(b.dataset.fm); }
      if (b.dataset.fc) { S.chatty = b.dataset.fc; saveS(); }
      if (b.dataset.f) { var f = b.dataset.f; S[f] = S[f] ? 0 : 1; saveS(); glow(); }
      if (k === "tumble") { if (!S.tumble) note = "Tumbling is switched off."; else if (!tumble("button")) note = anyOn() ? "Give them a moment to land." : "Turn the Sprites on first."; else note = ""; }
      if (k === "shake") { if (S.shake) { S.shake = 0; saveS(); note = "Phone shake is off."; } else enableShake(function (m) { note = m; paintPanel(); }); }
      if (k === "weather") { if (S.weather) { S.weather = 0; weatherMood = ""; saveS(); note = "Weather mood is off."; } else { note = "Asking for location..."; fetchWeather(function (m) { note = m; paintPanel(); }); } }
      if (k === "bday") { saveBday(); }
      if (k === "clearmem") { E.memories = []; saveE(); note = "Sprite memories reset."; }
      setTimeout(function () { paintPanel(); try { window.PetsPanel.paint(); } catch (_) {} placePanel(); }, 80); });
    var bi = d.querySelector(".pp-bday input");
    ["keydown", "keyup", "keypress"].forEach(function (ev) { bi.addEventListener(ev, function (e) { if (e.key !== "Escape") e.stopPropagation(); if (ev === "keydown" && e.key === "Enter") { e.preventDefault(); saveBday(); paintPanel(); } }); });
  }
  function saveBday() { var i = document.querySelector("#pets-panel .pp-bday input"); if (!i) return; var v = i.value.trim(); if (!v) { S.bday = ""; saveS(); note = "Birthday cleared."; return; }
    var m = /^(\d{1,2})\s*\/\s*(\d{1,2})$/.exec(v); if (!m || +m[1] < 1 || +m[1] > 12 || +m[2] < 1 || +m[2] > 31) { note = "Use MM/DD, like 07/04."; return; }
    S.bday = (+m[1]) + "-" + (+m[2]); saveS(); note = "Birthday saved."; }
  function setWho(w) { var s = window.TPPets;
    if (w === "off") { if (s && s.on()) s.set(false); else if (window.MiniWalkerWho) window.MiniWalkerWho("off"); return; }
    if (s && !s.on()) s.set(true);
    (function wait(n) { if (window.MiniWalkerWho) { try { localStorage.setItem("pets_last", w); } catch (_) {} window.MiniWalkerWho(w); paintPanel(); } else if (n < 60) setTimeout(function () { wait(n + 1); }, 100); })(0); }
  function curWho() { if (!spritesOn()) return "off"; try { var w = localStorage.getItem("pets_who") || localStorage.getItem("tp_miniWalkerWho") || "both"; return w === "off" ? "both" : w; } catch (_) { return "both"; } }
  function expand(v) { var P = document.getElementById("pets-panel"); if (!P) return; buildFeatures(P); P.classList.toggle("tp-feat-open", !!v);
    var fb = P.querySelector('[data-k="feat"]'); if (fb) { fb.setAttribute("aria-expanded", v ? "true" : "false"); fb.innerHTML = v ? "Features &#9652;" : "Features &#9662;"; }
    paintPanel(); placePanel(); syncBtn(); }
  function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  function paintPanel() { var P = document.getElementById("pets-panel"); if (!P || !P.querySelector(".pp-feat")) return; var w = curWho();
    [].forEach.call(P.querySelectorAll("[data-fw]"), function (b) { b.classList.toggle("on", b.dataset.fw === w); });
    var m = window.MiniWalkerMode ? window.MiniWalkerMode() : "chill"; [].forEach.call(P.querySelectorAll("[data-fm]"), function (b) { b.classList.toggle("on", b.dataset.fm === m); });
    [].forEach.call(P.querySelectorAll("[data-fc]"), function (b) { b.classList.toggle("on", b.dataset.fc === S.chatty); });
    [].forEach.call(P.querySelectorAll("[data-f]"), function (b) { var k = b.dataset.f, L = { poke: "Tap to poke", swap: "Double-tap swap", chats: "Long chats", tumble: "Tumbling", ignore: "Ignore streak", moods: "Holiday & time moods", levels: "Levels & gold glow", evolve: "Evolving Sprites" }[k];
      b.classList.toggle("on", !!S[k]); b.textContent = L + (S[k] ? ": On" : ": Off"); b.setAttribute("aria-pressed", S[k] ? "true" : "false"); });
    var sh = P.querySelector('[data-k="shake"]'); sh.textContent = "Phone shake: " + (S.shake ? "On" : "Off"); sh.classList.toggle("on", !!S.shake);
    var we = P.querySelector('[data-k="weather"]'); we.textContent = "Weather mood: " + (S.weather ? "On" : "Off"); we.classList.toggle("on", !!S.weather);
    var bi = P.querySelector(".pp-bday input"); if (bi && document.activeElement !== bi) bi.value = S.bday ? S.bday.split("-").map(function (x) { return ("0" + x).slice(-2); }).join("/") : "";
    var nx = level >= 5 ? "max level, forged-gold glow" : (LEVEL_AT[level] - pokes) + " pokes to level " + (level + 1);
    P.querySelector(".pp-level").textContent = "Level " + level + " of 5 · " + pokes + " pokes · " + nx;
    P.querySelector(".pp-evostatus").textContent = S.evolve ? "Day " + dayNumber() + " · " + E.habits.length + (E.habits.length === 1 ? " habit" : " habits") + " learned · " + E.memories.length + (E.memories.length === 1 ? " memory" : " memories") : "Evolving Sprites is off.";
    var tr = function (title, t, col) { return '<div style="font-weight:700;color:' + col + ';margin:4px 0 2px">' + title + "</div>" + TK.map(function (k) { var v = Math.round(t[k]); return '<div class="pp-er"><span>' + k.charAt(0).toUpperCase() + k.slice(1) + '</span><div class="pp-et"><div style="width:' + v + "%;background:" + col + '"></div></div><b>' + v + "</b></div>"; }).join(""); };
    P.querySelector(".pp-traits").innerHTML = tr("Cadu (Ember Gold)", E.cadu, "#D4A63A") + tr("Nir (Ice Steel)", E.nir, "#7EC8E3");
    P.querySelector(".pp-habits").innerHTML = E.habits.length ? E.habits.map(function (h) { return '<div style="color:' + (h.sprite === "nir" ? "#BFE9FF" : "#F4D782") + '">' + (h.sprite === "nir" ? "Nir" : "Cadu") + " (" + Math.round(h.strength * 100) + "%): " + esc(h.rule) + "</div>"; }).join("") : "No habits yet. The Sprites pick up habits from how you treat them, checked once a day.";
    P.querySelector(".pp-mem").innerHTML = E.memories.length ? E.memories.slice(-8).reverse().map(function (mm) { return "<div>&bull; " + esc(mm.text) + "</div>"; }).join("") : "No memories yet. Type to them, like: my name is Sam.";
    P.querySelector(".pp-note").textContent = note; }
  function placePanel() { var P = document.getElementById("pets-panel"); if (!P || !P.classList.contains("open")) return; var W = innerWidth, H = innerHeight;
    if (P.classList.contains("tp-feat-open")) { var navB = 8; document.querySelectorAll("nav,header,.world-tabs").forEach(function (n) { var q = n.getBoundingClientRect(); if (q.height && q.top < 120 && q.bottom < H * 0.4) navB = Math.max(navB, q.bottom + 6); }); P.style.left = W <= 640 ? "8px" : Math.round(Math.max(8, Math.min(W - P.offsetWidth - 8, P.getBoundingClientRect().left))) + "px"; P.style.top = Math.round(navB) + "px"; P.style.maxHeight = Math.round(H - navB - 8) + "px"; return; }
    var r = P.getBoundingClientRect(); P.style.left = Math.round(Math.max(8, Math.min(W - r.width - 8, r.left))) + "px"; P.style.top = Math.round(Math.max(8, Math.min(H - r.height - 8, r.top))) + "px"; }

  var css = document.createElement("style"); css.id = "tp-feat-css";
  css.textContent = "#tp-pets-feat{position:fixed;z-index:134;min-height:30px;padding:.3rem .7rem;border-radius:999px;font-weight:800;font-size:.72rem;letter-spacing:.03em;border:1.5px solid rgba(212,166,58,.9);color:#0b1a33;background:linear-gradient(135deg,#c9972e,#e6ba55);box-shadow:0 0 12px rgba(212,166,58,.35),0 6px 16px rgba(11,26,51,.5);cursor:pointer;white-space:nowrap}" +
    "#tp-pets-feat[aria-expanded=true]{outline:2px solid #bfe9ff;outline-offset:1px}" +
    "#pets-panel.tp-feat-open{width:min(340px,calc(100vw - 16px));max-height:calc(100vh - 16px);overflow-y:auto;overscroll-behavior:contain}" +
    "#pets-panel .pp-feat{margin-top:8px}#pets-panel .pp-featbody{display:none}#pets-panel.tp-feat-open .pp-featbody{display:block}" +
    "#pets-panel .pp-featbar button{border-color:rgba(212,166,58,.9);color:#f4d782}" +
    "#pets-panel .pp-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}#pets-panel .pp-grid button{min-height:36px;font-size:11.5px;padding:2px 4px}" +
    "#pets-panel .pp-feat .pp-r{margin-top:6px}#pets-panel .pp-warn{border-color:rgba(166,44,43,.9);color:#f7c59f}" +
    "#pets-panel .pp-evo{background:#13233f;border:1px solid #334b6b;border-radius:10px;padding:7px 9px;font-size:11.5px;color:#dce6f2;margin-top:4px}" +
    "#pets-panel .pp-evostatus{border-color:#7ec8e3;color:#bfe9ff;font-weight:700}" +
    "#pets-panel .pp-er{display:flex;align-items:center;gap:6px;margin:3px 0}#pets-panel .pp-er span{width:70px;color:#9eb0c9;font-size:10.5px}#pets-panel .pp-et{flex:1;height:6px;background:#1b2a45;border-radius:4px;overflow:hidden}#pets-panel .pp-et div{height:100%;border-radius:4px}#pets-panel .pp-er b{width:22px;text-align:right;color:#8e9bb0;font-size:10.5px}" +
    "#pets-panel .pp-bday input{flex:1}" +
    ".mw-walker.tp-goldglow .mw-body::after{content:'';position:absolute;inset:-22%;border-radius:50%;background:radial-gradient(circle,rgba(244,215,130,.55) 0%,rgba(212,166,58,.28) 45%,rgba(212,166,58,0) 72%);pointer-events:none;z-index:-1;animation:tpGoldPulse 2.6s ease-in-out infinite}" +
    "@keyframes tpGoldPulse{0%,100%{opacity:.75;transform:scale(1)}50%{opacity:1;transform:scale(1.08)}}" +
    ".mw-walker.tp-tumble .mw-body{animation:tpTumble 1.3s ease-out}@keyframes tpTumble{0%{transform:rotate(0)}100%{transform:rotate(720deg)}}" +
    ".tp-spark{position:fixed;z-index:133;width:7px;height:7px;margin:-3px 0 0 -3px;border-radius:50%;pointer-events:none;box-shadow:0 0 6px currentColor;animation:tpSpark .75s ease-out forwards}" +
    "@keyframes tpSpark{to{transform:translate(var(--dx),var(--dy)) scale(.3);opacity:0}}" +
    "@media (prefers-reduced-motion:reduce){.mw-walker.tp-goldglow .mw-body::after{animation:none}.mw-walker.tp-tumble .mw-body{animation:none}.tp-spark{display:none}}" +
    "@media (max-width:640px){#tp-pets-feat{min-height:34px}}";
  document.head.appendChild(css);

  function hookPanel() { var PP = window.PetsPanel; if (!PP || PP.__feat) return !!PP; PP.__feat = 1;
    var o = PP.open, c = PP.close, p = PP.paint;
    PP.open = function (a) { o.call(PP, a); var P = document.getElementById("pets-panel"); if (P) { buildFeatures(P); if (a !== fbtn) expand(false); paintPanel(); placePanel(); } syncBtn(); };
    PP.close = function () { c.call(PP); syncBtn(); };
    PP.paint = function () { p.call(PP); paintPanel(); };
    return true; }
  function boot() { mkBtn(); hookPanel(); glow(); }
  var tries = 0; (function wait() { boot(); if ((!fbtn || !window.PetsPanel || !window.MiniWalkers) && tries++ < 80) setTimeout(wait, 250); })();
  setInterval(function () { mkBtn(); hookPanel(); placeFeat(); glow(); }, 800);
  addEventListener("resize", placeFeat);
  setTimeout(tick, 5000);
  decay(); dailyHabits(); saveE();
  window.TPSpriteFeatures = { settings: function () { return Object.assign({}, S); }, level: function () { return { pokes: pokes, level: level }; }, evo: function () { return JSON.parse(JSON.stringify(E)); }, stats: STATS,
    poke: poke, swap: swap, tumble: tumble, chat: startChat, expand: expand, ignoreNow: function () { lastInteract = Date.now() - 26 * 60000; } };
})();
