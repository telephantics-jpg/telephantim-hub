/* Gilded Steel Town HEP-43: resident environment autonomy.
   Timer-based (one decision every ~11-19 s, one resident per tick). Residents choose where to go,
   whether to approach or keep distance, postures, and courtyard props, based on their own mood,
   and comment on what they and others changed. Uses only engine commands the current build supports. */
(function () {
  if (window.__townAutonomy) return;
  var MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(((window.navigator && window.navigator.userAgent) || '') || '') || new URLSearchParams(window.location.search).get('android') === '1';
  var log = [], events = [];
  var props = []; // { id, kind, label, maker, at }
  var lastPropAt = 0, lastPropBy = {}, lastSpeakAt = 0, lastCmdBy = {};
  var PROP_GLOBAL_GAP = MOBILE ? 110000 : 75000;
  var PROP_RESIDENT_GAP = 240000;
  var PROP_CAP = MOBILE ? 4 : 6; // autonomy-made props; engine also caps conjured objects at 8
  var KINDS = [
    { kind: 'lantern', label: 'glowing ember lantern', hex: 'FF9A3C' },
    { kind: 'obelisk', label: 'crystal obelisk', hex: 'A5C8E4' },
    { kind: 'tuning_fork', label: 'harmonic tuning fork', hex: 'D6E2EE' },
    { kind: 'compass', label: 'gilded compass', hex: 'E8A23C' },
    { kind: 'prism_ring', label: 'floating prism ring', hex: 'A5C8E4' },
    { kind: 'shrine', label: 'miniature shrine', hex: '8A2230' },
    { kind: 'arch', label: 'steel arch', hex: '8C9AAD' },
    { kind: 'banner', label: 'arcane banner', hex: '2B3E63' }
  ];
  var seq = 0;
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function api() { return window.__townHudApi || null; }
  function ue(cmd) {
    try {
      if (typeof window.ueExec === 'function') { window.ueExec(cmd); return true; }
      if (typeof window.SendConsoleCommand === 'function') { window.SendConsoleCommand(cmd); return true; }
      if (window.ue && window.ue.interface && typeof window.ue.interface.exec === 'function') { window.ue.interface.exec(cmd); return true; }
      if (typeof window.__townExec === 'function') { window.__townExec(cmd); return true; }
    } catch (e) {}
    return false;
  }
  function cmd(id, act, arg) {
    var now = Date.now();
    if (lastCmdBy[id] && now - lastCmdBy[id] < 6000) return false;
    lastCmdBy[id] = now;
    return ue('town cmd ' + id + ' ' + act + (arg ? ' ' + arg : ''));
  }
  function mind(id) { var ms = window.__townMindStore; return ms && ms[id]; }
  function setMood(id, mood) {
    try { var m = mind(id); if (m) m.mood = mood; if (window.__townMoodVoice && window.__townMoodVoice.setMood) window.__townMoodVoice.setMood(id, mood); } catch (e) {}
  }
  function curMood(id) { var m = mind(id); return String((m && m.mood) || 'calm').toLowerCase(); }

  // Each resident's mind drifts its own mood; some temperaments lean strange now and then.
  var STRANGE_LEAN = { nyxra: 0.34, ilith: 0.26, vessa: 0.18, mirror: 0.2 };
  function driftMood(r) {
    var roll = Math.random();
    var lean = STRANGE_LEAN[r.id] || 0.1;
    var m;
    if (roll < lean) m = pick(['eerie', 'weird', 'uncanny', 'brooding']);
    else if (roll < lean + 0.08) m = pick(['unhinged', 'nervous']);
    else if (roll < lean + 0.16) m = 'angry';
    else if (roll < lean + 0.42) m = pick(['hyped', 'excited', 'playful', 'inspired']);
    else m = pick(['calm', 'social', 'reflective', 'playful']);
    setMood(r.id, m);
    return m;
  }
  function vibe(mood) {
    if (/eer|uncann|haunt/.test(mood)) return 'eerie';
    if (/weird|strange/.test(mood)) return 'weird';
    if (/brood|omin|scar/.test(mood)) return 'brooding';
    if (/angr|fired|upset/.test(mood)) return 'angry';
    if (/unhing|manic|chaos/.test(mood)) return 'unhinged';
    if (/hype|excit|inspir/.test(mood)) return 'hyped';
    if (/nerv|uneasy|shy/.test(mood)) return 'nervous';
    if (/play/.test(mood)) return 'playful';
    return 'calm';
  }

  function beings() {
    var a = api(); var st = a && a.getState && a.getState();
    return st && Array.isArray(st.beings) ? { st: st, list: st.beings } : null;
  }
  function posOf(list, id) { var e = list.find(function (b) { return b && b.id === id; }); return e && Array.isArray(e.at) ? e.at : null; }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }

  function say(r, line) {
    var a = api(); if (!a || !a.sayLine || !line) return;
    var now = Date.now();
    try { if (typeof window.__townWorldReady === 'function' && !window.__townWorldReady()) return; } catch (e) {} // HEP-47b
    if (now - lastSpeakAt < 6000) return; // HEP-47: was 14000
    try { if (a.userHoldsFloor && a.userHoldsFloor()) return; } catch (e) {}
    try { if (window.speechSynthesis && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) return; } catch (e) {}
    lastSpeakAt = now;
    try { a.sayLine(r, line, { interrupt: false }); } catch (e) {}
  }
  function nameOf(id) { var a = api(); var r = a && a.getRes && a.getRes(id); return r ? r.name : id; }

  function record(r, action, detail) {
    var e = { id: r.id, name: r.name, mood: curMood(r.id), action: action, detail: detail || '', at: Date.now() };
    log.push(e); if (log.length > 60) log.shift();
    events.push(e); if (events.length > 12) events.shift();
  }

  function conjure(r, v) {
    var now = Date.now();
    if (now - lastPropAt < PROP_GLOBAL_GAP) return false;
    if (lastPropBy[r.id] && now - lastPropBy[r.id] < PROP_RESIDENT_GAP) return false;
    if (props.length >= PROP_CAP) return false;
    var pref = (v === 'eerie' || v === 'brooding') ? ['shrine', 'obelisk', 'lantern'] : (v === 'weird' || v === 'unhinged') ? ['prism_ring', 'tuning_fork', 'compass'] : (v === 'hyped' || v === 'playful') ? ['banner', 'lantern', 'arch'] : null;
    var spec = pref && Math.random() < 0.75 ? KINDS.find(function (k) { return k.kind === pick(pref); }) : pick(KINDS);
    var id = 'auto_' + r.id + '_' + (++seq);
    if (!ue('town conjure ' + id + ' ' + spec.kind + ' ' + r.id + ' ' + ((seq * 7 + r.id.length) % 12) + ' ' + spec.hex)) return false;
    props.push({ id: id, kind: spec.kind, label: spec.label, maker: r.id, at: now });
    lastPropAt = now; lastPropBy[r.id] = now;
    record(r, 'conjure', spec.label);
    say(r, pick([
      'I felt like putting a ' + spec.label + ' out here. The courtyard can hold one more idea.',
      'Made a ' + spec.label + ' on my own call. It fits the mood I am in.',
      'There. A ' + spec.label + ', set down where it felt right to me.'
    ]));
    return true;
  }
  function removeOwn(r) {
    var mine = props.filter(function (p) { return p.maker === r.id; });
    var p = mine[0]; if (!p) return false;
    ue('town remove ' + p.id);
    props.splice(props.indexOf(p), 1);
    record(r, 'remove', p.label);
    say(r, pick(['Cleared away my ' + p.label + '. The spot feels better open.', 'Took down the ' + p.label + ' I made earlier. Time for a different arrangement.']));
    return true;
  }
  function rearrange(r) {
    // move = clear own piece and raise a different kind elsewhere (engine places conjured pieces itself)
    var mine = props.filter(function (p) { return p.maker === r.id; });
    if (!mine.length) return false;
    var p = mine[mine.length - 1];
    ue('town remove ' + p.id); props.splice(props.indexOf(p), 1);
    var others = KINDS.filter(function (k) { return k.kind !== p.kind; });
    var spec = pick(others);
    var id = 'auto_' + r.id + '_' + (++seq);
    ue('town conjure ' + id + ' ' + spec.kind + ' ' + r.id + ' ' + ((seq * 5 + 3) % 12) + ' ' + spec.hex);
    props.push({ id: id, kind: spec.kind, label: spec.label, maker: r.id, at: Date.now() });
    record(r, 'rearrange', p.label + ' -> ' + spec.label);
    say(r, 'Swapped my ' + p.label + ' for a ' + spec.label + ' and shifted it to a new spot. Better balance.');
    return true;
  }

  function commentOnOther(r) {
    var ev = events.filter(function (e) { return e.id !== r.id && Date.now() - e.at < 90000 && !e.commented; })[0];
    if (!ev) return false;
    ev.commented = true;
    var what = ev.action === 'conjure' ? 'that ' + ev.detail + ' you set down' : ev.action === 'remove' ? 'clearing your ' + ev.detail : ev.action === 'rearrange' ? 'rearranging your pieces' : ev.action === 'sit' ? 'settling in for a sit' : ev.action === 'prone' ? 'stretching out on the stones' : ev.action === 'sprint' ? 'sprinting across the plaza' : ev.action === 'tv' ? 'walking over to the Council TV' : ev.action === 'jump' ? 'that jump' : null;
    if (!what) return false;
    record(r, 'comment', ev.name);
    say(r, pick([ev.name + ', I noticed ' + what + '. It changes the feel of the courtyard.', 'Saw ' + what + ', ' + ev.name + '. Nice call.', ev.name + ' went and did ' + what + '. I like how this place keeps shifting.']));
    return true;
  }

  function decide(r, v, b) {
    var me = posOf(b.list, r.id);
    var others = b.list.filter(function (x) { return x && x.id !== r.id && Array.isArray(x.at); });
    var roll = Math.random();
    // social distance by mood
    if (me && others.length && roll < 0.3) {
      others.sort(function (x, y) { return dist(me, x.at) - dist(me, y.at); });
      var near = others[0];
      if (v === 'eerie' || v === 'brooding' || v === 'angry' || v === 'nervous') {
        if (cmd(r.id, Math.random() < 0.5 ? 'home' : 'explore')) { record(r, 'distance', nameOf(near.id)); if (Math.random() < 0.4) say(r, pick(['I need a little space for a minute. Nothing personal.', 'Going to wander off on my own for a bit.'])); }
        return;
      }
      if (cmd(r.id, 'talk', near.id)) { record(r, 'approach', nameOf(near.id)); }
      return;
    }
    if (roll < 0.42 && me && Array.isArray(b.st.p)) {
      var dp = dist(me, b.st.p);
      if (v === 'hyped' || v === 'playful' || v === 'calm') { if (dp > 300 && cmd(r.id, 'come')) record(r, 'approach-player', ''); }
      else if (v === 'eerie' || v === 'nervous') { if (dp < 700 && cmd(r.id, 'explore')) record(r, 'distance-player', ''); else if (cmd(r.id, 'quiet')) record(r, 'quiet', ''); }
      return;
    }
    // postures / physical actions by mood
    if (roll < 0.72) {
      var act = v === 'hyped' ? pick(['jump', 'dance', 'sprint', 'cheer', 'spin'])
        : v === 'playful' ? pick(['spin', 'jump', 'wave', 'dance'])
        : v === 'unhinged' || v === 'weird' ? pick(['spin', 'sprint', 'jump', 'dance'])
        : v === 'angry' ? pick(['sprint', 'stay', 'cheer'])
        : v === 'eerie' || v === 'brooding' ? pick(['prone', 'quiet', 'sit', 'stay'])
        : v === 'nervous' ? pick(['sit', 'stay', 'home'])
        : pick(['sit', 'wave', 'explore', 'plaza', 'relax', 'stand']);
      var engineAct = act === 'stand' ? 'stay' : act;
      if (cmd(r.id, engineAct)) { record(r, act, ''); if (Math.random() < 0.25) say(r, act === 'sit' ? 'Sitting for a while. My choice, my pace.' : act === 'prone' ? 'Lying low on the courtyard stones. It feels right for now.' : act === 'sprint' ? 'Going for a sprint. Too much energy to stand still.' : null); }
      return;
    }
    // places
    if (roll < 0.82) {
      var place = pick(['tv', 'plaza', 'home', 'explore']);
      if (place === 'tv' && b.st.lastSupper && b.st.lastSupper.spawned && Math.random() < 0.3) place = 'relax';
      if (cmd(r.id, place)) record(r, place === 'tv' ? 'tv' : 'go-' + place, '');
      return;
    }
    // props
    if (props.some(function (p) { return p.maker === r.id; }) && Math.random() < 0.35) { if (Math.random() < 0.5 ? removeOwn(r) : rearrange(r)) return; }
    if (conjure(r, v)) return;
    if (cmd(r.id, 'explore')) record(r, 'go-explore', '');
  }

  function tick() {
    try {
      if (document.visibilityState !== 'visible') return;
      try { if (typeof window.__townWorldReady === 'function' && !window.__townWorldReady()) return; } catch (e) {} // HEP-47b: wait until Town is loaded
      var a = api(); if (!a || !a.residents) return;
      var b = beings(); if (!b) return;
      var humans = a.residents().filter(function (r) { return r && !r.isSprite && r.id !== 'muse' && r.id !== 'jesus' && posOf(b.list, r.id); });
      if (!humans.length) return;
      var r = pick(humans);
      if (Math.random() < 0.55) driftMood(r);
      var v = vibe(curMood(r.id));
      if (Math.random() < 0.3 && commentOnOther(r)) return;
      decide(r, v, b);
    } catch (e) { window.__townAutonomyError = String(e && e.message || e); }
  }
  function schedule() { setTimeout(function () { tick(); schedule(); }, (MOBILE ? 14000 : 11000) + Math.floor(Math.random() * 8000)); }
  schedule();
  window.__townAutonomy = { ready: true, log: log, props: function () { return props.slice(); }, tick: tick, mobile: MOBILE };
})();
