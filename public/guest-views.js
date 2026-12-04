/**
 * Unique visitors (Abacus — free, no signup).
 * Existing key "views": once per browser per calendar day.
 * Owner: ?me=1 sets tp_owner=1 permanently; ?me=0 clears. Owner never increments.
 * localhost / 127.0.0.1 / ::1: read only, never increment.
 * API fail: hide quietly. Access refreshes Abacus TTL (~6 months).
 */
(function () {
  var API = "https://abacus.jasoncameron.dev";
  var NS = "telephantim";
  var KEY_VISITORS = "views";
  var LS_OWNER = "tp_owner";
  var LS_DAY = "tp_guest_view_day";

  function todayKey() {
    var d = new Date();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
  }

  function isLocalHost() {
    try {
      var h = (location.hostname || "").toLowerCase();
      return h === "localhost" || h === "127.0.0.1" || h === "[::1]" || h === "::1";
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
    return !isLocalHost() && !isOwner();
  }

  function alreadyVisitorToday() {
    try {
      return localStorage.getItem(LS_DAY) === todayKey();
    } catch (_) {
      return false;
    }
  }

  function markVisitorToday() {
    try {
      localStorage.setItem(LS_DAY, todayKey());
    } catch (_) {}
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
    var hitVisitor = canIncrement() && !alreadyVisitorToday();
    fetchValue(KEY_VISITORS, hitVisitor).then(function (visitors) {
      if (visitors == null) {
        hide();
        return;
      }
      if (hitVisitor) markVisitorToday();
      paint(visitors);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
