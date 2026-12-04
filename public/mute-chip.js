/**
 * Draggable Mute chip — true global mute for every site audio source:
 * music <audio>, bio/relic videos, DJ Vox (speechSynthesis + WebAudio),
 * Sprite/relic SFX, studio/pets AudioContexts, and same-origin iframes
 * including Arcane Runes (Unity WebGL). Drag does not toggle (8px).
 * Position and on/off remembered in localStorage. Clamped on-screen.
 * On Mute: pause content videos and songs, suspend AudioContexts, cancel
 * speechSynthesis, and mute Arcane / Vox. Do not unload or reset streams.
 * Decorative background loops (#bio-video, #stage-bg-video) stay playing
 * but are always muted — Mute does not pause them. On Unmute: do not
 * auto-resume songs or videos (the visitor presses play again).
 * A visitor's own Play press (custom play button, native controls, music
 * chip, DJ Vox) turns global Mute OFF and plays that item with sound.
 * Mute still blocks programmatic / non-user starts only.
 */

(function () {
  var LS_ON = "tp_mute_on";
  var LS_POS = "tp_mute_btn_pos";
  var THRESH = 8;
  var muted = false;
  var btn = null;
  var drag = null;
  var trackedCtx = [];
  var hooksReady = false;
  var nativePlay =
    window.HTMLMediaElement && HTMLMediaElement.prototype.play
      ? HTMLMediaElement.prototype.play
      : null;


  function loadOn() {
    try {
      return localStorage.getItem(LS_ON) === "1";
    } catch (_) {
      return false;
    }
  }

  function saveOn() {
    try {
      localStorage.setItem(LS_ON, muted ? "1" : "0");
    } catch (_) {}
  }

  function isAudioContext(c) {
    if (!c) return false;
    try {
      if (typeof AudioContext !== "undefined" && c instanceof AudioContext) return true;
    } catch (_) {}
    try {
      if (typeof webkitAudioContext !== "undefined" && c instanceof webkitAudioContext) return true;
    } catch (_) {}
    return !!(c && typeof c.suspend === "function" && typeof c.resume === "function" && c.destination);
  }

  function isOffline(c) {
    try {
      if (typeof OfflineAudioContext !== "undefined" && c instanceof OfflineAudioContext) return true;
    } catch (_) {}
    try {
      if (typeof webkitOfflineAudioContext !== "undefined" && c instanceof webkitOfflineAudioContext) return true;
    } catch (_) {}
    return false;
  }

  function trackCtx(c) {
    if (!isAudioContext(c) || isOffline(c)) return;
    if (trackedCtx.indexOf(c) === -1) trackedCtx.push(c);
    masterFor(c);
  }

  var nativeConnect = window.AudioNode && AudioNode.prototype.connect;

  function masterFor(c) {
    if (!c || !c.destination) return null;
    if (!c.__tpMaster) {
      try {
        var g = c.createGain();
        g.gain.value = muted ? 0 : 1;
        if (nativeConnect) nativeConnect.call(g, c.destination);
        else g.connect(c.destination);
        c.__tpMaster = g;
      } catch (_) {
        return null;
      }
    }
    return c.__tpMaster;
  }

  function hookConnect() {
    if (!nativeConnect || nativeConnect.__tpMuteWrapped) return;
    AudioNode.prototype.connect = function (dest) {
      try {
        if (
          dest &&
          this.context &&
          !isOffline(this.context) &&
          typeof AudioDestinationNode !== "undefined" &&
          dest instanceof AudioDestinationNode
        ) {
          trackCtx(this.context);
          var master = masterFor(this.context);
          if (master && dest === this.context.destination && this !== master) {
            var args = Array.prototype.slice.call(arguments);
            args[0] = master;
            nativeConnect.apply(this, args);
            return dest;
          }
        }
      } catch (_) {}
      return nativeConnect.apply(this, arguments);
    };
    AudioNode.prototype.connect.__tpMuteWrapped = true;
  }

  function hookContextCtor() {
    var Native = window.AudioContext || window.webkitAudioContext;
    if (!Native || Native.__tpMuteWrapped) return;
    function Tracked(opts) {
      var c;
      if (opts === undefined) c = new Native();
      else c = new Native(opts);
      trackCtx(c);
      if (muted) {
        try {
          var g = masterFor(c);
          if (g) g.gain.value = 0;
          c.suspend();
        } catch (_) {}
      }
      return c;
    }
    try {
      Tracked.prototype = Native.prototype;
    } catch (_) {}
    Tracked.__tpMuteWrapped = true;
    try {
      window.AudioContext = Tracked;
    } catch (_) {}
    try {
      if (window.webkitAudioContext) window.webkitAudioContext = Tracked;
    } catch (_) {}
  }

  function hookResume(AC) {
    if (!AC || !AC.prototype || !AC.prototype.resume || AC.prototype.resume.__tpMuteWrapped) return;
    var nativeResume = AC.prototype.resume;
    AC.prototype.resume = function () {
      if (muted || this.__tpSiteMuted) {
        if (isUserPlayRequest(null)) {
          releaseMuteForUserPlay(null);
        } else {
          return Promise.resolve();
        }
      }
      return nativeResume.apply(this, arguments);
    };
    AC.prototype.resume.__tpMuteWrapped = true;
  }

  var userPlayUntil = 0;
  var userPlayEl = null;
  var userPlayAny = false;

  function markUserPlay(el, any) {
    userPlayEl = el || null;
    userPlayAny = !!any || !el;
    userPlayUntil = Date.now() + 2500;
  }

  function isUserPlayRequest(el) {
    if (Date.now() > userPlayUntil) return false;
    if (userPlayAny) return true;
    if (el && userPlayEl && (el === userPlayEl || el.id === userPlayEl.id)) return true;
    return false;
  }

  function releaseMuteForUserPlay(el) {
    if (!muted && !window.__TELEPHANTIM_MUTED) {
      if (el && !isDecorBg(el)) {
        try { el.muted = false; } catch (_) {}
      }
      return;
    }
    muted = false;
    saveOn();
    if (el && !isDecorBg(el)) {
      el.__tpMuteForced = false;
      try { el.muted = false; } catch (_) {}
      delete el.__tpMuteRestore;
      delete el.__tpWasPlaying;
    }
    applyAll();
    if (el && !isDecorBg(el)) {
      try { el.muted = false; } catch (_) {}
    }
  }

  function mediaFromPlayControl(t) {
    if (!t || !t.closest) return null;
    if (t.closest("#tp-mute-btn")) return null;
    if (t.closest("#bio-video, #stage-bg-video")) return null;
    var media = t.closest("video, audio");
    if (media && !isDecorBg(media)) return { kind: "media", el: media, any: false };
    var playBtn = t.closest(".bio-latest-play");
    if (playBtn) {
      var wrap = playBtn.closest("[data-video-embed]");
      var v = wrap ? wrap.querySelector(".bio-latest-video") : null;
      return { kind: "playbtn", el: v, any: false };
    }
    if (t.closest("#btn-music, #music-dj, #music-prev, #music-next, #music-mini-prev, #music-mini-next, #music-suno-link")) {
      var a = document.getElementById("music-audio");
      var b = document.getElementById("music-audio-b");
      return { kind: "music", el: a || b, any: true };
    }
    if (t.closest("#music-track-list") && !t.closest("#music-search, #music-min, #music-max, #music-close")) {
      var a2 = document.getElementById("music-audio");
      var b2 = document.getElementById("music-audio-b");
      return { kind: "music", el: a2 || b2, any: true };
    }
    return null;
  }

  function onUserPlayGesture(e) {
    if (!e || e.isTrusted === false) return;
    if (e.type === "keydown" && e.key !== " " && e.key !== "Enter" && e.key !== "Spacebar") return;
    var hit = mediaFromPlayControl(e.target);
    if (!hit) return;
    markUserPlay(hit.el, hit.any || hit.kind === "playbtn" || hit.kind === "music");
    // Explicit play controls turn Mute off immediately so Vox/music can start.
    if (muted && (hit.kind === "playbtn" || hit.kind === "music")) {
      releaseMuteForUserPlay(hit.el);
    }
  }

  function hookUserPlayGestures() {
    if (hookUserPlayGestures.__wired) return;
    hookUserPlayGestures.__wired = true;
    var opts = { capture: true };
    document.addEventListener("pointerdown", onUserPlayGesture, opts);
    document.addEventListener("click", onUserPlayGesture, opts);
    document.addEventListener("keydown", onUserPlayGesture, opts);
  }

  function hookSpeech() {

    var proto = window.SpeechSynthesis && SpeechSynthesis.prototype;
    if (!proto || !proto.speak || proto.speak.__tpMuteWrapped) return;
    var nativeSpeak = proto.speak;
    proto.speak = function (utterance) {
      if (muted || window.__TELEPHANTIM_MUTED) {
        if (isUserPlayRequest(null)) releaseMuteForUserPlay(null);
        else return;
      }
      return nativeSpeak.call(this, utterance);
    };
    proto.speak.__tpMuteWrapped = true;
  }

  function hookMediaPlay() {
    if (!nativePlay || !window.HTMLMediaElement) return;
    if (HTMLMediaElement.prototype.play.__tpMuteWrapped) return;
    HTMLMediaElement.prototype.play = function () {
      if (isDecorBg(this)) {
        forceDecorSilent(this);
        return nativePlay.apply(this, arguments);
      }
      if (muted || window.__TELEPHANTIM_MUTED) {
        if (isUserPlayRequest(this)) {
          releaseMuteForUserPlay(this);
          return nativePlay.apply(this, arguments);
        }
        silenceEl(this);
        return Promise.reject(
          typeof DOMException === "function"
            ? new DOMException("The play() request was interrupted by site mute", "AbortError")
            : new Error("play interrupted by site mute")
        );
      }
      return nativePlay.apply(this, arguments);
    };
    HTMLMediaElement.prototype.play.__tpMuteWrapped = true;
  }

  function hookAudioCtor() {
    var Native = window.Audio;
    if (!Native || Native.__tpMuteWrapped) return;
    function Wrapped(src) {
      var a = src === undefined ? new Native() : new Native(src);
      hookEl(a);
      if (muted) silenceEl(a);
      return a;
    }
    Wrapped.__tpMuteWrapped = true;
    try {
      Wrapped.prototype = Native.prototype;
    } catch (_) {}
    try {
      window.Audio = Wrapped;
    } catch (_) {}
  }

  function mediaEls(doc) {
    doc = doc || document;
    try {
      return Array.prototype.slice.call(doc.querySelectorAll("video, audio"));
    } catch (_) {
      return [];
    }
  }

  function isDecorBg(el) {
    if (!el) return false;
    var id = el.id || "";
    return id === "bio-video" || id === "stage-bg-video";
  }

  function forceDecorSilent(el) {
    if (!el) return;
    try {
      el.muted = true;
      el.defaultMuted = true;
      el.volume = 0;
      el.setAttribute("muted", "muted");
    } catch (_) {}
  }

  function shouldResumeDecor(el) {
    if (!el) return false;
    var scene = (document.body && document.body.dataset && document.body.dataset.scene) || "";
    if (el.id === "bio-video") return scene === "bio";
    if (el.id === "stage-bg-video") return scene === "telephantim";
    return false;
  }

  function silenceEl(el) {
    if (!el) return;
    // Decorative loops stay playing, always muted. Do not pause them.
    if (isDecorBg(el)) {
      forceDecorSilent(el);
      return;
    }
    if (!el.__tpMuteForced) {
      try {
        el.__tpMuteRestore = !el.muted;
      } catch (_) {
        el.__tpMuteRestore = true;
      }
      try {
        el.muted = true;
      } catch (_) {}
      el.__tpMuteForced = true;
    }
    try {
      if (!el.paused) el.__tpWasPlaying = true;
    } catch (_) {}
    // Pause content only — keep src, preload, buffer and currentTime
    // so play resumes instantly from here when the visitor presses play.
    try {
      el.pause();
    } catch (_) {}
  }

  function restoreEl(el) {
    if (!el || !el.__tpMuteForced) return;
    el.__tpMuteForced = false;
    if (isDecorBg(el)) {
      forceDecorSilent(el);
      delete el.__tpWasPlaying;
      delete el.__tpMuteRestore;
      return;
    }
    if (el.__tpMuteRestore) {
      try {
        el.muted = false;
      } catch (_) {}
    }
    delete el.__tpMuteRestore;
    delete el.__tpWasPlaying;
    // Do not auto-resume songs or videos — the visitor presses play again.
  }

  function hookEl(el) {
    if (!el || el.__tpMuteHook) return;
    el.__tpMuteHook = true;
    el.addEventListener("play", function () {
      if (isDecorBg(el)) forceDecorSilent(el);
      else if (muted) {
        if (isUserPlayRequest(el)) releaseMuteForUserPlay(el);
        else silenceEl(el);
      }
    });
    el.addEventListener("volumechange", function () {
      if (isDecorBg(el)) forceDecorSilent(el);
      else if (muted && !el.muted) {
        try {
          el.muted = true;
        } catch (_) {}
      }
    });
  }

  function hookAll(doc) {
    mediaEls(doc).forEach(hookEl);
  }

  function setCtxMuted(c, on) {
    if (!isAudioContext(c) || isOffline(c)) return;
    try {
      var g = masterFor(c);
      if (g) {
        try {
          g.gain.cancelScheduledValues(c.currentTime);
        } catch (_) {}
        try {
          g.gain.setValueAtTime(on ? 0 : 1, c.currentTime);
        } catch (_) {}
        g.gain.value = on ? 0 : 1;
      }
    } catch (_) {}
    if (on) {
      c.__tpWasRunning = c.state === "running" || c.__tpWasRunning === true;
      c.__tpSiteMuted = true;
      try {
        if (c.state === "running") c.suspend();
      } catch (_) {}
    } else {
      // Restore gain so the next user play() has sound, but do not
      // auto-resume the context — the visitor starts playback again.
      c.__tpSiteMuted = false;
      c.__tpWasRunning = false;
    }
  }

  function collectContexts(w) {
    var out = [];
    function add(c) {
      if (isAudioContext(c) && !isOffline(c) && out.indexOf(c) === -1) out.push(c);
    }
    if (!w || w === window) {
      trackedCtx.forEach(add);
    }
    try {
      add(w.__teleVoxCtx);
    } catch (_) {}
    try {
      var n = 0;
      for (var k in w) {
        if (n++ > 400) break;
        try {
          add(w[k]);
        } catch (_) {}
      }
    } catch (_) {}
    return out;
  }

  function sameOriginWindows() {
    var list = [window];
    function walk(doc, depth) {
      if (!doc || depth > 3) return;
      var frames;
      try {
        frames = doc.querySelectorAll("iframe");
      } catch (_) {
        return;
      }
      for (var i = 0; i < frames.length; i++) {
        var f = frames[i];
        var cw = null;
        try {
          cw = f.contentWindow;
          if (!cw || !cw.document) cw = null;
        } catch (_) {
          cw = null;
        }
        if (!cw) continue;
        if (list.indexOf(cw) === -1) {
          list.push(cw);
          try {
            walk(cw.document, depth + 1);
          } catch (_) {}
        }
      }
    }
    walk(document, 0);
    return list;
  }

  function postToFrame(w) {
    try {
      w.postMessage(
        { source: "telephantim-hub", type: muted ? "site-mute" : "site-unmute" },
        "*"
      );
      w.postMessage(
        { source: "telephantim-hub", type: muted ? "arcane-mute" : "arcane-unmute" },
        "*"
      );
    } catch (_) {}
  }

  function applyInWindow(w) {
    try {
      w.__TELEPHANTIM_MUTED = muted;
    } catch (_) {}
    try {
      if (w.__arcaneHub && typeof w.__arcaneHub.setSiteMuted === "function") {
        w.__arcaneHub.setSiteMuted(muted);
      }
    } catch (_) {}
    postToFrame(w);
    var doc;
    try {
      doc = w.document;
    } catch (_) {
      return;
    }
    if (doc) {
      hookAll(doc);
      mediaEls(doc).forEach(function (el) {
        if (muted) silenceEl(el);
        else restoreEl(el);
      });
    }
    try {
      if (muted && w.speechSynthesis) w.speechSynthesis.cancel();
    } catch (_) {}
    // Arcane's own hub handles Unity AudioContexts (game stays running).
    if (!(w.__arcaneHub && typeof w.__arcaneHub.setSiteMuted === "function")) {
      collectContexts(w).forEach(function (c) {
        setCtxMuted(c, muted);
      });
    }
  }

  function applyAll() {
    document.documentElement.classList.toggle("tp-site-muted", muted);
    window.__TELEPHANTIM_MUTED = muted;
    sameOriginWindows().forEach(applyInWindow);
    // Bio / Relics decorative loops must never be audible, even with the chip off.
    ["bio-video", "stage-bg-video"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      forceDecorSilent(el);
      if (!shouldResumeDecor(el)) {
        // Off-scene decorative loop (e.g. Relics bg while on Bio) stays paused.
        if (!el.paused) {
          try { el.pause(); } catch (_) {}
        }
        return;
      }
      // On the active scene, keep the silent loop playing — even while muted.
      if (el.paused && nativePlay) {
        try { nativePlay.call(el).catch(function () {}); } catch (_) {}
      }
    });
    paint();
  }

  function installHooks() {
    if (hooksReady) return;
    hooksReady = true;
    hookConnect();
    hookContextCtor();
    hookResume(window.AudioContext);
    hookResume(window.webkitAudioContext);
    hookSpeech();
    hookMediaPlay();
    hookAudioCtor();
    hookUserPlayGestures();
  }

  function paint() {
    if (!btn) return;
    btn.classList.toggle("on", muted);
    btn.textContent = muted ? "Muted" : "Mute";
    btn.setAttribute("aria-pressed", muted ? "true" : "false");
    btn.title = muted
      ? "Muted — tap to turn sound back on"
      : "Mute — instantly silence all site audio";
    btn.setAttribute("aria-label", btn.title);
  }

  function clamp(x, y) {
    var w = btn.offsetWidth || 72;
    var h = btn.offsetHeight || 36;
    var maxX = Math.max(4, window.innerWidth - w - 4);
    var maxY = Math.max(4, window.innerHeight - h - 4);
    return [Math.max(4, Math.min(maxX, x)), Math.max(4, Math.min(maxY, y))];
  }

  function placeFromStorage() {
    var x = 12;
    var y = Math.max(12, window.innerHeight - 96);
    try {
      var sp = JSON.parse(localStorage.getItem(LS_POS) || "null");
      if (sp && isFinite(sp.fx) && isFinite(sp.fy)) {
        x = sp.fx * window.innerWidth;
        y = sp.fy * window.innerHeight;
      }
    } catch (_) {}
    var p = clamp(x, y);
    btn.style.left = Math.round(p[0]) + "px";
    btn.style.top = Math.round(p[1]) + "px";
    btn.style.right = "auto";
    btn.style.bottom = "auto";
  }

  function savePos() {
    var r = btn.getBoundingClientRect();
    try {
      localStorage.setItem(
        LS_POS,
        JSON.stringify({
          fx: r.left / Math.max(1, window.innerWidth),
          fy: r.top / Math.max(1, window.innerHeight),
        })
      );
    } catch (_) {}
  }

  function toggle() {
    muted = !muted;
    saveOn();
    applyAll();
  }

  function snapshot() {
    var media = mediaEls(document).map(function (el) {
      var ns = null, t0 = null;
      try { ns = el.networkState; } catch (_) {}
      try { t0 = el.currentTime; } catch (_) {}
      return {
        id: el.id || el.className || el.tagName,
        muted: !!el.muted,
        paused: !!el.paused,
        forced: !!el.__tpMuteForced,
        networkState: ns,
        currentTime: t0,
        wasPlaying: !!el.__tpWasPlaying,
        held: !!el.__tpMediaHold,
      };
    });
    var ctxs = collectContexts(window).map(function (c) {
      var g = c.__tpMaster && c.__tpMaster.gain && c.__tpMaster.gain.value;
      return { state: c.state, gain: g, siteMuted: !!c.__tpSiteMuted };
    });
    var speaking = false;
    try {
      speaking = !!(window.speechSynthesis && window.speechSynthesis.speaking);
    } catch (_) {}
    var frames = [];
    sameOriginWindows().forEach(function (w) {
      if (w === window) return;
      try {
        var rec = {
          href: w.location && w.location.href,
          siteMuted: !!(w.__arcaneHub && w.__arcaneHub.siteMuted),
          arcaneMuted: !!(w.__arcaneHub && w.__arcaneHub.muted),
          audio: w.__arcaneHub && w.__arcaneHub.audio,
          speaking: !!(w.speechSynthesis && w.speechSynthesis.speaking),
          media: mediaEls(w.document).map(function (el) {
            return { id: el.id || el.tagName, muted: !!el.muted, paused: !!el.paused };
          }),
          ctxs: collectContexts(w).map(function (c) {
            var g = c.__hubMaster
              ? c.__hubMaster.gain.value
              : c.__tpMaster
                ? c.__tpMaster.gain.value
                : null;
            return { state: c.state, gain: g };
          }),
        };
        frames.push(rec);
      } catch (_) {}
    });
    return {
      muted: muted,
      flag: !!window.__TELEPHANTIM_MUTED,
      speaking: speaking,
      media: media,
      ctxs: ctxs,
      frames: frames,
    };
  }

  function boot() {
    if (document.getElementById("tp-mute-btn")) return;
    installHooks();
    muted = loadOn();
    btn = document.createElement("button");
    btn.type = "button";
    btn.id = "tp-mute-btn";
    btn.className = "btn-chip";
    btn.style.touchAction = "none";
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (btn.__skip) {
        btn.__skip = 0;
        return;
      }
      toggle();
    });
    btn.addEventListener("pointerdown", function (e) {
      if (e.button != null && e.button !== 0) return;
      var r = btn.getBoundingClientRect();
      drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: r.left, oy: r.top, on: false };
    });
    btn.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.sx;
      var dy = e.clientY - drag.sy;
      if (!drag.on && Math.hypot(dx, dy) > THRESH) {
        drag.on = true;
        try {
          btn.setPointerCapture(e.pointerId);
        } catch (_) {}
      }
      if (drag.on) {
        var p = clamp(drag.ox + dx, drag.oy + dy);
        btn.style.left = Math.round(p[0]) + "px";
        btn.style.top = Math.round(p[1]) + "px";
        btn.style.right = "auto";
        btn.style.bottom = "auto";
      }
    });
    function endDrag(e) {
      if (!drag) return;
      var d = drag;
      drag = null;
      if (!d.on) return;
      btn.__skip = 1;
      setTimeout(function () {
        btn.__skip = 0;
      }, 400);
      savePos();
    }
    btn.addEventListener("pointerup", endDrag);
    btn.addEventListener("pointercancel", endDrag);
    document.body.appendChild(btn);
    paint();
    placeFromStorage();
    applyAll();
    hookAll(document);
    var obs = new MutationObserver(function () {
      hookAll(document);
      if (muted) mediaEls(document).forEach(silenceEl);
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener(
      "load",
      function (e) {
        var t = e.target;
        if (t && t.tagName === "IFRAME" && muted) applyAll();
      },
      true
    );
    setInterval(function () {
      if (!muted) return;
      applyAll();
    }, 400);
    addEventListener("resize", function () {
      placeFromStorage();
    });
    window.TPMute = {
      on: function () {
        return muted;
      },
      set: function (v) {
        if (muted !== !!v) toggle();
      },
      snapshot: snapshot,
    };
  }

  installHooks();

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
