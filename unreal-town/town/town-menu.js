
/* Gilded Steel Town v12g: visitor name on the title screen + Escape / pause menu. */
(function () {
  if (window.__townMenu) return;
  var LS = 'townVisitorName';
  function isLocal() { var h = location.hostname || ''; return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(h) || /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h); }
  function saved() { try { return (localStorage.getItem(LS) || '').trim(); } catch (e) { return ''; } }
  function clean(n) { return String(n || '').replace(/[^\w '\-]/g, '').trim().slice(0, 24); }
  function setName(n) {
    n = clean(n);
    try { localStorage.setItem(LS, n); } catch (e) {}
    var eff = n || (isLocal() ? 'Joshua' : '');
    if (typeof window.__townSetVisitorName === 'function') window.__townSetVisitorName(n);
    else window.__townVisitorName = eff;
    return eff;
  }
  if (typeof window.__townVisitorName !== 'string') window.__townVisitorName = saved() || (isLocal() ? 'Joshua' : '');

  var css = '' +
    '.ut-name-row{display:flex;flex-direction:column;gap:6px;margin:12px 0 4px;text-align:left}' +
    '.ut-name-row label{font:600 12px "Segoe UI",system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#E8A23C}' +
    '.ut-name-input{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;font:500 15px "Segoe UI",system-ui,sans-serif;color:#F2EDE4;' +
    'background:linear-gradient(180deg,rgba(27,40,64,.92),rgba(20,30,50,.92));border:1px solid rgba(212,163,74,.65);outline:none}' +
    '.ut-name-input:focus{border-color:#F0C46A;box-shadow:0 0 0 2px rgba(232,162,60,.25)}' +
    '.ut-name-input::placeholder{color:#A5B4C8}' +
    '#tmMenuBtn{position:fixed;left:50%;transform:translateX(-50%);top:calc(8px + env(safe-area-inset-top,0px));z-index:60;padding:6px 12px;border-radius:9px;' +
    'font:600 12px "Segoe UI",system-ui,sans-serif;letter-spacing:.06em;color:#F2EDE4;background:rgba(27,40,64,.72);border:1px solid rgba(212,163,74,.6);cursor:pointer}' +
    '#tmOverlay{position:fixed;inset:0;z-index:120;display:none;align-items:center;justify-content:center;background:rgba(20,28,46,.62)}' +
    '#tmOverlay.is-open{display:flex}' +
    '#tmCard{min-width:280px;max-width:92vw;padding:22px 24px;border-radius:14px;color:#F2EDE4;font:500 14px "Segoe UI",system-ui,sans-serif;' +
    'background:linear-gradient(180deg,#1B2840,#16213A);border:1px solid rgba(212,163,74,.7);box-shadow:0 0 0 1px rgba(165,180,200,.25) inset,0 18px 40px rgba(15,22,38,.55)}' +
    '#tmCard h2{margin:0 0 4px;font-size:20px;letter-spacing:.14em;color:#E8A23C;text-align:center}' +
    '#tmCard .tm-sub{margin:0 0 14px;text-align:center;color:#C9D3E0;font-size:12px}' +
    '.tm-btn{display:block;width:100%;margin:8px 0;padding:10px 14px;border-radius:10px;cursor:pointer;font:600 14px "Segoe UI",system-ui,sans-serif;letter-spacing:.04em;color:#F2EDE4;' +
    'background:linear-gradient(180deg,#2B3E63,#22314F);border:1px solid rgba(212,163,74,.55)}' +
    '.tm-btn:hover,.tm-btn:focus-visible{border-color:#F0C46A;color:#F0C46A;outline:none}' +
    '.tm-btn.tm-ember{background:linear-gradient(180deg,#8A3A22,#6E2C1A)}' +
    '.tm-row{display:flex;gap:8px}.tm-row .tm-btn{flex:1}' +
    '#tmNameBox{margin:8px 0;padding:10px;border-radius:10px;background:rgba(43,62,99,.45);border:1px solid rgba(165,180,200,.35)}' +
    '#tmConfirm p{margin:6px 0 10px;text-align:center;color:#F2EDE4;font-size:15px}' +
    '.tm-note{min-height:16px;text-align:center;color:#A5C8E4;font-size:12px}';
  var style = document.createElement('style'); style.id = 'tmStyle'; style.textContent = css;
  document.head.appendChild(style);

  // ---- title screen name field ----
  function mountNameField() {
    var card = document.querySelector('.ut-title-card');
    if (!card || document.getElementById('ut-opt-name')) return;
    var row = document.createElement('div');
    row.className = 'ut-name-row';
    var lab = document.createElement('label'); lab.htmlFor = 'ut-opt-name'; lab.textContent = 'Your Name';
    var inp = document.createElement('input');
    inp.id = 'ut-opt-name'; inp.className = 'ut-name-input'; inp.type = 'text'; inp.maxLength = 24; inp.autocomplete = 'off';
    inp.placeholder = isLocal() ? 'Joshua' : 'Enter your name (optional)';
    inp.value = saved() || (isLocal() ? 'Joshua' : '');
    row.appendChild(lab); row.appendChild(inp);
    var opts = card.querySelector('.ut-title-options');
    if (opts) card.insertBefore(row, opts); else card.appendChild(row);
    inp.addEventListener('input', function () { setName(inp.value); });
    inp.addEventListener('keydown', function (e) { e.stopPropagation(); });
    setName(inp.value);
  }
  var mo = new MutationObserver(mountNameField);
  mo.observe(document.documentElement, { childList: true, subtree: true });
  mountNameField();
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('#ut-enter-btn, .ut-enter-btn');
    if (!b) return;
    var inp = document.getElementById('ut-opt-name');
    if (inp) setName(inp.value);
  }, true);

  // ---- menu button + overlay ----
  var menuBtn = document.createElement('button');
  menuBtn.id = 'tmMenuBtn'; menuBtn.type = 'button'; menuBtn.textContent = 'Menu';
  var ov = document.createElement('div');
  ov.id = 'tmOverlay'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Town menu');
  ov.innerHTML = '<div id="tmCard">' +
    '<div id="tmMain"><h2>TOWN MENU</h2><p class="tm-sub">Gilded Steel Town</p>' +
    '<button class="tm-btn" id="tmResume" type="button">Resume</button>' +
    '<button class="tm-btn" id="tmNameBtn" type="button">Change Name</button>' +
    '<div id="tmNameBox" hidden><input id="tmNameInput" class="ut-name-input" type="text" maxlength="24" autocomplete="off" /><button class="tm-btn" id="tmNameSave" type="button">Save Name</button></div>' +
    '<div class="tm-row"><button class="tm-btn" id="tmMic" type="button">Mic</button><button class="tm-btn" id="tmVoice" type="button">Voice</button></div>' +
    '<button class="tm-btn tm-ember" id="tmExit" type="button">Exit to Title</button></div>' +
    '<div id="tmConfirm" hidden><h2>EXIT TO TITLE</h2><p>Would you like to save before exiting?</p>' +
    '<button class="tm-btn" id="tmSaveExit" type="button">Save &amp; Exit</button>' +
    '<button class="tm-btn" id="tmNoSaveExit" type="button">Exit Without Saving</button>' +
    '<button class="tm-btn" id="tmCancel" type="button">Cancel</button><div class="tm-note" id="tmNote"></div></div>' +
    '</div>';
  function mountUi() { if (!document.body) return; if (!menuBtn.parentNode) document.body.appendChild(menuBtn); if (!ov.parentNode) document.body.appendChild(ov); }
  if (document.body) mountUi(); else document.addEventListener('DOMContentLoaded', mountUi);

  var open = false;
  function $(id) { return document.getElementById(id); }
  function syncToggles() {
    var mic = $('thMicBtn'), voice = $('thVoiceBtn');
    $('tmMic').textContent = 'Mic: ' + (mic && /on/i.test(mic.textContent) ? 'On' : 'Off');
    $('tmVoice').textContent = voice ? voice.textContent.replace(/^Voice:\s*/i, 'Voice: ') : 'Voice';
  }
  function showMain() { $('tmMain').hidden = false; $('tmConfirm').hidden = true; $('tmNameBox').hidden = true; }
  function openMenu() {
    mountUi();
    if (document.querySelector('.ut-title-gate') && !document.querySelector('.ut-title-gate').classList.contains('is-hidden')) return;
    try { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); } catch (e) {}
    showMain(); syncToggles();
    ov.classList.add('is-open'); open = true;
    window.__townMenuOpen = true;
  }
  function closeMenu() { ov.classList.remove('is-open'); open = false; window.__townMenuOpen = false; }
  function toggleMenu() { if (open) closeMenu(); else openMenu(); }
  menuBtn.addEventListener('click', function (e) { e.stopPropagation(); toggleMenu(); });

  window.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' && e.code !== 'Escape') return;
    e.preventDefault(); e.stopPropagation();
    toggleMenu();
  }, true);
  // Esc while pointer-locked releases the lock instead of sending keydown in some browsers
  var lockWas = false;
  document.addEventListener('pointerlockchange', function () {
    var locked = !!document.pointerLockElement;
    if (lockWas && !locked && !open) openMenu();
    lockWas = locked;
  });

  ov.addEventListener('click', function (e) {
    var t = e.target;
    if (t === ov) { closeMenu(); return; }
    if (t.id === 'tmResume') closeMenu();
    else if (t.id === 'tmNameBtn') { var box = $('tmNameBox'); box.hidden = !box.hidden; $('tmNameInput').value = window.__townVisitorName || ''; if (!box.hidden) $('tmNameInput').focus(); }
    else if (t.id === 'tmNameSave') { setName($('tmNameInput').value); $('tmNameBox').hidden = true; }
    else if (t.id === 'tmMic') { var m = $('thMicBtn'); if (m) m.click(); setTimeout(syncToggles, 100); if (window.__townKeepAudio) window.__townKeepAudio(); }
    else if (t.id === 'tmVoice') { var v = $('thVoiceBtn'); if (v) v.click(); setTimeout(syncToggles, 100); }
    else if (t.id === 'tmExit') { $('tmMain').hidden = true; $('tmConfirm').hidden = false; $('tmNote').textContent = ''; }
    else if (t.id === 'tmCancel') showMain();
    else if (t.id === 'tmSaveExit') { saveAll().then(function (ok) { $('tmNote').textContent = ok ? 'Saved.' : 'Saved on this device.'; setTimeout(exitToTitle, 350); }); }
    else if (t.id === 'tmNoSaveExit') exitToTitle();
  });
  ov.addEventListener('keydown', function (e) { if (e.target && e.target.tagName === 'INPUT') e.stopPropagation(); });

  function saveAll() {
    try {
      var inp = $('tmNameInput');
      if (inp && !$('tmNameBox').hidden) setName(inp.value);
      localStorage.setItem(LS, saved() || (window.__townVisitorName || ''));
      if (window.__townMindStore) localStorage.setItem('unreal_town_minds_v9', JSON.stringify(window.__townMindStore));
      if (window.__townVoiceStyles) localStorage.setItem('townVoiceStyles.v1', JSON.stringify(window.__townVoiceStyles));
    } catch (e) {}
    var mem = null;
    try { mem = localStorage.getItem('gildedTownResidentMemory.v1'); } catch (e) {}
    if (!mem || !isLocal()) return Promise.resolve(false);
    return fetch('/api/resident-memory', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: mem, cache: 'no-store' }).then(function (r) { return !!(r && r.ok); }).catch(function () { return false; });
  }

  function stopSpeechAndMic() {
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    try {
      var mic = $('thMicBtn');
      if (mic && /on/i.test(mic.textContent)) mic.click();
    } catch (e) {}
  }

  function exitToTitle() {
    stopSpeechAndMic();
    closeMenu();
    var gate = document.querySelector('.ut-title-gate');
    if (!gate) {
      gate = document.createElement('div');
      gate.className = 'ut-title-gate';
      gate.innerHTML = '<div class="ut-title-card" role="dialog" aria-modal="true" aria-label="Town Menu">' +
        '<div class="ut-title-kicker">TELEPHANTIX · UNREAL 5.9 WEB</div><h1 class="ut-title-name">GILDED STEEL TOWN</h1>' +
        '<p class="ut-title-sub">A living 3D town with browser-native minds, custom builds, and live twilight audio.</p>' +
        '<div class="ut-download-notice"><strong>Sound &amp; Microphone:</strong> This town has spatial sound, music, and spoken resident voices, and uses your microphone for two-way Talk (toggleable anytime).</div>' +
        '<button type="button" class="ut-enter-btn" id="ut-enter-btn">Enter Town</button></div>';
      document.body.appendChild(gate);
    }
    gate.classList.remove('is-hidden');
    gate.style.display = '';
    gate.dataset.reentry = '1';
    var btn = gate.querySelector('#ut-enter-btn, .ut-enter-btn');
    if (btn) { btn.disabled = false; btn.textContent = 'Enter Town'; }
    var wrap = gate.querySelector('#ut-progress-wrap'); if (wrap) wrap.classList.remove('is-active');
    mountNameField();
    window.__townAtTitle = true;
  }
  // Re-enter from the title without reloading: the town is already loaded.
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('#ut-enter-btn, .ut-enter-btn');
    if (!b) return;
    var gate = b.closest('.ut-title-gate');
    if (!gate || gate.dataset.reentry !== '1') return;
    e.preventDefault(); e.stopImmediatePropagation();
    var inp = document.getElementById('ut-opt-name'); if (inp) setName(inp.value);
    gate.classList.add('is-hidden');
    window.__townAtTitle = false;
    setTimeout(function () { gate.style.display = 'none'; }, 450);
    try { if (window.__townKeepAudio) window.__townKeepAudio(); } catch (x) {}
  }, true);

  window.__townMenu = { open: openMenu, close: closeMenu, isOpen: function () { return open; }, exitToTitle: exitToTitle, setName: setName };
})();
