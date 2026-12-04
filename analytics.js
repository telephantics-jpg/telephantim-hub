/**
 * Google Analytics 4 for telephantim.com
 * Measurement ID: window.TELEPHANTIM_GA_ID (set in api-config.js)
 * localhost / 127.0.0.1 / ::1 never send hits.
 * Virtual page_view is only sent on later world changes, not the first load
 * (gtag config already sends one page_view).
 */
(function () {
  function isLocalHost() {
    try {
      var h = (location.hostname || "").toLowerCase();
      return h === "localhost" || h === "127.0.0.1" || h === "[::1]" || h === "::1" || location.protocol === "file:";
    } catch (_) {
      return false;
    }
  }

  var id = window.TELEPHANTIM_GA_ID;
  if (!id || typeof id !== "string" || id.indexOf("G-") !== 0) {
    return;
  }
  if (isLocalHost()) {
    return;
  }

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = gtag;

  gtag("js", new Date());
  gtag("config", id, {
    send_page_view: true,
    anonymize_ip: true,
  });

  var s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
  document.head.appendChild(s);

  var firstSceneTracked = false;

  function trackScene(scene) {
    if (!scene || typeof gtag !== "function") return;
    gtag("event", "world_view", {
      event_category: "navigation",
      event_label: scene,
      world: scene,
    });
    // First scene is covered by the automatic page_view from gtag config.
    if (!firstSceneTracked) {
      firstSceneTracked = true;
      return;
    }
    gtag("event", "page_view", {
      page_path: "/" + (scene === "telephantim" ? "" : "#" + scene),
      page_title: "Telephantim · " + scene,
    });
  }

  window.addEventListener("telephantim-scene", function (e) {
    var scene = e.detail && e.detail.scene;
    if (scene) trackScene(scene);
  });

  document.addEventListener(
    "click",
    function (e) {
      var t = e.target && e.target.closest && e.target.closest("#btn-music, #btn-music-sheet, #sheet-toggle, .bio-link");
      if (!t || typeof gtag !== "function") return;
      var name = "ui_click";
      if (t.id === "btn-music" || t.id === "btn-music-sheet") name = "music_open";
      else if (t.id === "sheet-toggle") name = "sheet_toggle";
      else if (t.classList && t.classList.contains("bio-link")) name = "bio_link_click";
      gtag("event", name, {
        event_category: "engagement",
        event_label: t.id || t.href || "link",
      });
    },
    true
  );

  window.TelephantimAnalytics = { gtag: gtag, trackScene: trackScene, id: id };
})();
