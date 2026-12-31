// Sends visitors whose browser cannot give Gilded Steel Town the shared memory it needs to their full browser.
// Capability decides: any browser or app that provides cross-origin isolation plays as usual.
(function () {
  'use strict';
  if (window.TownBrowserHelp) return;
  var ua = navigator.userAgent || '';
  var android = /Android/i.test(ua);
  var ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  var FAILED = 'town.browser.isolation.failed';
  var app = '';
  var apps = [
    [/Twitter/i, 'X'], [/Instagram/i, 'Instagram'], [/Barcelona|Threads/i, 'Threads'],
    [/FBAN|FBAV|FB_IAB|FBIOS|FB4A/i, 'Facebook'], [/TikTok|musical_ly|BytedanceWebview|ByteLocale|trill_/i, 'TikTok'],
    [/[; ]wv\)/i, 'this app']
  ];
  for (var i = 0; i < apps.length; i++) { if (apps[i][0].test(ua)) { app = apps[i][1]; break; } }
  var iosWebView = ios && /AppleWebKit/i.test(ua) && !/Safari\//i.test(ua);
  var referrerApp = '';
  try {
    var ref = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : '';
    if (ref === 't.co' || /(^|\.)(x|twitter)\.com$/.test(ref)) referrerApp = 'X';
    else if (/(^|\.)instagram\.com$/.test(ref)) referrerApp = 'Instagram';
    else if (/(^|\.)facebook\.com$/.test(ref)) referrerApp = 'Facebook';
    else if (/(^|\.)threads\.(net|com)$/.test(ref)) referrerApp = 'Threads';
    else if (/(^|\.)tiktok\.com$/.test(ref)) referrerApp = 'TikTok';
  } catch (e) {}

  function get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { sessionStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function del(k) { try { sessionStorage.removeItem(k); } catch (e) {} }
  function capable() { return !!window.crossOriginIsolated && typeof window.SharedArrayBuffer !== 'undefined'; }
  var params = new URLSearchParams(location.search);
  var local = /^(localhost|127\.0\.0\.1|\[::1\]|::1|10\..+|192\.168\..+|172\.(1[6-9]|2\d|3[01])\..+)$/.test(location.hostname);
  var origin = /^https?:$/.test(location.protocol) ? location.origin : 'https://telephantim.com';
  // The homepage always opens on Bio, even with ?world=town. This page opens the town itself and keeps the site's tabs.
  var target = origin + '/unreal-town/?site=1';
  var fallbackVisit = params.get('external') === 'failed';
  var inApp = !!app || iosWebView;
  var early = null;
  var stopped = false;
  var host = null;

  function parentHelp() {
    try {
      if (window.parent !== window && window.parent.document.getElementById('town-frame')) return window.parent;
    } catch (e) {}
    return null;
  }
  function appName() {
    if (app) return app;
    var p = parentHelp();
    try { if (p && p.TownBrowserHelp) { var n = p.TownBrowserHelp.sourceApp(); if (n) return n; } } catch (e) {}
    return referrerApp;
  }
  function recognized() {
    if (inApp) return true;
    var p = parentHelp();
    try { if (p && p.TownBrowserHelp && p.TownBrowserHelp.recognized()) return true; } catch (e) {}
    return false;
  }

  function limited(promise, ms) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject(new Error('timeout')); }, ms);
      Promise.resolve(promise).then(function (v) { clearTimeout(t); resolve(v); }, function (e) { clearTimeout(t); reject(e); });
    });
  }
  function el(doc, tag, cls, text) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  var css =
    ':host{all:initial!important;position:fixed!important;inset:0!important;display:block!important;z-index:2147482000!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important;}' +
    '*{box-sizing:border-box;visibility:visible}[hidden]{display:none!important}' +
    '.wrap{width:100%;height:100%;overflow:auto;-webkit-overflow-scrolling:touch;display:flex;align-items:center;justify-content:center;padding:24px 18px calc(24px + env(safe-area-inset-bottom,0px));background:radial-gradient(ellipse at top,#243b5c 0%,#14233d 55%,#101b30 100%);color:#f3efe5;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;touch-action:pan-y;}' +
    '.card{width:100%;max-width:440px;margin:auto;padding:30px 22px 20px;border:1px solid #a88a4c;border-radius:18px;background:linear-gradient(160deg,#263650 0%,#1b2940 100%);box-shadow:0 18px 45px rgba(8,16,32,.45);text-align:center;}' +
    '.mark{width:58px;height:58px;margin:0 auto 18px;display:flex;align-items:center;justify-content:center;border:1px solid #d4ad5b;border-radius:50%;background:#18263d;color:#f0ca73;}' +
    '.brand{font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#efca74;font-weight:700;margin:0 0 10px;}' +
    'h1{font-size:27px;line-height:1.18;margin:0 0 16px;color:#fff5dd;font-weight:750;outline:none;}' +
    'p{margin:0 0 14px;color:#e0e6ef;font-size:16px;line-height:1.5;}' +
    '.actions{display:flex;flex-direction:column;gap:11px;margin:24px 0 18px;}' +
    'a.btn,button{display:flex;align-items:center;justify-content:center;width:100%;min-height:50px;padding:12px 16px;border-radius:11px;font:700 16px/1.25 system-ui,-apple-system,"Segoe UI",sans-serif;text-decoration:none;cursor:pointer;touch-action:manipulation;}' +
    '.primary{background:linear-gradient(180deg,#f1d184,#d6aa4e);border:1px solid #f4d992;color:#17243a!important;}' +
    '.secondary{background:#35485f;border:1px solid #8fa3ba;color:#fff!important;}' +
    'a:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid #b9ddff;outline-offset:3px;}' +
    '.directions{font-size:14px;color:#cbd5e3;margin-bottom:0;}' +
    '.status{font-size:14px;color:#f0ca73;margin:10px 0 0;}.status:empty{display:none;}' +
    'input{width:100%;margin-top:12px;padding:11px;border:1px solid #8fa3ba;border-radius:8px;background:#14233d;color:#fff;font:14px system-ui,sans-serif;user-select:text;-webkit-user-select:text;}' +
    '.back{display:inline-flex;align-items:center;justify-content:center;min-height:44px;margin-top:12px;padding:8px 12px;color:#e6edf6;text-decoration:underline;text-underline-offset:4px;font-size:15px;}' +
    '@media(max-height:520px){.wrap{padding-top:12px;padding-bottom:12px}.card{max-width:620px;padding:18px}.mark{display:none}h1{font-size:23px;margin-bottom:10px}.actions{flex-direction:row;margin:14px 0}}';

  function openUrl() {
    var u = new URL(target);
    var scheme = u.protocol.replace(':', '');
    if (android) {
      var fallback = target + '&external=failed';
      return 'intent://' + u.host + u.pathname + u.search + '#Intent;scheme=' + scheme +
        ';action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=' +
        encodeURIComponent(fallback) + ';end';
    }
    if (ios) return 'x-safari-' + scheme + '://' + u.host + u.pathname + u.search;
    return target;
  }

  function remove() {
    if (host && host.parentNode) host.parentNode.removeChild(host);
    host = null;
  }

  function shell() {
    remove();
    var doc = document;
    host = doc.createElement('div');
    host.id = 'town-browser-help';
    // Keep the homepage's tab bar reachable when this screen is shown on the homepage itself.
    var root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
    var style = doc.createElement('style');
    style.textContent = css;
    if (doc.getElementById('town-frame')) style.textContent += '.wrap{padding-top:calc(66px + env(safe-area-inset-top,0px));}';
    root.appendChild(style);
    var wrap = el(doc, 'div', 'wrap');
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-labelledby', 'town-browser-title');
    var card = el(doc, 'div', 'card');
    wrap.appendChild(card);
    root.appendChild(wrap);
    // Town captures touch and wheel gestures; keep scrolling inside this screen.
    ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'wheel', 'keydown'].forEach(function (type) {
      host.addEventListener(type, function (e) { e.stopPropagation(); }, { passive: true });
    });
    (doc.body || doc.documentElement).appendChild(host);
    return { doc: doc, card: card };
  }

  function waiting() {
    if (stopped) return;
    var s = shell();
    s.card.appendChild(el(s.doc, 'p', 'brand', 'Gilded Steel Town'));
    var p = el(s.doc, 'p', '', 'Checking whether the town can run here...');
    p.setAttribute('role', 'status');
    s.card.appendChild(p);
    s.card.appendChild(backLink(s.doc));
  }

  function backLink(doc) {
    var back = el(doc, 'a', 'back', 'Back to Bio');
    back.href = '/';
    back.target = '_top';
    back.addEventListener('click', function (e) {
      try {
        var p = parentHelp();
        var home = p || (doc.getElementById('town-frame') ? window : null);
        if (!home) return;
        var bio = home.document.querySelector('#world-switch [data-scene="bio"]');
        if (bio) {
          e.preventDefault();
          bio.click();
        }
      } catch (err) {}
    });
    return back;
  }

  function render() {
    var s = shell(), doc = s.doc, card = s.card;
    var name = appName();
    var mark = el(doc, 'div', 'mark');
    mark.setAttribute('aria-hidden', 'true');
    mark.innerHTML = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg>';
    card.appendChild(mark);
    card.appendChild(el(doc, 'div', 'brand', 'Telephantim'));
    var title = el(doc, 'h1', '', 'Gilded Steel Town needs your full browser');
    title.id = 'town-browser-title';
    title.tabIndex = -1;
    card.appendChild(title);
    var message;
    if (name && name !== 'this app') {
      message = 'The browser built into ' + name + ' can\'t run this game. Open the town in your phone\'s regular browser to play.';
      if (!android && !ios) message = 'The browser built into ' + name + ' can\'t run this game. Open the town in your regular browser to play.';
    } else if (recognized()) {
      message = 'Apps like X open links in a smaller browser that can\'t run it. Open the town in your regular browser to play.';
    } else {
      message = 'Apps like X open links in a smaller browser that can\'t run it. This browser can\'t provide what the game needs, so open the town in your regular browser to play.';
    }
    card.appendChild(el(doc, 'p', '', message));

    var status = el(doc, 'div', 'status');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    var actions = el(doc, 'div', 'actions');
    var open = el(doc, 'a', 'btn primary', 'Open in browser');
    open.href = openUrl();
    open.id = 'town-open-browser';
    if (android || ios) {
      open.target = '_top';
    } else {
      open.target = '_blank';
      open.rel = 'noopener';
    }
    var copy = el(doc, 'button', 'btn secondary', 'Copy link');
    copy.type = 'button';
    copy.id = 'town-copy-link';
    actions.appendChild(open);
    actions.appendChild(copy);
    card.appendChild(actions);

    var directions = android
      ? 'If that doesn\'t open your browser, copy the link, open Chrome or your usual browser, and paste the link into its address bar.'
      : ios
        ? 'If Safari doesn\'t open, copy the link, open Safari, and paste the link into its address bar.'
        : 'If that doesn\'t open your browser, copy the link and paste it into the address bar of Chrome, Edge or another regular browser.';
    card.appendChild(el(doc, 'p', 'directions', directions));
    card.appendChild(status);
    var input = el(doc, 'input');
    input.type = 'text';
    input.readOnly = true;
    input.value = target;
    input.setAttribute('aria-label', 'Link to Gilded Steel Town');
    input.hidden = true;
    card.appendChild(input);
    card.appendChild(el(doc, 'div')).appendChild(backLink(doc));

    function manual() {
      input.hidden = false;
      input.focus();
      input.select();
      try { input.setSelectionRange(0, input.value.length); } catch (e) {}
    }
    function legacyCopy() {
      manual();
      var ok = false;
      try { ok = doc.execCommand('copy'); } catch (e) {}
      if (ok) input.hidden = true;
      status.textContent = ok ? 'Link copied. Paste it into your regular browser.' : 'Select the link above and copy it, then paste it into your regular browser.';
    }
    copy.addEventListener('click', function () {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(target).then(function () {
            input.hidden = true;
            status.textContent = 'Link copied. Paste it into your regular browser.';
          }, legacyCopy);
        } else legacyCopy();
      } catch (e) { legacyCopy(); }
    });
    open.addEventListener('click', function (e) {
      // Only a visitor's tap opens another browser. Never redirect automatically.
      if ((android || ios) && parentHelp()) {
        try {
          window.top.location.href = open.href;
          e.preventDefault();
        } catch (err) {}
      }
      setTimeout(function () {
        if (!status.textContent) status.textContent = 'Still here? Use Copy link and open the link yourself.';
      }, 1800);
    });
    if (fallbackVisit) status.textContent = 'Your browser didn\'t open automatically. Use Copy link instead.';
    return true;
  }

  var homeMode = false;
  function showHome() {
    if (capable()) return false;
    homeMode = true;
    set(FAILED, '1');
    var renderHere = function () { if (!capable()) render(); };
    if (document.body) renderHere(); else document.addEventListener('DOMContentLoaded', renderHere, { once: true });
    return true;
  }

  function stop() {
    if (capable()) return false;
    if (location.protocol === 'file:') return false;
    if (stopped) return true;
    stopped = true;
    set(FAILED, '1');
    del('ue.isolation.reload');
    function show() {
      var p = parentHelp();
      try {
        if (p && p.TownBrowserHelp && p.TownBrowserHelp.showHome()) {
          // Keep the small town page hidden behind the homepage screen; unloading it also stops its title audio.
          var f = p.document.getElementById('town-frame');
          if (f) { f.hidden = true; f.removeAttribute('src'); }
          return;
        }
      } catch (e) {}
      render();
    }
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show, { once: true });
    return true;
  }

  function skipRetry() {
    if (capable()) return false;
    return fallbackVisit || get(FAILED) === '1';
  }

  async function attemptEarly() {
    var deadline = Date.now() + 12000;
    var expired = false;
    try {
      if (skipRetry() || local || params.get('sw') === '0') { stop(); return false; }
      var meta = document.querySelector('meta[name="ue-sw-isolation"]');
      if (!meta || meta.content !== '1' || !('serviceWorker' in navigator)) { stop(); return false; }
      if (get('ue.isolation.reload') === '1') { stop(); return false; }
      // Probe storage before registering: without it a reload cannot be limited.
      if (!set('town.browser.storage', '1')) { stop(); return false; }
      del('town.browser.storage');

      var work = (async function () {
        var list = null;
        try {
          var r = await fetch('/unreal-town/wasm-cache.json', { cache: 'no-cache' });
          list = await r.json();
        } catch (e) {}
        if (list && !Array.isArray(list) && list.sw === 'off') return false;
        var q = new URLSearchParams();
        q.set('isolate', '1');
        var late = document.querySelector('meta[name="ue-sw-late-fill"]');
        var waves = document.querySelector('meta[name="ue-sw-waves"]');
        if (late && late.content === 'early') q.set('late', 'early');
        if (waves && waves.content === '1') q.set('waves', '1');
        if (expired || stopped) return false;
        var reg = await navigator.serviceWorker.register('/unreal-town/sw.js?' + q.toString());
        var until = Math.min(deadline, Date.now() + 5000);
        while (Date.now() < until) {
          if (reg.active && /[?&]isolate=1(?:&|$)/.test(reg.active.scriptURL) && reg.active.state === 'activated') break;
          await new Promise(function (r) { setTimeout(r, 50); });
        }
        if (expired || stopped) return false;
        if (!set('ue.isolation.reload', '1')) return false;
        location.reload();
        return true;
      })();
      var reloading = await limited(work, 12000);
      if (reloading) return new Promise(function () {});
    } catch (e) {}
    expired = true;
    stop();
    return false;
  }

  var api = {
    capable: capable,
    stop: stop,
    skipRetry: skipRetry,
    showHome: showHome,
    recognized: recognized,
    sourceApp: function () { return app || referrerApp; },
    blocked: function () { return stopped || (!capable() && skipRetry()); },
    beforeLoader: async function () {
      if (capable()) return true;
      if (early) return await early;
      return !stopped;
    },
    homeHide: function () { if (homeMode) { remove(); homeMode = false; } },
    homeBlocked: function () { return !capable() && showHome(); }
  };
  window.TownBrowserHelp = api;

  if (capable()) {
    del(FAILED);
    return;
  }
  if (location.protocol === 'file:') return;

  var isTown = /^\/unreal-town\/(?:index\.html)?$/.test(location.pathname);
  function beginEarly() {
    if (early || stopped || capable()) return;
    waiting();
    early = attemptEarly();
  }
  function init() {
    if (isTown) {
      if (fallbackVisit) { stop(); return; }
      if (recognized()) {
        if (document.visibilityState === 'hidden') {
          document.addEventListener('visibilitychange', function onVisible() {
            if (document.visibilityState !== 'hidden') {
              document.removeEventListener('visibilitychange', onVisible);
              beginEarly();
            }
          });
        } else beginEarly();
      } else if (skipRetry()) {
        stop();
      }
    } else if (document.getElementById('town-frame')) {
      // The live homepage enables isolation before opening the town frame. If that registration never answers,
      // show this screen instead of leaving the visitor on an unchanged page.
      var watch = 0;
      window.addEventListener('click', function (e) {
        var tab = e.target && e.target.closest ? e.target.closest('#world-switch .world-tab') : null;
        if (!tab) return;
        clearTimeout(watch);
        if (!tab.hasAttribute('data-town')) {
          api.homeHide();
          return;
        }
        if (capable()) return;
        watch = setTimeout(function () {
          if (capable() || document.body.classList.contains('town-open')) return;
          set(FAILED, '1');
          showHome();
        }, 12000);
      }, true);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
