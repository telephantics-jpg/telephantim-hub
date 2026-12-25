/* Gilded Steel Town v5a: page shell. Loads the HUD, captures the engine's town lines. */
(function () {
  var me = document.currentScript && document.currentScript.src ? document.currentScript.src : location.href;
  var base = me.replace(/[^\/]*(\?.*)?$/, "");
  var ver = "?v=42a";
  window.__townBase = base;
  function css(href, cors) { var l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; if (cors) l.crossOrigin = "anonymous"; document.head.appendChild(l); }
  css(base + "ui_tokens.css" + ver); css(base + "town-hud.css" + ver);
  var meta = document.createElement("meta"); meta.name = "theme-color"; meta.content = "#1A2338"; document.head.appendChild(meta);
  var lines = window.__townLines = [];
  ["log", "info"].forEach(function (k) {
    var orig = console[k];
    console[k] = function () {
      try {
        var s = arguments[0];
        if (typeof s === "string" && (s.indexOf("TOWNSTATE ") >= 0 || s.indexOf("TOWNEVENT ") >= 0)) {
          if (window.__townOnLine) window.__townOnLine(s); else { lines.push(s); if (lines.length > 200) lines.shift(); }
          if (s.indexOf("TOWNSTATE ") >= 0) return; /* keep the console quiet */
        }
      } catch (e) {}
      return orig.apply(console, arguments);
    };
  });
  var lm = document.createElement("script"); lm.src = base + "resident-learn.js?v=12"; document.head.appendChild(lm); /* v12 per-resident memory */
  var m = document.createElement("script"); m.type = "module"; m.src = base + "town-hud.js?v=42a"; document.head.appendChild(m);
  /* HEP-43: mood-warped voices + sound aura, resident environment autonomy */
  var mv = document.createElement("script"); mv.src = base + "browser-mind/mood-voice.js?v=43a"; document.head.appendChild(mv);
  var au = document.createElement("script"); au.src = base + "browser-mind/resident-autonomy.js?v=43a"; document.head.appendChild(au);
  try {
    if (window.ue && ue.shell && ue.shell.register) {
      ue.shell.register({
        show: function (c) {
          c.innerHTML = '<div class="town-cover"><div class="town-cover__rule"></div><div class="town-cover__title">GILDED STEEL TOWN</div>' +
            '<div class="town-cover__sub">Forging the room. First visit downloads the world once, then it is cached.</div><div class="town-cover__rule"></div></div>';
        },
        handoff: function () { return Promise.resolve(); }
      });
    }
  } catch (e) {}
})();
