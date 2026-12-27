/* Gilded Steel Town HEP-43: mood-warped resident voices + lightweight proximity sound aura.
   Wraps speechSynthesis.speak so the HUD's own resident utterances (queueing, mic handoff, iOS unlock)
   keep working unchanged. Calm / social lines keep their normal signature voice. */
(function () {
  if (window.__townMoodVoice) return;
  var synth = window.speechSynthesis;
  if (!synth || typeof window.SpeechSynthesisUtterance === 'undefined' || typeof synth.speak !== 'function') {
    window.__townMoodVoice = { ready: false, reason: 'no speechSynthesis' };
    return;
  }
  var MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(((window.navigator && window.navigator.userAgent) || '') || '') || new URLSearchParams(window.location.search).get('android') === '1';
  var origSpeak = synth.speak;
  var log = [];
  var auraLog = [];
  function note(arr, e) { arr.push(e); if (arr.length > 40) arr.shift(); }

  // ---------- mood resolution ----------
  var chosen = window.__townChosenMood = window.__townChosenMood || {};
  var VIBES = {
    eerie: 'eerie', uncanny: 'eerie', weird: 'weird', strange: 'weird', mysterious: 'eerie', haunted: 'eerie', spooky: 'eerie',
    brooding: 'brooding', scary: 'brooding', ominous: 'brooding', dark: 'brooding', grim: 'brooding',
    angry: 'angry', 'fired up': 'angry', firedup: 'angry', furious: 'angry', upset: 'angry', irritated: 'angry',
    manic: 'unhinged', unhinged: 'unhinged', chaotic: 'unhinged', wild: 'unhinged',
    hyped: 'hyped', hype: 'hyped', excited: 'hyped', energetic: 'hyped', thrilled: 'hyped',
    nervous: 'nervous', whispery: 'nervous', anxious: 'nervous', shy: 'nervous', uneasy: 'nervous',
    playful: 'playful', silly: 'playful', mischievous: 'playful'
  };
  var TEXT_CUES = [
    ['eerie', /\b(eerie|uncanny|strange presence|something watches|the veil|whisper(s|ing)? from|unseen)\b/i],
    ['weird', /\b(weird|bizarre|oddly|glitch|sideways reality)\b/i],
    ['brooding', /\b(ominous|dread|shadows? (creep|gather)|brooding)\b/i],
    ['angry', /\b(furious|enough!|i am angry|stop it)\b/i]
  ];
  function vibeOf(word) {
    var k = String(word || '').toLowerCase().trim();
    if (!k) return null;
    if (VIBES[k]) return VIBES[k];
    for (var key in VIBES) { if (k.indexOf(key) >= 0) return VIBES[key]; }
    return null;
  }
  function residentMood(id, text) {
    var c = id && chosen[id];
    if (c && Date.now() - c.at < 90000) { var v = vibeOf(c.mood); if (v) return { vibe: v, src: 'chosen' }; if (c.mood) return { vibe: 'normal', src: 'chosen' }; }
    var ms = id && window.__townMindStore && window.__townMindStore[id];
    var mv = ms && vibeOf(ms.mood);
    if (mv) return { vibe: mv, src: 'mind' };
    for (var i = 0; i < TEXT_CUES.length; i++) { if (TEXT_CUES[i][1].test(text || '')) return { vibe: TEXT_CUES[i][0], src: 'text' }; }
    return { vibe: 'normal', src: 'none' };
  }
  function findUtteranceOwner(u) {
    var refs = window.__townUtteranceRefs;
    if (!refs || !refs.length) return null;
    var idx = refs.indexOf(u);
    if (idx < 0) return null;
    var meta = (window.__townLastUtterances || [])[idx];
    return { idx: idx, last: idx === refs.length - 1, first: idx === 0, id: meta && meta.id };
  }

  // ---------- fragment planning ----------
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function fragments(text, maxWords) {
    var words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (words.length <= 3) return [words.join(' ')];
    var out = [], i = 0;
    while (i < words.length) {
      var n = Math.max(2, Math.round(rnd(2, maxWords)));
      // prefer breaking after punctuation
      var take = words.slice(i, i + n);
      for (var k = 0; k < take.length - 1; k++) { if (/[,;:\u2014-]$/.test(take[k])) { take = take.slice(0, k + 1); break; } }
      out.push(take.join(' '));
      i += take.length;
    }
    if (out.length > 7) { // merge tail so a long sentence never becomes dozens of utterances
      var front = out.slice(0, 6); front.push(out.slice(6).join(' ')); out = front;
    }
    return out;
  }
  // returns array of { text, pitch, rate, volumeMul, swap, pauseAfter }
  function plan(vibe, u) {
    var baseP = u.pitch || 1, baseR = u.rate || 1, text = u.text;
    var parts, seq = [];
    switch (vibe) {
      case 'eerie':
        parts = fragments(text, 3);
        parts.forEach(function (p, i) {
          var deep = i % 2 === 0 || Math.random() < 0.6;
          seq.push({ text: p, pitch: deep ? rnd(0.35, 0.55) : rnd(0.55, 0.68), rate: rnd(0.65, 0.82), swap: Math.random() < 0.35, pause: i < parts.length - 1 });
        });
        break;
      case 'weird':
        parts = fragments(text, 3);
        parts.forEach(function (p, i) {
          seq.push({ text: p, pitch: Math.random() < 0.5 ? rnd(0.45, 0.7) : rnd(1.35, 1.85), rate: Math.random() < 0.5 ? rnd(0.68, 0.85) : rnd(1.25, 1.5), swap: Math.random() < 0.45, pause: Math.random() < 0.6 && i < parts.length - 1 });
        });
        break;
      case 'unhinged':
        parts = fragments(text, 2);
        parts.forEach(function (p, i) {
          seq.push({ text: p, pitch: rnd(0.45, 1.85), rate: Math.random() < 0.55 ? rnd(1.25, 1.55) : rnd(0.65, 0.85), swap: Math.random() < 0.5, pause: Math.random() < 0.45 && i < parts.length - 1 });
        });
        break;
      case 'brooding':
        parts = fragments(text, 4);
        parts.forEach(function (p, i) {
          seq.push({ text: p, pitch: rnd(0.36, 0.58), rate: rnd(0.66, 0.84), swap: Math.random() < 0.25, pause: i < parts.length - 1 });
        });
        break;
      case 'angry':
        parts = fragments(text, 4);
        parts.forEach(function (p, i) {
          seq.push({ text: p, pitch: rnd(0.5, 0.72), rate: rnd(1.02, 1.22), swap: false, pause: false });
        });
        break;
      case 'hyped':
        parts = fragments(text, 4);
        parts.forEach(function (p, i) {
          var burst = Math.random() < 0.6;
          seq.push({ text: p, pitch: Math.min(1.9, baseP + rnd(0.12, 0.32)), rate: burst ? rnd(1.25, 1.5) : rnd(1.05, 1.2), swap: false, pause: false });
        });
        break;
      case 'nervous':
        parts = fragments(text, 3);
        parts.forEach(function (p, i) {
          seq.push({ text: p, pitch: Math.min(1.8, baseP + rnd(0.05, 0.25)) * (Math.random() < 0.3 ? 0.9 : 1), rate: Math.random() < 0.5 ? rnd(1.15, 1.35) : rnd(0.8, 0.95), volumeMul: 0.72, swap: false, pause: Math.random() < 0.5 && i < parts.length - 1 });
        });
        break;
      case 'playful':
        parts = [text];
        seq.push({ text: text, pitch: Math.min(1.9, baseP + rnd(0.04, 0.14)), rate: Math.min(1.6, baseR * rnd(1.02, 1.12)), swap: false, pause: false });
        break;
      default:
        return null;
    }
    return seq.filter(function (s) { return s.text && s.text.trim(); });
  }
  function altVoice(current) {
    try {
      var all = (synth.getVoices() || []).filter(function (v) { return !v.lang || /^en/i.test(v.lang); });
      var others = all.filter(function (v) { return !current || v.name !== current.name; });
      return others.length ? pick(others) : null;
    } catch (e) { return null; }
  }

  // ---------- sound aura (Web Audio) ----------
  var auraCtx = null, auraNodes = null, auraStopTimer = null;
  function getCtx() {
    try {
      if (window.__townPrimeAC && window.__townPrimeAC.state !== 'closed') return window.__townPrimeAC;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!auraCtx) auraCtx = new AC();
      return auraCtx;
    } catch (e) { return null; }
  }
  var AURA_KIND = { eerie: 'shimmer', weird: 'shimmer', brooding: 'drone', angry: 'drone', unhinged: 'glitch' };
  function proximityGain(id) {
    try {
      var api = window.__townHudApi; var st = api && api.getState && api.getState();
      if (!st || !Array.isArray(st.p) || !id) return 1;
      var list = [].concat(st.beings || [], st.sprites || []);
      var ent = list.find(function (e) { return e && e.id === id; });
      if (!ent || !Array.isArray(ent.at)) return 1;
      var d = Math.hypot(ent.at[0] - st.p[0], ent.at[1] - st.p[1]);
      return d <= 380 ? 1 : Math.max(0.08, 1 - ((d - 380) / 2100) * 0.92);
    } catch (e) { return 1; }
  }
  function stopAura() {
    clearTimeout(auraStopTimer);
    var a = auraNodes; auraNodes = null;
    if (!a) return;
    try {
      var t = a.ctx.currentTime;
      a.gain.gain.cancelScheduledValues(t);
      a.gain.gain.setTargetAtTime(0, t, 0.08);
      setTimeout(function () { a.nodes.forEach(function (n) { try { n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} }); try { a.gain.disconnect(); } catch (e) {} }, 400);
    } catch (e) {}
  }
  function startAura(vibe, id, vol) {
    if (!townAllowsVoice()) return;
    var kind = AURA_KIND[vibe];
    if (!kind) return;
    stopAura();
    try {
      var ctx = getCtx();
      if (!ctx || ctx.state !== 'running') { note(auraLog, { vibe: vibe, skipped: ctx ? ctx.state : 'no-context', at: Date.now() }); return; }
      var g = ctx.createGain();
      var level = (kind === 'drone' ? 0.05 : kind === 'shimmer' ? 0.022 : 0.03) * Math.max(0.1, Math.min(1, vol == null ? 1 : vol)) * proximityGain(id) * (MOBILE ? 0.85 : 1);
      g.gain.value = 0; g.gain.setTargetAtTime(level, ctx.currentTime, 0.25);
      g.connect(ctx.destination);
      var nodes = [];
      if (kind === 'drone') {
        [46, 46.9].forEach(function (f) { var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(g); o.start(); nodes.push(o); });
        var sub = ctx.createOscillator(); sub.type = 'triangle'; sub.frequency.value = 92.5; var sg = ctx.createGain(); sg.gain.value = 0.25; sub.connect(sg); sg.connect(g); sub.start(); nodes.push(sub);
      } else if (kind === 'shimmer') {
        [1864, 1879].forEach(function (f) { var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(g); o.start(); nodes.push(o); });
        var lfo = ctx.createOscillator(); lfo.frequency.value = 0.23; var lg = ctx.createGain(); lg.gain.value = 0.5;
        var trem = ctx.createGain(); trem.gain.value = 0.5; lfo.connect(lg); lg.connect(trem.gain);
        g.disconnect(); g.connect(trem); trem.connect(ctx.destination); lfo.start(); nodes.push(lfo);
      } else {
        // subtle static: short looping noise buffer through a bandpass, amplitude chopped by a slow square LFO
        var len = Math.floor(ctx.sampleRate * 0.5), buf = ctx.createBuffer(1, len, ctx.sampleRate), ch = buf.getChannelData(0);
        for (var i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (Math.random() < 0.08 ? 1 : 0.25);
        var src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
        var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 1.2;
        var chop = ctx.createGain(); chop.gain.value = 0.6;
        var sq = ctx.createOscillator(); sq.type = 'square'; sq.frequency.value = 7.3; var sqg = ctx.createGain(); sqg.gain.value = 0.4; sq.connect(sqg); sqg.connect(chop.gain);
        src.connect(bp); bp.connect(chop); chop.connect(g); src.start(); sq.start(); nodes.push(src, sq);
      }
      auraNodes = { ctx: ctx, gain: g, nodes: nodes, vibe: vibe, id: id };
      note(auraLog, { vibe: vibe, kind: kind, id: id, level: +level.toFixed(4), at: Date.now() });
      auraStopTimer = setTimeout(stopAura, 30000); // safety: never linger
    } catch (e) { auraNodes = null; }
  }

  // ---------- speak wrapper ----------
  function cloneHandlers(from, to) {
    ['onstart', 'onend', 'onerror', 'onpause', 'onresume', 'onmark', 'onboundary'].forEach(function (h) { if (typeof from[h] === 'function') to[h] = from[h]; });
  }
  // HEP-47b: no resident voice audio and no aura before the Town is loaded, or while sound is off.
  var blocked = { count: 0 };
  function townAllowsVoice() {
    try {
      if (typeof window.__townWorldReady === 'function' && !window.__townWorldReady()) return false;
      if (typeof window.__townSoundOn === 'function' && !window.__townSoundOn()) return false;
      var g = document.querySelector('.ut-title-gate');
      if (g && !g.classList.contains('is-hidden')) return false;
      var c = document.getElementById('cover');
      if (c && !c.hidden) return false;
    } catch (e) {}
    return true;
  }
  function wrappedSpeak(u) {
    var self = this;
    try {
      if (u && u.text && String(u.text).trim() && !townAllowsVoice()) { blocked.count++; return undefined; }
      if (!u || !u.text || !String(u.text).trim() || u.__moodWarped) return origSpeak.call(self, u);
      var owner = findUtteranceOwner(u);
      if (!owner) return origSpeak.call(self, u);
      var m = residentMood(owner.id, u.text);
      var seq = m.vibe !== 'normal' ? plan(m.vibe, u) : null;
      var aura = !!AURA_KIND[m.vibe];
      if (!seq || !seq.length) {
        if (aura) hookAura(u, owner, m.vibe);
        return origSpeak.call(self, u);
      }
      var made = seq.map(function (s) {
        var f = new SpeechSynthesisUtterance(s.text);
        f.__moodWarped = true;
        if (u.voice) f.voice = u.voice;
        if (s.swap) { var av = altVoice(u.voice); if (av) f.voice = av; }
        f.pitch = Math.max(0.05, Math.min(2, s.pitch));
        f.rate = Math.max(0.1, Math.min(3, s.rate));
        f.volume = Math.max(0, Math.min(1, (u.volume == null ? 1 : u.volume) * (s.volumeMul || 1)));
        if (u.lang) f.lang = u.lang;
        return f;
      });
      // dramatic pauses: a silent breath between fragments (kept short)
      var queue = [];
      made.forEach(function (f, i) {
        queue.push(f);
        if (seq[i].pause && i < made.length - 1) {
          var p = new SpeechSynthesisUtterance('...');
          p.__moodWarped = true; p.volume = 0; if (u.voice) p.voice = u.voice; p.rate = 0.6;
          queue.push(p);
        }
      });
      var first = queue[0], last = queue[queue.length - 1];
      if (typeof u.onstart === 'function') first.onstart = u.onstart;
      if (typeof u.onend === 'function') last.onend = u.onend;
      if (typeof u.onerror === 'function') { made.forEach(function (f) { if (!f.onerror) f.onerror = u.onerror; }); if (!last.onerror) last.onerror = u.onerror; }
      if (aura) {
        var ps = first.onstart;
        first.onstart = function (ev) { try { startAura(m.vibe, owner.id, u.volume); } catch (e) {} if (ps) return ps.call(first, ev); };
        if (owner.last) {
          var pe = last.onend, per = last.onerror;
          last.onend = function (ev) { stopAura(); if (pe) return pe.call(last, ev); };
          last.onerror = function (ev) { stopAura(); if (per) return per.call(last, ev); };
        }
        made.forEach(function (f) { var e0 = f.onerror; f.onerror = function (ev) { stopAura(); if (e0 && e0 !== f.onerror) return e0.call(f, ev); }; });
      }
      note(log, { id: owner.id, vibe: m.vibe, src: m.src, text: u.text, fragments: made.map(function (f) { return { t: f.text, p: +f.pitch.toFixed(2), r: +f.rate.toFixed(2), v: f.voice ? f.voice.name : null }; }), at: Date.now() });
      window.__townMoodUtteranceRefs = (window.__townMoodUtteranceRefs || []).concat(queue).slice(-30);
      queue.forEach(function (f) { origSpeak.call(self, f); });
      return;
    } catch (e) {
      try { return origSpeak.call(self, u); } catch (e2) {}
    }
  }
  function hookAura(u, owner, vibe) {
    var ps = u.onstart;
    u.onstart = function (ev) { try { startAura(vibe, owner.id, u.volume); } catch (e) {} if (ps) return ps.call(u, ev); };
    if (owner.last) {
      var pe = u.onend; u.onend = function (ev) { stopAura(); if (pe) return pe.call(u, ev); };
    }
    var per = u.onerror; u.onerror = function (ev) { stopAura(); if (per) return per.call(u, ev); };
  }
  try { synth.speak = wrappedSpeak; } catch (e) {}
  try { synth.addEventListener && synth.addEventListener('cancel', stopAura); } catch (e) {}

  window.__townMoodVoice = {
    ready: true, blocked: blocked, allowsVoice: townAllowsVoice, log: log, auraLog: auraLog, vibeOf: vibeOf, moodOf: residentMood,
    setMood: function (id, mood) { chosen[id] = { mood: String(mood || ''), at: Date.now() }; },
    auraActive: function () { return !!auraNodes; }, stopAura: stopAura,
    plan: function (vibe, text, pitch, rate) { return plan(vibe, { text: text, pitch: pitch || 1, rate: rate || 1 }); }
  };
})();
