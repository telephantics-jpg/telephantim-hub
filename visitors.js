/**
 * Per-video plays and views (Abacus — free, no signup).
 * Plays (play-{id}): each time the play button is pressed / playback is started
 *   by the user. Seeking does not count as a play.
 * Views (view-{id}): once per play session when the stream reaches 1 minute,
 *   or at completion if the video is shorter than 1 minute. Seeking past the
 *   mark counts at most once per start; further seeking does not add views.
 * Owner (?me=1), localhost, local network and bots never increment; they only read.
 * Missing keys display 0. Access refreshes Abacus TTL (~6 months).
 */
(function () {
  var API = "https://abacus.jasoncameron.dev";
  var NS = "telephantim";
  var LS_OWNER = "tp_owner";
  var LS_ID = "telephantim_visitor_id";
  var SS_COUNTS = "tp_play_view_counts_v192";
  var LS_LAST = "tp_play_view_last_v1";
  // Plays from the counter used before 2026-12-03, added to the current totals.
  var OLD_PLAYS = {
    "into-the-wind": 15, "carnage": 4, "super-high-intelligence": 27, "vitriol": 21,
    "breaking-hour": 30, "undertow-and-updraft": 25, "soli-deo-gloria": 25, "softer-claw": 14,
    "boots-down": 14, "stood-strong": 30, "false-crown": 17, "unknown-force": 22,
    "it-all": 29, "what-isnt-is": 17, "tectonic": 2
  };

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
    try {
    } catch (_) {}
    return !isLocalHost() && !isOwner() && !isBot();
  }

  function uuid() {
    try {
      if (crypto && crypto.randomUUID) return crypto.randomUUID();
    } catch (_) {}
    return "v-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
  }

  function getVisitorId() {
    try {
      var id = localStorage.getItem(LS_ID);
      if (id && id.length >= 8) return id;
      id = uuid();
      localStorage.setItem(LS_ID, id);
      return id;
    } catch (_) {
      return uuid();
    }
  }

  function fmt(n) {
    n = Number(n) || 0;
    try {
      return n.toLocaleString();
    } catch (_) {
      return String(n);
    }
  }

  function sanitizeId(videoId) {
    return String(videoId || "")
      .toLowerCase()
      .replace(/[^a-z0-9_\-]/g, "")
      .slice(0, 40);
  }

  function playKey(id) {
    return "play-" + id;
  }

  function viewKey(id) {
    return "view-" + id;
  }

  function setWord(el, attr, n, singular, plural) {
    var label = el.parentNode && el.parentNode.querySelector(attr);
    if (label) label.textContent = Number(n) === 1 ? singular : plural;
  }

  function paintCounts(bundle) {
    if (!bundle) return;
    var plays = bundle.plays || {};
    var views = bundle.views || {};
    document.querySelectorAll("[data-video-plays]").forEach(function (el) {
      var id = el.getAttribute("data-video-plays") || "";
      if (!id || plays[id] == null) return;
      var total = (Number(plays[id]) || 0) + (OLD_PLAYS[id] || 0);
      el.textContent = fmt(total);
      setWord(el, "[data-video-plays-label]", total, "play", "plays");
    });
    document.querySelectorAll("[data-video-watch-views]").forEach(function (el) {
      var id = el.getAttribute("data-video-watch-views") || "";
      if (!id || views[id] == null) return;
      el.textContent = fmt(views[id]);
      setWord(el, "[data-video-views-label]", views[id], "view", "views");
    });
  }

  function listedVideoIds() {
    var ids = [];
    document.querySelectorAll("[data-video-plays], [data-video-watch-views], [data-video-id]").forEach(function (el) {
      var id = sanitizeId(
        el.getAttribute("data-video-plays") ||
          el.getAttribute("data-video-watch-views") ||
          el.getAttribute("data-video-id") ||
          ""
      );
      if (id && ids.indexOf(id) < 0) ids.push(id);
    });
    return ids;
  }

  function readCache() {
    try {
      var raw = sessionStorage.getItem(SS_COUNTS);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      return { plays: parsed.plays || {}, views: parsed.views || {} };
    } catch (_) {
      return null;
    }
  }

  function readLast() {
    try {
      var p = JSON.parse(localStorage.getItem(LS_LAST) || "null");
      return p && typeof p === "object" ? { plays: p.plays || {}, views: p.views || {} } : null;
    } catch (_) {
      return null;
    }
  }

  function writeCache(bundle) {
    try {
      var last = readLast() || { plays: {}, views: {} };
      ["plays", "views"].forEach(function (k) {
        Object.keys((bundle && bundle[k]) || {}).forEach(function (id) { last[k][id] = bundle[k][id]; });
      });
      localStorage.setItem(LS_LAST, JSON.stringify(last));
    } catch (_) {}
    try {
      sessionStorage.setItem(SS_COUNTS, JSON.stringify(bundle || { plays: {}, views: {} }));
    } catch (_) {}
  }

  function fetchValue(key, doHit, attempt) {
    attempt = attempt || 0;
    var url = API + (doHit ? "/hit/" : "/get/") + NS + "/" + encodeURIComponent(key);
    return fetch(url, { credentials: "omit", cache: "no-store", keepalive: !!doHit })
      .then(function (r) {
        if (r.ok) return r.json();
        if (r.status === 404) return { value: 0 };
        if (r.status === 429 && attempt < 2) {
          return new Promise(function (resolve) {
            setTimeout(function () {
              resolve(fetchValue(key, doHit, attempt + 1));
            }, 2500 * (attempt + 1));
          });
        }
        return { __missing: true };
      })
      .then(function (j) {
        if (j && j.__missing) return null;
        if (!j || j.value == null) return null;
        return Number(j.value) || 0;
      })
      .catch(function () {
        return null;
      });
  }

  function fetchInChunks(jobs, size) {
    var out = {};
    function chunkAt(start) {
      var slice = jobs.slice(start, start + size);
      if (!slice.length) return Promise.resolve(out);
      return Promise.all(
        slice.map(function (job) {
          return fetchValue(job.key, false).then(function (n) {
            return [job.slot, job.id, n];
          });
        })
      ).then(function (pairs) {
        pairs.forEach(function (p) {
          if (p[2] == null) return;
          if (!out[p[0]]) out[p[0]] = {};
          out[p[0]][p[1]] = p[2];
        });
        paintCounts(out); // show each batch as it arrives
        if (start + size >= jobs.length) return out;
        return new Promise(function (resolve) {
          setTimeout(function () {
            resolve(chunkAt(start + size));
          }, 2500);
        });
      });
    }
    return chunkAt(0);
  }

  function fetchAll() {
    applyOwnerFlag();
    var ids = listedVideoIds();
    var cached = readCache();
    if (cached) {
      var complete = ids.every(function (id) {
        return cached.plays[id] != null && cached.views[id] != null;
      });
      if (complete) {
        paintCounts(cached);
        return Promise.resolve({ ok: true, cached: true, plays: cached.plays, views: cached.views });
      }
    }
    paintCounts(readLast());
    var jobs = [];
    ids.forEach(function (id) {
      jobs.push({ slot: "plays", id: id, key: playKey(id) });
    });
    ids.forEach(function (id) {
      jobs.push({ slot: "views", id: id, key: viewKey(id) });
    });
    return fetchInChunks(jobs, 6).then(function (out) {
      var bundle = { plays: out.plays || {}, views: out.views || {} };
      writeCache(bundle);
      paintCounts(bundle);
      return { ok: true, plays: bundle.plays, views: bundle.views };
    });
  }

  function bumpLocal(kind, id, n) {
    var bundle = readCache() || { plays: {}, views: {} };
    bundle[kind][id] = n;
    writeCache(bundle);
    paintCounts(bundle);
  }

  function optimistic(kind, selector, id) {
    document.querySelectorAll('[' + selector + '="' + id + '"]').forEach(function (el) {
      var cur = parseInt(String(el.textContent || "").replace(/[^\d]/g, ""), 10);
      if (!isFinite(cur)) cur = 0;
      var n = cur + 1;
      el.textContent = fmt(n);
      if (kind === "plays") setWord(el, "[data-video-plays-label]", n, "play", "plays");
      else setWord(el, "[data-video-views-label]", n, "view", "views");
    });
  }

  function recordKind(kind, videoId) {
    applyOwnerFlag();
    var id = sanitizeId(videoId);
    if (!id) return Promise.resolve(null);
    var key = kind === "plays" ? playKey(id) : viewKey(id);
    var selector = kind === "plays" ? "data-video-plays" : "data-video-watch-views";
    if (!canIncrement()) {
      return fetchValue(key, false).then(function (n) {
        if (n == null) return null; // failed read: keep the number already shown
        var bundle = readCache() || { plays: {}, views: {} };
        bundle[kind][id] = n;
        writeCache(bundle);
        paintCounts(bundle);
        return { ok: true, incremented: false, counts: bundle };
      });
    }
    optimistic(kind, selector, id);
    return fetchValue(key, true).then(function (n) {
      if (n == null) return null;
      bumpLocal(kind, id, n);
      return { ok: true, incremented: true, value: n };
    });
  }

  function recordPlay(videoId) {
    return recordKind("plays", videoId);
  }

  function recordView(videoId) {
    return recordKind("views", videoId);
  }

  function boot() {
    applyOwnerFlag();
    fetchAll();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  window.TelephantimVisitorCounter = {
    refresh: fetchAll,
    record: function () {
      return Promise.resolve(null);
    },
    recordVideo: recordPlay,
    recordPlay: recordPlay,
    recordView: recordView,
    refreshVideos: fetchAll,
    getId: getVisitorId,
  };
})();
