// Gilded Steel Town v12: Per-Resident Memory + Instant Corrections (Option B, no gossip).
// Each resident, Sprite Cadu & Nir, and Living Shard Muse keeps their own small ledger:
//   rules  - things Joshua taught ("whenever I say X, ...", "never ...", "from now on ...")
//   facts  - short likes/dislikes/preferences quietly picked up from conversation
//   styleBias - thumbs up/down and quick reinforcement ("good call", "be shorter", ...)
// Stored in localStorage (gildedTownResidentMemory.v1) everywhere, and mirrored to
// resident-memory.json through /api/resident-memory when served by Sami's local server.
(function () {
  if (window.TownLearn) return;
  var LS_KEY = 'gildedTownResidentMemory.v1';
  var API = '/api/resident-memory';
  var CAP = 16;
  var VERSION = 1;

  var BANNED_RE = /\b(clock|clocks|head|heads|purple|violet|lavender|magenta|lilac|plum|amethyst)\b/gi;
  function scrub(s) {
    return String(s == null ? '' : s).replace(BANNED_RE, function (m) {
      var l = m.toLowerCase();
      if (l.indexOf('clock') === 0) return 'timepiece';
      if (l.indexOf('head') === 0) return 'mind';
      return 'indigo';
    });
  }
  function clean(s, max) {
    var t = scrub(String(s == null ? '' : s)).replace(/\s+/g, ' ').trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, '').replace(/[\s,;:.!]+$/, '');
    if (max && t.length > max) t = t.slice(0, max).replace(/\s+\S*$/, '');
    return t;
  }
  function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function now() { return Date.now(); }

  var mem = { v: VERSION, updatedAt: 0, residents: {}, aliases: [] };
  var serverOk = null;
  var saveTimer = null;
  var hooks = {};
  var lastJoshuaTarget = null;
  var recentReplies = {};
  var recentAction = {};

  function blankResident() {
    return { rules: [], facts: [], styleBias: { up: 0, down: 0, brevity: 0, direct: 0, lengthPref: null, conjure: {}, museForms: {}, eagerness: 0, liked: [], disliked: [] }, updatedAt: 0 };
  }
  function R(id) {
    if (!mem.residents[id]) mem.residents[id] = blankResident();
    var r = mem.residents[id];
    var b = blankResident();
    r.rules = Array.isArray(r.rules) ? r.rules : [];
    r.facts = Array.isArray(r.facts) ? r.facts : [];
    r.styleBias = Object.assign(b.styleBias, r.styleBias || {});
    ['conjure', 'museForms'].forEach(function (k) { if (!r.styleBias[k] || typeof r.styleBias[k] !== 'object') r.styleBias[k] = {}; });
    ['liked', 'disliked'].forEach(function (k) { if (!Array.isArray(r.styleBias[k])) r.styleBias[k] = []; });
    return r;
  }

  // merge (multi-device safe: union by key, newest wins, deletions via tombstones / resetAt)
  function keyOf(kind, e) {
    if (kind === 'rules') return norm(e.trigger ? ('t:' + e.trigger + '>' + (e.text || '')) : ('r:' + (e.text || '')));
    return norm(e.text);
  }
  function mergeList(kind, a, b) {
    var map = {};
    (a || []).concat(b || []).forEach(function (e) {
      if (!e || typeof e !== 'object') return;
      var k = keyOf(kind, e);
      if (!k) return;
      var cur = map[k];
      if (!cur) { map[k] = e; return; }
      var newer = (e.at || 0) >= (cur.at || 0) ? e : cur;
      var merged = Object.assign({}, newer);
      merged.w = Math.max(cur.w || 1, e.w || 1);
      if (cur.deleted || e.deleted) {
        var del = (cur.deletedAt || 0) > (e.deletedAt || 0) ? cur : e;
        if ((del.deletedAt || 0) >= (newer.at || 0)) { merged.deleted = true; merged.deletedAt = del.deletedAt; }
      }
      map[k] = merged;
    });
    return Object.keys(map).map(function (k) { return map[k]; });
  }
  function prune(list) {
    var live = list.filter(function (e) { return !e.deleted; });
    live.sort(function (x, y) { return ((y.w || 1) * 1e13 + (y.at || 0)) - ((x.w || 1) * 1e13 + (x.at || 0)); });
    live = live.slice(0, CAP);
    var tombs = list.filter(function (e) { return e.deleted && now() - (e.deletedAt || 0) < 30 * 86400000; }).slice(-CAP);
    return live.concat(tombs);
  }
  function mergeDocs(a, b) {
    var out = { v: VERSION, updatedAt: Math.max((a && a.updatedAt) || 0, (b && b.updatedAt) || 0), residents: {} };
    var ids = {};
    Object.keys((a && a.residents) || {}).forEach(function (k) { ids[k] = 1; });
    Object.keys((b && b.residents) || {}).forEach(function (k) { ids[k] = 1; });
    Object.keys(ids).forEach(function (id) {
      var ra = ((a && a.residents) || {})[id] || blankResident();
      var rb = ((b && b.residents) || {})[id] || blankResident();
      var newer = (rb.updatedAt || 0) > (ra.updatedAt || 0) ? rb : ra;
      var older = newer === ra ? rb : ra;
      var sbN = Object.assign(blankResident().styleBias, newer.styleBias || {});
      var sbO = Object.assign(blankResident().styleBias, older.styleBias || {});
      var sb = Object.assign({}, sbN);
      sb.up = Math.max(sbN.up || 0, sbO.up || 0);
      sb.down = Math.max(sbN.down || 0, sbO.down || 0);
      var rs = Math.max(ra.resetAt || 0, rb.resetAt || 0);
      var rules = mergeList('rules', ra.rules, rb.rules);
      var facts = mergeList('facts', ra.facts, rb.facts);
      if (rs) {
        rules = rules.filter(function (e) { return (e.at || 0) > rs; });
        facts = facts.filter(function (e) { return (e.at || 0) > rs; });
        if ((newer.updatedAt || 0) <= rs) sb = blankResident().styleBias;
      }
      out.residents[id] = { rules: prune(rules), facts: prune(facts), styleBias: sb, resetAt: rs, updatedAt: Math.max(ra.updatedAt || 0, rb.updatedAt || 0) };
    });
    out.aliases = mergeAliases(a && a.aliases, b && b.aliases);
    return out;
  }
  function mergeAliases(a, b) {
    var map = {};
    (a || []).concat(b || []).forEach(function (e) {
      if (!e || !e.phrase || !e.intent) return;
      var k = norm(e.phrase);
      var cur = map[k];
      if (!cur || (e.at || 0) >= (cur.at || 0)) { var m = Object.assign({}, e); m.w = Math.max((cur && cur.w) || 1, e.w || 1); map[k] = m; }
      else cur.w = Math.max(cur.w || 1, e.w || 1);
    });
    return Object.keys(map).map(function (k) { return map[k]; }).filter(function (e) { return !e.deleted || now() - (e.deletedAt || 0) < 30 * 86400000; })
      .sort(function (x, y) { return (y.at || 0) - (x.at || 0); }).slice(0, 48);
  }

  function loadLocal() {
    try { var d = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); if (d && d.residents) mem = mergeDocs(mem, d); } catch (e) {}
  }
  function saveLocal() { try { localStorage.setItem(LS_KEY, JSON.stringify(mem)); } catch (e) {} }

  function serverFetch(opts) {
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var t = ctl ? setTimeout(function () { ctl.abort(); }, 2500) : null;
    return fetch(API, Object.assign({ cache: 'no-store', signal: ctl ? ctl.signal : undefined }, opts || {})).then(function (r) {
      if (t) clearTimeout(t);
      var ct = (r.headers.get('content-type') || '');
      if (!r.ok || ct.indexOf('json') < 0) throw new Error('no server memory');
      return r.json();
    }, function (e) { if (t) clearTimeout(t); throw e; });
  }
  function syncFromServer() {
    return serverFetch().then(function (d) {
      serverOk = true;
      if (d && d.residents) { mem = mergeDocs(mem, d); saveLocal(); }
      return true;
    }).catch(function () { serverOk = false; return false; });
  }
  function pushToServer() {
    if (serverOk === false) return Promise.resolve(false);
    return serverFetch({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(mem) }).then(function (d) {
      serverOk = true;
      if (d && d.residents) { mem = mergeDocs(mem, d); saveLocal(); }
      return true;
    }).catch(function () { serverOk = false; return false; });
  }
  function changed(id) {
    var t = now();
    mem.updatedAt = t;
    if (id) R(id).updatedAt = t;
    saveLocal();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(pushToServer, 250);
    try { window.dispatchEvent(new CustomEvent('townlearn', { detail: { id: id || null } })); } catch (e) {}
  }

  loadLocal();
  var ready = syncFromServer();
  setInterval(function () { if (document.visibilityState === 'visible') syncFromServer(); }, 20000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') syncFromServer(); });
  window.addEventListener('storage', function (e) { if (e.key === LS_KEY) loadLocal(); });

  function residents() {
    try { if (hooks.residents) return hooks.residents() || []; } catch (e) {}
    return [];
  }
  function allIds() { return residents().map(function (r) { return r.id; }); }
  function resById(id) { return residents().find(function (r) { return r.id === id; }) || null; }
  function resName(id) { var r = resById(id); return r ? r.name : id; }
  function namedIn(text) {
    var tl = ' ' + norm(text) + ' ';
    var out = [];
    residents().forEach(function (r) {
      var n = norm(r.name);
      if (n && tl.indexOf(' ' + n + ' ') >= 0) out.push(r.id);
    });
    return out;
  }
  function saysEveryone(text) { return /\b(everyone|everybody|every one|all of you|you all|y'all|yall|guys|folks)\b/i.test(text); }
  function scopeFor(text) {
    if (saysEveryone(text)) return { ids: allIds(), label: 'everyone', all: true };
    var named = namedIn(text);
    if (named.length) return { ids: [named[0]], label: resName(named[0]) };
    var id = lastJoshuaTarget || (hooks.activeId ? hooks.activeId() : null) || (allIds()[0] || 'ani');
    return { ids: [id], label: resName(id) };
  }

  var CONJURE = [
    ['lantern', /lantern|lamp|\blights?\b/], ['obelisk', /obelisk|crystal|pillar/], ['tuning_fork', /tuning|fork|harmon/],
    ['compass', /compass/], ['prism_ring', /\bring\b|prism/], ['shrine', /shrine|altar/], ['arch', /\barch\b|gate/], ['banner', /banner|flag/]
  ];
  function conjureKindIn(t) {
    for (var i = 0; i < CONJURE.length; i++) if (CONJURE[i][1].test(t)) return CONJURE[i][0];
    return null;
  }
  function parseAction(actionText) {
    var t = norm(actionText);
    var m = t.match(/\b(?:morph|transform|turn|change|shift|shapeshift|become)\s+(?:yourself\s+)?(?:in)?to\s+(?:a |an |the )?([a-z0-9 ]{2,30})/);
    if (m) return { type: 'morph', form: m[1].replace(/\b(please|now)\b/g, '').trim().replace(/\s+/g, '_') };
    if (/\b(conjure|make|create|craft|forge|spawn|summon|build me|put up|raise)\b/.test(t) && !/mini alpha/.test(t)) return { type: 'conjure', kind: conjureKindIn(t) };
    if (/\bmini alpha\b/.test(t)) return { type: 'minialpha' };
    if (/\b(rally|gather)\b/.test(t) || (saysEveryone(t) && /\bcome\b/.test(t))) return { type: 'rally' };
    if (/\b(come|come over|come here|over here|walk over|join me|approach)\b/.test(t)) return { type: 'come' };
    if (/\b(follow|tag along)\b/.test(t)) return { type: 'follow' };
    if (/\b(dance|groove)\b/.test(t)) return { type: 'dance' };
    if (/\b(spin|twirl)\b/.test(t)) return { type: 'spin' };
    if (/\b(jump|hop)\b/.test(t)) return { type: 'jump' };
    if (/\b(go home|heading home|go inside)\b/.test(t)) return { type: 'home' };
    var s = t.match(/\b(?:say|reply|respond|answer)(?: with)?\s+(.+)$/);
    if (s) return { type: 'say', say: clean(s[1], 140) };
    return null;
  }

  var POS_RE = /\b(good call|love that|loved that|keep doing that|keep it up|that was great|that was perfect|well done|nice one|perfect|exactly right|love it|that's great|thats great|great job|nailed it)\b/i;
  var NEG_RE = /\b(bad call|that was bad|didn't like that|did not like that|not like that|don't do that again|dont do that again|wrong answer|that was wrong|terrible)\b/i;
  var SHORT_RE = /\b(too long|be shorter|shorter replies|keep it short|less talking|too wordy|stop rambling|brief replies|short answers)\b/i;
  var LONG_RE = /\b(too short|be longer|more detail|say more|longer replies)\b/i;
  var DIRECT_RE = /\b(be more direct|more direct|get to the point|straight to the point|stop dodging)\b/i;

  function stripScope(s) {
    var t = String(s || '').trim();
    t = t.replace(/^(hey|ok|okay|so|please|yo)[,\s]+/i, '');
    var names = residents().map(function (r) { return r.name; }).concat(['everyone', 'everybody', 'all of you', 'you all', 'guys']);
    if (names.length) {
      var re = new RegExp('^(' + names.map(function (n) { return n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')[,\s]+', 'i');
      t = t.replace(re, '');
    }
    t = t.replace(/[,\s]+(please)$/i, '');
    return t.trim();
  }

  function detectTeaching(raw) {
    var text = String(raw || '').trim();
    var t = stripScope(text);
    var tl = t.toLowerCase();
    var m;
    m = t.match(/^(?:remember[,:]?\s+)?(?:whenever|when|if|every time|each time|next time)\s+(?:i|you hear me)\s+(?:say|says|tell you|ask(?: for)?|mention)\s+["“]?(.+?)["”]?\s*(?:,| then |->|=>)\s*(.+)$/i)
      || t.match(/^(?:remember[,:]?\s+)?(?:whenever|when|if|every time|each time|next time)\s+(?:i|you hear me)\s+(?:say|says|tell you|ask(?: for)?|mention)\s+["“]?([^"”]+?)["”]?\s+(you\s+(?:should\s+)?(?:will\s+)?(?:must\s+)?(?:always\s+)?(?:please\s+)?(?:conjure|make|come|morph|dance|say|do|follow|spin|jump|rally|gather|turn|change|create|craft).*)$/i);
    if (m) return { kind: 'when', trigger: clean(m[1], 60), action: clean(m[2], 140) };
    m = t.match(/^(?:please\s+)?(?:remember|memorize|note that|keep in mind|don't forget|dont forget)(?:\s+that)?[,:]?\s+(.+)$/i);
    if (m) {
      var inner = detectTeaching(m[1]);
      if (inner && inner.kind !== 'remember') return inner;
      return { kind: 'remember', text: clean(m[1], 140) };
    }
    m = t.match(/^(?:from now on|going forward|in the future|next time)[,:]?\s+(.+)$/i);
    if (m) return { kind: 'fromnow', text: clean(m[1], 140) };
    m = t.match(/^(?:please\s+)?always\s+(.+)$/i);
    if (m) return { kind: 'always', text: clean('always ' + m[1], 140) };
    m = t.match(/^(?:please\s+)?(never|stop doing|stop saying|stop)\s+(.+)$/i);
    if (m && !/^(it|that)$/i.test(m[2])) return { kind: 'never', text: clean((/^stop/i.test(m[1]) ? 'stop ' : 'never ') + m[2], 140) };
    m = t.match(/^(?:please\s+)?(?:don't|dont|do not)\s+(.+)$/i);
    if (m && !/^(worry|you think|know|mind)\b/i.test(m[1])) return { kind: 'never', text: clean("don't " + m[1], 140) };
    if (SHORT_RE.test(tl)) return { kind: 'feedback', tone: 'short' };
    if (LONG_RE.test(tl)) return { kind: 'feedback', tone: 'long' };
    if (DIRECT_RE.test(tl)) return { kind: 'feedback', tone: 'direct' };
    if (NEG_RE.test(tl) && tl.length < 60) return { kind: 'feedback', tone: 'down' };
    if (POS_RE.test(tl) && tl.length < 60) return { kind: 'feedback', tone: 'up' };
    return null;
  }

  function upsert(list, kind, entry) {
    var k = keyOf(kind, entry);
    for (var i = 0; i < list.length; i++) {
      if (!list[i].deleted && keyOf(kind, list[i]) === k) {
        list[i].w = (list[i].w || 1) + 1;
        list[i].at = now();
        return list[i];
      }
    }
    list.push(entry);
    var live = list.filter(function (e) { return !e.deleted; });
    if (live.length > CAP) {
      live.sort(function (x, y) { return ((x.w || 1) - (y.w || 1)) || ((x.at || 0) - (y.at || 0)); });
      var drop = live[0];
      list.splice(list.indexOf(drop), 1);
    }
    return entry;
  }
  function addRule(id, rule) {
    rule.at = now(); rule.w = rule.w || 1;
    return upsert(R(id).rules, 'rules', rule);
  }
  function addFact(id, text, pol) {
    var t = clean(text, 100);
    if (!t || t.length < 3) return null;
    return upsert(R(id).facts, 'facts', { text: t, pol: pol || 0, at: now(), w: 1 });
  }
  function bump(obj, k, n) { if (!k) return; obj[k] = Math.max(-5, Math.min(5, (obj[k] || 0) + n)); }

  function teach(text, forcedScope) {
    var d = detectTeaching(text);
    if (!d) return null;
    var scope = forcedScope || scopeFor(text);
    var ids = scope.ids.filter(Boolean);
    if (!ids.length) return null;
    var ack;
    if (d.kind === 'feedback') {
      ids.forEach(function (id) { applyFeedback(id, d.tone, null); changed(id); });
      var msg = { up: 'Glad you liked that. I will keep that style.', down: 'Understood. I will do less of that.', short: 'Got it, I will keep my replies shorter.', long: 'Got it, I will say a bit more.', direct: 'Got it, I will be more direct.' }[d.tone];
      ack = scope.all ? 'Got it, we will remember that.' : msg;
      return { taught: true, scope: scope, detection: d, ack: ack, speakerId: ids[0] };
    }
    var rule;
    if (d.kind === 'when') {
      var act = parseAction(d.action);
      rule = { kind: 'when', trigger: d.trigger, text: d.action, action: act };
      ack = 'Got it. Whenever you say "' + d.trigger + '", ' + (scope.all ? 'we' : 'I') + ' will ' + d.action.replace(/^(you\s+)?(should\s+)?/i, '') + '.';
      if (act && act.type === 'conjure' && act.kind) ids.forEach(function (id) { bump(R(id).styleBias.conjure, act.kind, 1); });
      if (act && act.type === 'morph') ids.forEach(function (id) { bump(R(id).styleBias.museForms, act.form, 1); });
    } else {
      var body = d.text;
      rule = { kind: d.kind, text: body };
      var act2 = parseAction(body);
      if (act2 && (d.kind === 'fromnow' || d.kind === 'always')) rule.action = act2;
      if (d.kind === 'never') {
        var nb = norm(body);
        var k = conjureKindIn(nb);
        if (k && /conjure|make|craft|build|create/.test(nb)) ids.forEach(function (id) { bump(R(id).styleBias.conjure, k, -2); });
        var mf = nb.match(/\b(?:morph|turn|change)\s+(?:in)?to\s+(?:a |an |the )?([a-z ]{2,24})/);
        if (mf) ids.forEach(function (id) { bump(R(id).styleBias.museForms, mf[1].trim().replace(/\s+/g, '_'), -2); });
        if (/\b(come over|approach|follow me|rally|coming over)\b/.test(nb)) ids.forEach(function (id) { R(id).styleBias.eagerness = Math.max(-3, (R(id).styleBias.eagerness || 0) - 1); });
      }
      if (/\b(short|brief|shorter)\b/.test(norm(body)) && /repl|answer|response|talk/.test(norm(body))) ids.forEach(function (id) { R(id).styleBias.lengthPref = 'short'; });
      ack = (scope.all ? 'Got it, we will all remember: ' : 'Got it, I will remember: ') + body + '.';
    }
    ids.forEach(function (id) { addRule(id, JSON.parse(JSON.stringify(rule))); changed(id); });
    pushHistory(ids, rule);
    return { taught: true, scope: scope, detection: d, rule: rule, ack: scrub(ack), speakerId: ids[0] };
  }

  function lastReplyFor(id) {
    var arr = recentReplies[id] || [];
    return arr.length ? arr[arr.length - 1].text : '';
  }
  function applyFeedback(id, tone, replyText) {
    var sb = R(id).styleBias;
    var reply = clean(replyText != null ? replyText : lastReplyFor(id), 90);
    var act = recentAction[id] && now() - recentAction[id].at < 120000 ? recentAction[id] : null;
    if (tone === 'up') {
      sb.up = (sb.up || 0) + 1;
      if (reply) sb.liked = sb.liked.filter(function (x) { return x !== reply; }).concat([reply]).slice(-3);
      if (act && act.kind) { if (act.type === 'morph') bump(sb.museForms, act.kind, 1); else bump(sb.conjure, act.kind, 1); }
    } else if (tone === 'down') {
      sb.down = (sb.down || 0) + 1;
      if (reply) sb.disliked = sb.disliked.filter(function (x) { return x !== reply; }).concat([reply]).slice(-3);
      if (act && act.kind) { if (act.type === 'morph') bump(sb.museForms, act.kind, -1); else bump(sb.conjure, act.kind, -1); }
      if (reply && reply.length > 220 && !sb.lengthPref) sb.brevity = Math.min(3, (sb.brevity || 0) + 1);
    } else if (tone === 'short') { sb.lengthPref = 'short'; sb.brevity = Math.min(3, (sb.brevity || 0) + 1); }
    else if (tone === 'long') { sb.lengthPref = 'long'; sb.brevity = Math.max(-3, (sb.brevity || 0) - 1); }
    else if (tone === 'direct') { sb.direct = Math.min(3, (sb.direct || 0) + 1); }
  }
  function feedback(id, up, replyText) {
    if (!id) return;
    applyFeedback(id, up ? 'up' : 'down', replyText);
    changed(id);
  }

  var FACT_PATTERNS = [
    [/\bmy favou?rite ([a-z ]{2,30}?) (?:is|are) ([a-z0-9' ]{2,50})/i, function (m) { return ["Joshua's favorite " + m[1].trim() + ' is ' + m[2].trim(), 1]; }],
    [/\bi (?:really |absolutely )?(?:like|love|enjoy) ([a-z0-9' ]{2,60})/i, function (m) { return ['Joshua likes ' + m[1].trim(), 1]; }],
    [/\bi (?:really |absolutely )?(?:hate|dislike|don't like|dont like|do not like|can't stand|cant stand) ([a-z0-9' ]{2,60})/i, function (m) { return ['Joshua dislikes ' + m[1].trim(), -1]; }],
    [/\bi prefer ([a-z0-9' ]{2,60})/i, function (m) { return ['Joshua prefers ' + m[1].trim(), 1]; }],
    [/\b(?:call me|my name is) ([a-z0-9' ]{2,30})/i, function (m) { return ['Joshua likes to be called ' + m[1].trim(), 1]; }],
    [/\bi(?:'m| am) (?:a |an )?([a-z' ]{3,50})/i, function (m) { return /^(going|gonna|just|here|not|so|really|very|back|done|tired|looking|trying|thinking|sure|glad|happy to)\b/i.test(m[1]) ? null : ['Joshua is ' + m[1].trim(), 0]; }],
    [/\bi (?:work|worked) (?:as|at|in) ([a-z0-9' ]{2,50})/i, function (m) { return ['Joshua ' + m[0].toLowerCase().replace(/^i /, ''), 0]; }]
  ];
  function trimFactTail(s) {
    return String(s).replace(/\b(and|but|so|because|though|although|right|today|tonight)\b.*$/i, '').trim();
  }
  function extractFacts(id, text) {
    if (!id) return [];
    var t = String(text || '').trim();
    if (t.length < 6 || t.length > 240 || /\?$/.test(t)) return [];
    var got = [];
    for (var i = 0; i < FACT_PATTERNS.length; i++) {
      var m = t.match(FACT_PATTERNS[i][0]);
      if (!m) continue;
      var f = FACT_PATTERNS[i][1](m);
      if (!f) continue;
      var ft = trimFactTail(f[0]);
      if (ft.split(' ').length < 3) continue;
      addFact(id, ft, f[1]);
      got.push(ft);
      var k = conjureKindIn(norm(ft));
      if (k && /conjure|lantern|obelisk|compass|shrine|banner|arch|prism|fork/.test(norm(ft))) bump(R(id).styleBias.conjure, k, f[1] >= 0 ? 1 : -1);
      break;
    }
    if (got.length) changed(id);
    return got;
  }

  function rank(list) {
    return list.filter(function (e) { return !e.deleted; }).sort(function (x, y) { return ((y.w || 1) - (x.w || 1)) || ((y.at || 0) - (x.at || 0)); });
  }
  function ruleLine(e) {
    if (e.kind === 'when' && e.trigger) return 'When Joshua says "' + e.trigger + '": ' + e.text;
    return e.text;
  }
  function promptFor(id) {
    if (!id || !mem.residents[id]) return '';
    var r = R(id);
    var parts = [];
    var rules = rank(r.rules).slice(0, 8);
    var facts = rank(r.facts).slice(0, 6);
    if (rules.length) parts.push('Things Joshua taught you (follow these): ' + rules.map(ruleLine).join(' | ') + '.');
    if (facts.length) parts.push('What you know about Joshua: ' + facts.map(function (f) { return f.text; }).join(' | ') + '.');
    var sb = r.styleBias, st = [];
    if (sb.lengthPref === 'short' || sb.brevity > 0) st.push('keep replies short (1 sentence)');
    if (sb.lengthPref === 'long') st.push('give fuller replies');
    if (sb.direct > 0) st.push('be direct');
    if (sb.vibe) st.push(({ cheerful: 'be cheerful and upbeat', serious: 'be serious and focused', calm: 'be calm and gentle', hyped: 'be energetic and hyped', focused: 'be locked in and focused' })[sb.vibe] || ('mood: ' + sb.vibe));
    if (sb.liked && sb.liked.length) st.push('Joshua liked replies like: ' + sb.liked.slice(-2).map(function (x) { return '"' + x + '"'; }).join(' '));
    if (sb.disliked && sb.disliked.length) st.push('avoid replies like: ' + sb.disliked.slice(-2).map(function (x) { return '"' + x + '"'; }).join(' '));
    var pc = Object.keys(sb.conjure || {}).filter(function (k) { return sb.conjure[k] > 0; });
    var ac = Object.keys(sb.conjure || {}).filter(function (k) { return sb.conjure[k] < 0; });
    if (pc.length) st.push('Joshua likes when you conjure: ' + pc.map(function (k) { return k.replace('_', ' '); }).join(', '));
    if (ac.length) st.push('avoid conjuring: ' + ac.map(function (k) { return k.replace('_', ' '); }).join(', '));
    if (id === 'muse') {
      var pf = Object.keys(sb.museForms || {}).filter(function (k) { return sb.museForms[k] > 0; });
      var af = Object.keys(sb.museForms || {}).filter(function (k) { return sb.museForms[k] < 0; });
      if (pf.length) st.push('Joshua likes your forms: ' + pf.map(function (k) { return k.replace(/_/g, ' '); }).join(', '));
      if (af.length) st.push('avoid these forms: ' + af.map(function (k) { return k.replace(/_/g, ' '); }).join(', '));
    }
    if (st.length) parts.push("Style notes from Joshua's feedback: " + st.join('; ') + '.');
    if (!parts.length) return '';
    return scrub('LEARNED FROM JOSHUA (your own memory): ' + parts.join(' '));
  }
  function wantsShort(id) {
    if (!id || !mem.residents[id]) return false;
    var sb = R(id).styleBias;
    return sb.lengthPref === 'short' || (sb.brevity || 0) > 0;
  }

  function matchTrigger(id, text) {
    var r = mem.residents[id];
    if (!r) return null;
    var t = ' ' + norm(text) + ' ';
    var rules = rank(r.rules).filter(function (e) { return !e.deleted && e.kind === 'when' && e.trigger; });
    for (var i = 0; i < rules.length; i++) {
      var trig = norm(rules[i].trigger);
      if (trig && t.indexOf(' ' + trig + ' ') >= 0) return rules[i];
    }
    return null;
  }

  function biasConjure(id, kinds, fallback) {
    if (!id || !mem.residents[id] || !kinds || !kinds.length) return fallback;
    var c = R(id).styleBias.conjure || {};
    var ok = kinds.filter(function (k) { return (c[k] || 0) >= 0; });
    if (!ok.length) ok = kinds.slice();
    var liked = ok.filter(function (k) { return (c[k] || 0) > 0; });
    if (liked.length && Math.random() < 0.75) return liked[Math.floor(Math.random() * liked.length)];
    if (ok.length !== kinds.length) return ok[Math.floor(Math.random() * ok.length)];
    return fallback;
  }
  function biasMuseForm(forms, fallback) {
    if (!mem.residents['muse'] || !forms || !forms.length) return fallback;
    var c = R('muse').styleBias.museForms || {};
    var ok = forms.filter(function (k) { return (c[k] || 0) >= 0; });
    if (!ok.length) ok = forms.slice();
    var liked = ok.filter(function (k) { return (c[k] || 0) > 0; });
    if (liked.length && Math.random() < 0.7) return liked[Math.floor(Math.random() * liked.length)];
    if (ok.length !== forms.length) return ok[Math.floor(Math.random() * ok.length)];
    return fallback;
  }
  function eagerness(id) {
    if (!id || !mem.residents[id]) return 0;
    return R(id).styleBias.eagerness || 0;
  }

  function reset(id) {
    var ids = id ? [id] : Object.keys(mem.residents);
    ids.forEach(function (x) {
      var r = R(x);
      r.rules = []; r.facts = []; r.styleBias = blankResident().styleBias; r.resetAt = now(); r.updatedAt = now();
    });
    mem.updatedAt = now();
    saveLocal();
    return pushToServer();
  }


  // ---------- command aliases (learned phrasings) + rule history (for forget) ----------
  if (!Array.isArray(mem.aliases)) mem.aliases = [];
  function aliasLookup(text) {
    var t = norm(text);
    if (!t) return null;
    var list = (mem.aliases || []).filter(function (e) { return !e.deleted; });
    for (var i = 0; i < list.length; i++) if (norm(list[i].phrase) === t) return list[i];
    return null;
  }
  function addAlias(phrase, intent, arg) {
    var p = clean(phrase, 80);
    if (!p || !intent) return;
    if (!Array.isArray(mem.aliases)) mem.aliases = [];
    var k = norm(p);
    var ex = mem.aliases.find(function (e) { return norm(e.phrase) === k; });
    if (ex) { ex.intent = intent; ex.arg = arg || null; ex.w = (ex.w || 1) + 1; ex.at = now(); ex.deleted = false; }
    else mem.aliases.push({ phrase: p, intent: intent, arg: arg || null, w: 1, at: now() });
    var live = mem.aliases.filter(function (e) { return !e.deleted; });
    if (live.length > 40) { live.sort(function (x, y) { return (x.at || 0) - (y.at || 0); }); mem.aliases.splice(mem.aliases.indexOf(live[0]), 1); }
    changed(null);
  }
  var ruleHistory = [];
  function pushHistory(ids, rule) { ruleHistory.push({ ids: ids.slice(), key: keyOf('rules', rule), at: now() }); if (ruleHistory.length > 30) ruleHistory.shift(); }
  function forgetLast(ids) {
    ids = (ids || []).filter(Boolean);
    var removed = [];
    for (var h = ruleHistory.length - 1; h >= 0 && !removed.length; h--) {
      var ent = ruleHistory[h];
      var overlap = ent.ids.filter(function (x) { return ids.indexOf(x) >= 0; });
      if (!overlap.length) continue;
      overlap.forEach(function (id) {
        var r = R(id);
        r.rules.forEach(function (e) { if (!e.deleted && keyOf('rules', e) === ent.key) { e.deleted = true; e.deletedAt = now(); removed.push({ id: id, text: e.trigger ? ('when you say "' + e.trigger + '": ' + e.text) : e.text }); } });
        if (removed.length) r.updatedAt = now();
      });
      if (removed.length) ruleHistory.splice(h, 1);
    }
    if (!removed.length) {
      var best = null;
      ids.forEach(function (id) {
        R(id).rules.forEach(function (e) { if (!e.deleted && (!best || (e.at || 0) > (best.e.at || 0))) best = { id: id, e: e }; });
      });
      if (best) { best.e.deleted = true; best.e.deletedAt = now(); R(best.id).updatedAt = now(); removed.push({ id: best.id, text: best.e.trigger ? ('when you say "' + best.e.trigger + '": ' + best.e.text) : best.e.text }); }
    }
    if (removed.length) { mem.updatedAt = now(); saveLocal(); clearTimeout(saveTimer); saveTimer = setTimeout(pushToServer, 250); }
    return removed;
  }
  function summaryFor(id) {
    var r = mem.residents[id] ? R(id) : blankResident();
    var rules = rank(r.rules).slice(0, 3).map(ruleLine);
    var facts = rank(r.facts).slice(0, 2).map(function (f) { return f.text; });
    var sb = r.styleBias, bits = [];
    if (rules.length) bits.push('You taught me: ' + rules.join('; ') + '.');
    if (facts.length) bits.push('I remember ' + facts.join(', and ') + '.');
    if (sb.lengthPref === 'short') bits.push('I keep my replies short for you.');
    if (sb.vibe) bits.push('My vibe is set to ' + sb.vibe + '.');
    if ((sb.up || 0) + (sb.down || 0) > 0) bits.push('You gave me ' + (sb.up || 0) + ' thumbs up and ' + (sb.down || 0) + ' thumbs down.');
    if (!bits.length) return 'Nothing learned yet. Tell me something like "remember ..." or "whenever I say ..." and I will keep it.';
    return scrub(bits.join(' '));
  }
  function setVibe(id, vibe) { if (!id) return; R(id).styleBias.vibe = vibe; changed(id); }
  function getVibe(id) { return (id && mem.residents[id]) ? (R(id).styleBias.vibe || null) : null; }

  window.TownLearn = {
    version: VERSION,
    ready: function () { return ready; },
    setHooks: function (h) { hooks = Object.assign(hooks, h || {}); },
    data: function () { return JSON.parse(JSON.stringify(mem)); },
    resident: function (id) { return JSON.parse(JSON.stringify(R(id))); },
    serverOk: function () { return serverOk; },
    sync: syncFromServer,
    detectTeaching: detectTeaching,
    teach: teach,
    scopeFor: scopeFor,
    feedback: feedback,
    extractFacts: extractFacts,
    promptFor: promptFor,
    wantsShort: wantsShort,
    matchTrigger: matchTrigger,
    biasConjure: biasConjure,
    biasMuseForm: biasMuseForm,
    eagerness: eagerness,
    reset: reset,
    aliasLookup: aliasLookup,
    addAlias: addAlias,
    pushHistory: pushHistory,
    forgetLast: forgetLast,
    summaryFor: summaryFor,
    setVibe: setVibe,
    getVibe: getVibe,
    aliases: function () { return (mem.aliases || []).slice(); },
    setLastTarget: function (id) { if (id) lastJoshuaTarget = id; },
    lastTarget: function () { return lastJoshuaTarget; },
    noteReply: function (id, text) {
      if (!id || !text) return;
      var a = recentReplies[id] = recentReplies[id] || [];
      a.push({ text: String(text), at: now() });
      if (a.length > 4) a.shift();
    },
    noteAction: function (id, type, kind, label) { if (id) recentAction[id] = { type: type, kind: kind, label: label, at: now() }; }
  };
})();
