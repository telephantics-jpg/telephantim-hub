/**
 * Total views (Abacus — free, no signup).
 * Existing key "views": every page load adds 1; continues the existing total.
 * Owner: ?me=1 sets tp_owner=1 permanently; ?me=0 clears. Owner never increments.
 * localhost / local network / bots: read only, never increment.
 * API fail: hide quietly. Access refreshes Abacus TTL (~6 months).
 */
(function () {
  var API = "https://abacus.jasoncameron.dev";
  var NS = "telephantim";
  var KEY_VISITORS = "views";
  var LS_OWNER = "tp_owner";
  function isLocalHost() {
    try {
      var h = (location.hostname || "").toLowerCase().replace(/\.$/, "");
      if (
        h === "localhost" ||
        /\.localhost$/.test(h) ||
        h === "[::1]" ||
        h === "::1" ||
        h === "0.0.0.0" ||
        location.protocol === "file:" ||
        /\.local$/.test(h)
      ) return true;
      var m = /^(\d+)\.(\d+)\.\d+\.\d+$/.exec(h);
      if (!m) return false;
      var a = Number(m[1]), b = Number(m[2]);
      return a === 10 || a === 127 ||
        (a === 192 && b === 168) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 169 && b === 254);
    } catch (_) {
      return false;
    }
  }

  function isBot() {
    try {
      if (navigator.webdriver === true) return true;
      var ua = String(navigator.userAgent || "");
      // Cubot is a phone brand used by real visitors; Instagram, Facebook and X in-app browsers count.
      ua = ua.replace(/cubot/ig, "");
      return /bot|crawl|spider|slurp|headless|facebookexternalhit|facebookcatalog|meta-externalagent|meta-externalfetcher|preview|lighthouse|phantomjs|puppeteer|playwright|curl|wget|python-requests|go-http-client|whatsapp|telegrambot|embedly/i.test(ua);
    } catch (_) {
      return false;
    }
  }

  function isOwner() {
    try {
      return localStorage.getItem(LS_OWNER) === "1";
    } catch (_) {
      return false;
    }
  }

  function applyOwnerFlag() {
    try {
      var q = new URLSearchParams(location.search || "");
      var me = q.get("me");
      if (me === "1") localStorage.setItem(LS_OWNER, "1");
      if (me === "0") localStorage.removeItem(LS_OWNER);
    } catch (_) {}
  }

  function canIncrement() {
    return !isLocalHost() && !isOwner() && !isBot();
  }

  function fmt(n) {
    n = Number(n) || 0;
    try {
      return n.toLocaleString();
    } catch (_) {
      return String(n);
    }
  }

  function el() {
    return document.getElementById("guest-views") || document.getElementById("site-counts");
  }

  function hide() {
    var node = el();
    if (node) node.hidden = true;
  }

  function paint(visitors) {
    var node = el();
    if (!node) return;
    var vEl = node.querySelector("[data-unique-visitors]") || node.querySelector("[data-guest-views]");
    if (vEl && visitors != null) vEl.textContent = fmt(visitors);
    node.hidden = false;
  }

  function fetchValue(key, doHit) {
    var url = API + (doHit ? "/hit/" : "/get/") + NS + "/" + key;
    return fetch(url, { credentials: "omit", cache: "no-store" })
      .then(function (r) {
        if (r.ok) return r.json();
        if (r.status === 404) return { value: 0 };
        return null;
      })
      .then(function (j) {
        if (!j || j.value == null) return null;
        return Number(j.value) || 0;
      })
      .catch(function () {
        return null;
      });
  }

  function boot() {
    applyOwnerFlag();
    var hitVisitor = canIncrement();
    fetchValue(KEY_VISITORS, hitVisitor).then(function (visitors) {
      if (visitors == null) {
        hide();
        return;
      }
      paint(visitors);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
