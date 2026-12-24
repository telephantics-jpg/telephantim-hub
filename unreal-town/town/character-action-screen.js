/* Gilded Steel Town v5b — Character Action Screens.
   Walk near a resident, press E (PC) or tap the Talk button (mobile / touch), or click their floating
   name tag, to open their own in-character action + chat screen. Loaded by town-hud.js (?v=5b).
   Cadu & Nir are Sprites. Palette: navy / steel / gunmetal / gold / silver / ember / ice / deep red. */
(function () {
  if (window.__townActionScreen) return;
  window.__townActionScreen = true;
  const api = window.__townHudApi;
  if (!api) { console.warn('Character Action Screen: town HUD API missing'); return; }

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  if (isTouch) document.documentElement.classList.add('cas-touch');

  const ROLES = {
    ani: 'Sanctuary Keeper · warm host of the plaza',
    lyra: 'Observatory Cartographer · geometry sketcher',
    sera: 'Pavilion Host · Council TV & music',
    vex: 'Master Builder · Workshop Estate',
    cadu: 'Gold Sprite · official lookout scout',
    nir: 'Ice-Steel Sprite · keeper of quiet notes'
  };
  const CRAFT = {
    ani: ['Tell me about your craft', 'What makes Sanctuary Hall feel like home to you?'],
    lyra: ['Tell me about your craft', 'What are you charting from the Observatory lately?'],
    sera: ['Tell me about your craft', 'What are you working on in the Music Pavilion?'],
    vex: ['Tell me about your craft', 'How did you frame all the open doorways so cleanly?'],
    cadu: ['Tell me about Sprite scouting', 'What lookout post did you claim today?'],
    nir: ['Tell me about Sprite gliding', 'What have you been quietly noting around the Spire?']
  };
  const STARTERS = {
    ani: ['What is your favorite spot in town?', 'Any ideas for the courtyard tonight?'],
    lyra: ['Got a wild idea to share?', 'What does the twilight sky look like from your balcony?'],
    sera: ['Got a fresh bassline for us?', 'What should we play on the Council TV?'],
    vex: ['What should we build next?', 'Teach me a builder trick.'],
    cadu: ['Want to scout the plaza with me?', 'Show me your best Sprite glide.'],
    nir: ['Want to glide along with me?', 'What do you think of Cadu\'s latest lookout post?']
  };

  // ---- Per-resident 1:1 conversation logs ----
  const logs = {};        // id -> [{ who: 'you'|'them'|'sys', text }]
  const greeted = {};     // id -> true once a greeting seeded this session
  let openId = null;
  let pendingFor = null;  // resident id we are waiting on a reply from
  let lastTargetId = null;

  const logFor = (id) => (logs[id] = logs[id] || []);
  function pushLog(id, who, text) {
    if (!id || !text) return;
    const L = logFor(id);
    L.push({ who, text: String(text) });
    while (L.length > 80) L.shift();
    if (openId === id) renderLog();
  }

  // Mirror the HUD's resident speech into the matching 1:1 log
  const prevSay = api.onResidentSay;
  api.onResidentSay = (res, text) => {
    try { if (typeof prevSay === 'function') prevSay(res, text); } catch (e) {}
    if (!res) return;
    pushLog(res.id, 'them', text);
    if (pendingFor === res.id) { pendingFor = null; setTyping(false); }
  };

  // ---- Prompt pill ----
  const prompt = document.createElement('button');
  prompt.id = 'casPrompt';
  prompt.type = 'button';
  prompt.hidden = true;
  prompt.setAttribute('aria-label', 'Talk to resident');
  prompt.innerHTML = '<span class="cas-key">E</span>' +
    '<svg class="cas-ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="#FFD98A" d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><circle cx="8" cy="10.5" r="1.4" fill="#1A2338"/><circle cx="12" cy="10.5" r="1.4" fill="#1A2338"/><circle cx="16" cy="10.5" r="1.4" fill="#1A2338"/></svg>' +
    '<span class="cas-dot"></span><span class="cas-label">Talk to Ani</span><span class="cas-near"></span><span class="cas-sprite" hidden>SPRITE</span>';
  document.body.appendChild(prompt);

  // ---- Action screen ----
  const rootEl = document.createElement('div');
  rootEl.id = 'casRoot';
  rootEl.hidden = true;
  rootEl.innerHTML =
    '<div class="cas-veil" data-cas-close="1"></div>' +
    '<div id="casPanel" role="dialog" aria-modal="true" aria-label="Character Action Screen">' +
      '<div class="cas-hd">' +
        '<div class="cas-crest" id="casCrest"><img id="casSigil" alt=""><span class="cas-crest-letter" id="casLetter"></span></div>' +
        '<div class="cas-id">' +
          '<div class="cas-name-row"><span class="cas-name" id="casName">Ani</span><span class="cas-badge" id="casSprite" hidden>SPRITE</span><span class="cas-mood" id="casMood">calm</span></div>' +
          '<div class="cas-role" id="casRole"></div>' +
        '</div>' +
        '<button class="cas-close" id="casClose" type="button" title="Close (Esc)" aria-label="Close">\u00d7</button>' +
      '</div>' +
      '<div class="cas-switch" id="casSwitch"></div>' +
      '<div class="cas-actions" id="casActions"></div>' +
      '<div class="cas-shelf" id="casShelfRow" hidden><input id="casShelfInput" type="text" maxlength="100" placeholder="Leave a note or gift on the shelf..."><button class="cas-chip cas-chip--gold" id="casShelfSave" type="button">Place</button></div>' +
      '<div class="cas-log" id="casLog"></div>' +
      '<div class="cas-input-row">' +
        '<input id="casInput" type="text" maxlength="220" autocomplete="off" enterkeyhint="send" placeholder="Say something...">' +
        '<button class="cas-send" id="casSend" type="button">Send</button>' +
      '</div>' +
      '<div class="cas-foot"><span id="casFootHint">Esc closes · E closes too</span><button class="cas-chip" id="casReturn" type="button">Return to Town</button></div>' +
    '</div>';
  document.body.appendChild(rootEl);
  const $ = (s) => rootEl.querySelector(s);
  if (isTouch) $('#casFootHint').textContent = 'Tap Close or Return to Town when you are done';

  const isOpen = () => !rootEl.hidden;

  // ---- Targeting: nearest resident within reach, else Attention, else nearest overall ----
  function residentDist(r, st) {
    if (!st || !Array.isArray(st.p)) return null;
    const all = [].concat(Array.isArray(st.beings) ? st.beings : [], Array.isArray(st.sprites) ? st.sprites : []);
    const e = all.find((x) => x && x.id === r.id);
    if (!e || !Array.isArray(e.at)) return null;
    return Math.hypot(e.at[0] - st.p[0], e.at[1] - st.p[1], (e.at[2] - st.p[2]) * 0.5);
  }
  // v12j: E picks whoever is directly in front of the player (forward cone from pyaw), nearest only as fallback
  function frontTarget(list, st) {
    if (!st || !Array.isArray(st.p) || typeof st.pyaw !== 'number') return null;
    const yaw = st.pyaw * Math.PI / 180;
    const fx = Math.cos(yaw), fy = Math.sin(yaw);
    let best = null, bestScore = -Infinity;
    const all = [].concat(Array.isArray(st.beings) ? st.beings : [], Array.isArray(st.sprites) ? st.sprites : []);
    for (const r of list) {
      const e = all.find((x) => x && x.id === r.id);
      if (!e || !Array.isArray(e.at)) continue;
      const dx = e.at[0] - st.p[0], dy = e.at[1] - st.p[1];
      const d = Math.hypot(dx, dy);
      if (d < 1 || d > 1400) continue;
      const cos = (dx * fx + dy * fy) / d;
      if (cos < 0.45) continue;
      const score = cos * 2 - d / 1400;
      if (score > bestScore) { bestScore = score; best = { res: r, dist: d, near: d <= 650, front: true, cos: +cos.toFixed(2) }; }
    }
    return best;
  }
  function currentTarget() {
    const list = api.residents();
    const st = api.getState();
    const front = frontTarget(list, st);
    window.__townFrontTarget = front ? { id: front.res.id, dist: Math.round(front.dist), cos: front.cos } : null;
    if (front) return front;
    let nearest = null, nd = Infinity;
    for (const r of list) {
      const d = residentDist(r, st);
      if (d != null && d < nd) { nd = d; nearest = r; }
    }
    if (nearest && nd <= 650) return { res: nearest, dist: nd, near: true };
    const attn = api.getActive();
    if (attn) return { res: attn, dist: residentDist(attn, st), near: false };
    return { res: nearest || list[0], dist: nd, near: false };
  }

  function updatePrompt() {
    if (isOpen()) { prompt.hidden = true; return; }
    const t = currentTarget();
    if (!t || !t.res) { prompt.hidden = true; return; }
    lastTargetId = t.res.id;
    prompt.hidden = false;
    prompt.querySelector('.cas-label').textContent = 'Talk to ' + t.res.name;
    prompt.querySelector('.cas-dot').style.background = t.res.color || '#E8A23C';
    prompt.querySelector('.cas-sprite').hidden = !t.res.isSprite;
    const nearEl = prompt.querySelector('.cas-near');
    nearEl.textContent = (t.near && t.dist != null) ? ('· ' + Math.max(1, Math.round(t.dist / 100)) + ' m') : '';
    prompt.dataset.target = t.res.id;
  }
  setInterval(updatePrompt, 250);

  // ---- Rendering ----
  function moodOf(r) {
    let mood = String(r.moodClass || 'mood-gold').replace('mood-', '');
    const mc = api.getMiniCap && api.getMiniCap();
    if (mc && typeof mc.getResidentState === 'function') {
      try { const ms = mc.getResidentState(r.id); if (ms && ms.mood) mood = ms.mood; } catch (e) {}
    }
    const named = { gold: 'happy', steel: 'calm', ember: 'excited', deepred: 'fired up', red: 'fired up' };
    return named[String(mood).toLowerCase()] || mood;
  }

  function renderHeader(r) {
    $('#casPanel').style.setProperty('--cas-accent', r.color || '#E8A23C');
    $('#casName').textContent = r.name;
    $('#casSprite').hidden = !r.isSprite;
    $('#casMood').textContent = moodOf(r);
    $('#casRole').innerHTML = esc(ROLES[r.id] || (r.isSprite ? 'Sprite of Gilded Steel Town' : 'Resident of Gilded Steel Town')) + ' · <b>' + esc(r.home || 'Gilded Steel Town') + '</b>' + (r.statusLabel ? ' · ' + esc(r.statusLabel) : '');
    const crest = $('#casCrest');
    const img = $('#casSigil');
    crest.classList.remove('no-img');
    img.onerror = () => crest.classList.add('no-img');
    img.src = api.base + 'sigils/' + (r.sigil || 'sigil_calm_steel.png');
    $('#casLetter').textContent = (r.name || '?').slice(0, 1);
    $('#casInput').placeholder = 'Talk to ' + r.name + '...';
  }

  function renderSwitch(r) {
    $('#casSwitch').innerHTML = api.residents().map((x) =>
      '<button class="cas-pill' + (x.id === r.id ? ' is-active' : '') + '" type="button" data-cas-switch="' + esc(x.id) + '">' +
        '<span class="cas-dot" style="background:' + esc(x.color || '#E8A23C') + '"></span>' + esc(x.name) +
        (x.isSprite ? '<small>SPRITE</small>' : '') +
      '</button>').join('');
  }

  function renderActions(r) {
    const craft = CRAFT[r.id] || ['Tell me about your craft', 'What have you been up to lately?'];
    const starters = STARTERS[r.id] || ['What is on your mind tonight?', 'Any ideas for the courtyard?'];
    $('#casActions').innerHTML =
      '<button class="cas-chip cas-chip--gold" type="button" data-cas-act="craft">' + esc(craft[0]) + '</button>' +
      '<button class="cas-chip cas-chip--ember" type="button" data-cas-act="cobuild">Co-Build together</button>' +
      '<button class="cas-chip" type="button" data-cas-act="journal">Check Journal</button>' +
      '<button class="cas-chip" type="button" data-cas-act="shelf">Shelf</button>' +
      '<button class="cas-chip" type="button" data-cas-act="mood">Mood Check</button>' +
      '<button class="cas-chip" type="button" data-cas-act="come">Come over</button>' +
      '<button class="cas-chip" type="button" data-cas-act="follow">Follow me</button>' +
      '<button class="cas-chip" type="button" data-cas-act="dance">Dance</button>' +
      '<button class="cas-chip" type="button" data-cas-act="sculpt">Mini Alpha Sculpt</button>' +
      '<button class="cas-chip" type="button" data-cas-say="' + esc(craft[1]) + '">' + esc(craft[1]) + '</button>' +
      starters.map((s) => '<button class="cas-chip" type="button" data-cas-say="' + esc(s) + '">' + esc(s) + '</button>').join('');
  }

  function renderLog() {
    const r = api.getRes(openId);
    const el = $('#casLog');
    const L = logFor(openId);
    el.innerHTML = L.map((m) => {
      if (m.who === 'sys') return '<div class="cas-msg cas-msg--sys">' + esc(m.text) + '</div>';
      const who = m.who === 'you' ? 'You' : (r.name + (r.isSprite ? ' · Sprite' : ''));
      return '<div class="cas-msg ' + (m.who === 'you' ? 'cas-msg--you' : 'cas-msg--them') + '"><span class="cas-who">' + esc(who) + '</span>' + esc(m.text) + '</div>';
    }).join('') + '<div class="cas-typing" id="casTyping" hidden></div>';
    if (pendingFor === openId) setTyping(true);
    el.scrollTop = el.scrollHeight;
  }
  function setTyping(on) {
    const t = $('#casTyping');
    if (!t) return;
    const r = api.getRes(openId);
    t.textContent = r.name + ' is thinking it over...';
    t.hidden = !on;
    if (on) $('#casLog').scrollTop = $('#casLog').scrollHeight;
  }

  function renderAll() {
    const r = api.getRes(openId);
    renderHeader(r);
    renderSwitch(r);
    renderActions(r);
    $('#casShelfRow').hidden = true;
    renderLog();
  }

  // ---- Open / close ----
  const releaseLock = () => { try { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); } catch (e) {} };

  function open(id) {
    const list = api.residents();
    let r = list.find((x) => x.id === id) || null;
    if (!r) { const t = currentTarget(); r = t && t.res; }
    if (!r) return;
    api.unlockSpeech();
    releaseLock();
    openId = r.id;
    api.selectResident(r.id);
    rootEl.hidden = false;
    prompt.hidden = true;
    document.documentElement.classList.add('cas-open');
    if (!greeted[r.id] || !logFor(r.id).length) {
      greeted[r.id] = true;
      const g = api.pickFresh(r.greetings && r.greetings.length ? r.greetings : ['Good seeing you in the plaza.']);
      pendingFor = r.id;
      api.sayLine(r, g, { interrupt: true, delayMs: 380 });
    }
    renderAll();
    api.playSfx('talkOn', 0.6);
    if (!isTouch) setTimeout(() => { try { $('#casInput').focus({ preventScroll: true }); } catch (e) { $('#casInput').focus(); } }, 60);
  }

  function switchTo(id) {
    if (!isOpen() || id === openId) return;
    open(id);
  }

  function close() {
    if (!isOpen()) return;
    rootEl.hidden = true;
    openId = null;
    pendingFor = null;
    document.documentElement.classList.remove('cas-open');
    try { $('#casInput').blur(); } catch (e) {}
    api.playSfx('talkOff', 0.5);
    updatePrompt();
    try { const c = document.getElementById('canvas') || document.querySelector('canvas'); if (c && !isTouch) c.focus({ preventScroll: true }); } catch (e) {}
  }

  // ---- Talking ----
  function sendText(text) {
    const t = String(text || '').trim();
    if (!t || !openId) return;
    const r = api.getRes(openId);
    // v12: per-resident learning + 15-command router (scoped to this character)
    if (typeof window.__townRouteUtterance === 'function' && !/^__routed/.test(t)) {
      window.__townRouteUtterance(t, r.id).then((consumed) => {
        if (consumed) { api.unlockSpeech(); pushLog(r.id, 'you', t); api.appendChatLog('You', t, '#FFD98A'); }
        else sendTextCore(t);
      }).catch(() => sendTextCore(t));
      return;
    }
    sendTextCore(t);
  }
  function sendTextCore(text) {
    const t = String(text || '').trim();
    if (!t || !openId) return;
    const r = api.getRes(openId);
    api.unlockSpeech();
    pushLog(r.id, 'you', t);
    api.appendChatLog('You', t, '#FFD98A');
    const reply = api.buildWittyReply(r, t);
    if (reply) {
      pendingFor = r.id;
      setTyping(true);
      const isAction = /\b(come|over here|follow|dance|spin|jump|home|inside|house|sit|sculpt|mini alpha|build)\b/i.test(t);
      if (!isAction && typeof api.aiPlayerReply === 'function') {
        api.aiPlayerReply(r, t).then((ai) => { api.sayLine(r, ai || reply, { interrupt: true }); }).catch(() => api.sayLine(r, reply, { interrupt: true }));
      } else {
        api.sayLine(r, reply, { interrupt: true });
      }
    } else {
      // Action replies (Mini Alpha) arrive through sayLine inside the pipeline
      pendingFor = r.id;
      setTyping(true);
    }
    setTimeout(() => { if (pendingFor === r.id) { pendingFor = null; setTyping(false); } }, 6000);
  }

  function quickAction(act) {
    if (!openId) return;
    const r = api.getRes(openId);
    api.unlockSpeech();
    if (act === 'craft') {
      const craft = CRAFT[r.id] || ['Tell me about your craft', 'What have you been up to lately?'];
      sendText(craft[0]);
    } else if (act === 'cobuild') {
      pushLog(r.id, 'you', 'Want to Co-Build together?');
      api.triggerCoBuild(r);
    } else if (act === 'journal') {
      pushLog(r.id, 'you', 'Can I check your journal?');
      const mc = api.getMiniCap && api.getMiniCap();
      const entry = (mc && typeof mc.getJournalSummary === 'function')
        ? mc.getJournalSummary(r.id)
        : pickJournal(r);
      pendingFor = r.id; setTyping(true);
      api.sayLine(r, entry, { interrupt: true, delayMs: 420 });
    } else if (act === 'shelf') {
      const row = $('#casShelfRow');
      row.hidden = !row.hidden;
      const mc = api.getMiniCap && api.getMiniCap();
      let items = [];
      if (mc && typeof mc.getResidentState === 'function') {
        try { const ms = mc.getResidentState(r.id); if (ms && Array.isArray(ms.shelf)) items = ms.shelf.slice(-4).map((x) => typeof x === 'string' ? x : (x.item || x.text || '')).filter(Boolean); } catch (e) {}
      }
      if (!row.hidden) {
        pushLog(r.id, 'sys', items.length ? (r.name + "'s shelf: " + items.join(' · ')) : (r.name + "'s shelf has room for a note or gift — type one below and press Place."));
        if (!isTouch) $('#casShelfInput').focus();
      }
    } else if (act === 'mood') {
      pushLog(r.id, 'you', 'How are you feeling right now?');
      const mood = moodOf(r);
      const line = api.pickFresh([
        'Feeling ' + mood + ' and easy tonight — the courtyard glow helps a lot.',
        'Honestly ' + mood + '. Good company and open doorways will do that.',
        'I would call it ' + mood + ', with a little extra spark from the plaza lights.'
      ]);
      pendingFor = r.id; setTyping(true);
      api.sayLine(r, line, { interrupt: true, delayMs: 420 });
    } else if (act === 'sculpt') {
      pushLog(r.id, 'you', 'Spin up Mini Alpha and sculpt something?');
      pendingFor = r.id; setTyping(true);
      api.runMiniAlpha(r, 'action-screen');
    } else if (act === 'come' || act === 'follow' || act === 'dance') {
      sendText(act === 'come' ? 'Come over here' : act === 'follow' ? 'Follow me' : 'Dance with me');
    }
  }

  function pickJournal(r) {
    const bits = {
      ani: 'Journal note: kept the Sanctuary Hall lanterns warm and the doorway wide open for anyone wandering by.',
      lyra: 'Journal note: sketched three new arcs from the Observatory balcony and watched the Sprite orbits line up.',
      sera: 'Journal note: tuned the Pavilion acoustics and queued Into the Wind on the Council TV.',
      vex: 'Journal note: checked every entrance threshold — all level, all open, all ready for company.',
      cadu: 'Sprite log: inspected every open doorway breeze and nominated one more porch rail as a lookout.',
      nir: 'Sprite log: approved Cadu\'s lookout post, purely for the comedy, and enjoyed the quiet twilight.'
    };
    return bits[r.id] || ('Journal note: ' + (r.memory || 'roamed the plaza and enjoyed the twilight.'));
  }

  function saveShelf() {
    const inp = $('#casShelfInput');
    const val = (inp && inp.value || '').trim();
    if (!val || !openId) return;
    const r = api.getRes(openId);
    const mc = api.getMiniCap && api.getMiniCap();
    if (mc && typeof mc.addShelfItem === 'function') { try { mc.addShelfItem(r.id, val); } catch (e) {} }
    inp.value = '';
    $('#casShelfRow').hidden = true;
    pushLog(r.id, 'you', 'Left "' + val + '" on your shelf.');
    pendingFor = r.id; setTyping(true);
    api.sayLine(r, 'Tucked "' + val + '" right onto my shelf — appreciate that.', { interrupt: true, delayMs: 380 });
  }

  // ---- Events ----
  prompt.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); open(prompt.dataset.target || lastTargetId); });
  prompt.addEventListener('pointerdown', (e) => { e.stopPropagation(); releaseLock(); });

  $('#casClose').addEventListener('click', close);
  $('#casReturn').addEventListener('click', close);
  rootEl.querySelector('.cas-veil').addEventListener('click', close);

  $('#casSwitch').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cas-switch]');
    if (b) switchTo(b.dataset.casSwitch);
  });
  $('#casActions').addEventListener('click', (e) => {
    const a = e.target.closest('[data-cas-act]');
    if (a) { quickAction(a.dataset.casAct); return; }
    const s = e.target.closest('[data-cas-say]');
    if (s) sendText(s.dataset.casSay);
  });
  $('#casShelfSave').addEventListener('click', saveShelf);

  const doSend = () => { const i = $('#casInput'); sendText(i.value); i.value = ''; if (!isTouch) i.focus(); };
  $('#casSend').addEventListener('click', doSend);

  // Keep typing keys inside the action screen so WASD / E / B / T never reach the game or HUD hotkeys
  ['keydown', 'keyup', 'keypress'].forEach((type) => {
    rootEl.addEventListener(type, (e) => {
      e.stopPropagation();
      if (type !== 'keydown') return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.target && e.target.id === 'casInput' && e.key === 'Enter') { e.preventDefault(); doSend(); }
      if (e.target && e.target.id === 'casShelfInput' && e.key === 'Enter') { e.preventDefault(); saveShelf(); }
    }, false);
  });
  rootEl.addEventListener('pointerdown', (e) => { releaseLock(); }, true);

  const MOVE_KEYS = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'shift', 'e', 'q', 'b', 't', 'r', 'f']);
  window.addEventListener('keydown', (e) => {
    const tgt = e.target;
    const typing = tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.tagName === 'SELECT' || tgt.isContentEditable);
    if (isOpen()) {
      const k = String(e.key || '').toLowerCase();
      if (k === 'escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
      if (!typing && MOVE_KEYS.has(k)) { e.preventDefault(); e.stopImmediatePropagation(); }
      return;
    }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (String(e.key || '').toLowerCase() === 'e' || e.code === 'KeyE') {
      if (prompt.hidden && !lastTargetId) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat) open(prompt.dataset.target || lastTargetId);
    }
  }, true);
  // Swallow key-up of movement keys while open as well (engine tracks held keys)
  window.addEventListener('keyup', (e) => {
    if (!isOpen()) return;
    const tgt = e.target;
    const typing = tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.tagName === 'SELECT');
    const k = String(e.key || '').toLowerCase();
    if ((!typing && MOVE_KEYS.has(k)) || k === 'escape') { e.stopImmediatePropagation(); }
  }, true);

  // Clicking a resident's floating name tag or chat bubble opens their Action Screen
  const overlay = document.getElementById('thOverlay');
  if (overlay) {
    overlay.addEventListener('click', (e) => {
      const t = e.target.closest('[data-tag-id], [data-bubble-id]');
      if (!t) return;
      const id = t.dataset.tagId || t.dataset.bubbleId;
      if (id) setTimeout(() => open(id), 0);
    });
  }

  window.__townActionScreenApi = { open, close, isOpen, currentTarget: () => (currentTarget() || {}).res, logs };
  updatePrompt();
})();
