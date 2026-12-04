/**
 * Bio page: fixed bg video/image + scrollable quote & links.
 */
import { BIO } from "./bio-config.js?v=v197-userplay";
import { PROFILE, SOCIALS, ICONS } from "./links.js";
import { hydrateSiteContent } from "./load-site.js";
function $(id) {
  return document.getElementById(id);
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function prefersReducedMotion() {
  return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

function setImageBg(url) {
  const img = $("bio-image");
  const video = $("bio-video");
  if (video) {
    video.pause();
    video.removeAttribute("src");
    video.load();
    video.hidden = true;
  }
  if (img) {
    img.hidden = false;
    img.style.backgroundImage = url ? `url("${url}")` : "";
    img.classList.toggle("has-media", !!url);
  }
}

function setVideoBg(url, poster) {
  const video = $("bio-video");
  const img = $("bio-image");
  if (img) img.hidden = true;
  if (!video || !url) {
    setImageBg(poster || BIO.image);
    return;
  }
  video.hidden = false;
  video.preload = "metadata";
  video.setAttribute("preload", "metadata");
  video.removeAttribute("autoplay");
  video.muted = true;
  video.defaultMuted = true;
  video.volume = 0;
  video.loop = true;
  video.playsInline = true;
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");
  video.setAttribute("muted", "muted");
  video.setAttribute("loop", "");
  video.setAttribute("autoplay", "");
  // Cache-bust so phones don't keep a stale Mind-Over-Hell clip
  const bust = String(url).includes("?") ? url : `${url}?v=v191-bio-bg`;
  if (poster) video.poster = poster;
  video.src = bust;
  const forceMute = () => {
    try {
      video.muted = true;
      video.defaultMuted = true;
      video.volume = 0;
    } catch (_) {}
  };
  forceMute();
  video.addEventListener("volumechange", forceMute);
  video.addEventListener("play", forceMute);
  const play = () => {
    forceMute();
    return video.play().catch(() => {});
  };
  const replay = () => {
    try {
      video.currentTime = 0;
    } catch (_) {}
    play();
  };
  video.onended = replay;
  video.addEventListener("loadeddata", play, { once: true });
  video.addEventListener("canplay", play, { once: true });
  // Mobile Safari: unlock muted loop on first tap if autoplay was blocked
  if (!video.__bioUnlockBound) {
    video.__bioUnlockBound = true;
    const unlock = () => {
      // Only on Bio — taps inside other tabs (e.g. Arcane) must not wake the hidden bg video
      if (document.body?.dataset?.scene !== "bio") return;
      forceMute();
      play();
    };
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("touchstart", unlock, { passive: true });
  }
  video.addEventListener(
    "error",
    () => {
      console.warn("Bio video failed, using image fallback");
      setImageBg(BIO.image || poster);
    },
    { once: true }
  );
  play();
}

const BIO_BG_VIDEO = "media/atlas-portrait.mp4";
const BIO_BG_STILL = "media/atlas-portrait.jpg";
const LEGACY_BIO_BG = /(?:^|\/)(?:bio-bg(?:-grok|-caduceus(?:-red|-wide|-portrait)?)?|mjolnir_loop_720|mjolnir_bg_poster)\.(?:mp4|jpe?g)$/i;

function isLegacyBioBg(url) {
  const path = String(url || "").split("?")[0];
  return !path || LEGACY_BIO_BG.test(path);
}

function applyMedia() {
  const mode = (BIO.mode || "auto").toLowerCase();
  let poster = BIO.poster || "";
  let image = BIO.image || "";
  let videoUrl = BIO.video || "";
  if (isLegacyBioBg(videoUrl)) videoUrl = BIO_BG_VIDEO;
  if (poster && isLegacyBioBg(poster)) poster = BIO_BG_STILL;
  if (image && isLegacyBioBg(image)) image = BIO_BG_STILL;
  if (prefersReducedMotion()) {
    setImageBg(poster || image || BIO_BG_STILL);
    return;
  }
  if (mode === "image") {
    setImageBg(image || poster);
    return;
  }
  if (mode === "video") {
    setVideoBg(videoUrl, poster || image);
    return;
  }
  if (videoUrl) setVideoBg(videoUrl, poster || image);
  else setImageBg(image || poster);
}

function renderQuote() {
  // Bio first section: fixed personal history from CMS / bio-config (not the rotating bank)
  const quoteEl = $("bio-quote-text");
  const byEl = $("bio-quote-by");
  const text = String(BIO.quote || "").trim();
  const by = String(BIO.quoteBy || "Telephantix").trim();
  if (quoteEl) {
    quoteEl.textContent = text;
    quoteEl.classList.add("bio-quote-story");
  }
  if (byEl) byEl.textContent = by ? `— ${by}` : "";
}

function renderProfile() {
  const av = $("bio-avatar");
  const name = $("bio-name");
  const handle = $("bio-handle");
  if (av && PROFILE.avatar) {
    av.src = PROFILE.avatar;
    av.alt = PROFILE.name || "Profile";
  }
  if (name) name.textContent = PROFILE.name || "Telephantix";
  if (handle) handle.textContent = PROFILE.handle || "";
  renderQuote();
}

/** Top-of-bio social chips (always visible — not buried under Support). */
function renderSocials() {
  const row = $("bio-socials");
  if (!row) return;
  const list = Array.isArray(SOCIALS) && SOCIALS.length
    ? SOCIALS.filter((s) => s && s.url)
    : [];
  if (!list.length) return; // keep static HTML fallback
  row.innerHTML = "";
  list.forEach((s) => {
    const a = document.createElement("a");
    const ico = s.icon || "in";
    a.className = `bio-social-chip ico-${escapeHtml(ico)}`;
    a.href = s.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.title = s.title + (s.subtitle ? ` · ${s.subtitle}` : "");
    if (ico === "spotify") {
      a.setAttribute("aria-label", a.title);
      a.innerHTML = "<svg viewBox=\"0 0 24 24\" width=\"22\" height=\"22\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z\"/></svg>";
    } else {
      a.textContent = ICONS[ico] || s.title.slice(0, 2);
    }
    row.appendChild(a);
  });
}

function renderLinks() {
  const host = $("bio-links");
  if (host) {
    host.innerHTML = "";
    host.hidden = true;
  }
  // Social chips stay on Bio. Support lives in the collapsible Pay sheet.
  // Featured and Worlds stay off this page.
  renderSocials();
}

function pauseMedia() {
  const video = $("bio-video");
  if (video && !video.hidden) video.pause();
}

function latestVideos() {
  return [...document.querySelectorAll(".bio-latest-video")];
}

function anyLatestPlaying() {
  return latestVideos().some((v) => v && !v.paused);
}

function pauseLatestVideos(except) {
  latestVideos().forEach((v) => {
    if (v && v !== except && !v.paused) v.pause();
  });
}

function resumeMedia() {
  const video = $("bio-video");
  if (anyLatestPlaying()) return;
  if (video && !video.hidden) video.play().catch(() => {});
}


function pauseFoldMedia(d) {
  if (!d) return;
  d.querySelectorAll("video.bio-latest-video, audio").forEach((v) => {
    try {
      if (!v.paused) v.pause();
    } catch (_) {}
    try {
      if (typeof activeMovie !== "undefined" && activeMovie === v) {
        movieUserPause = true;
        if (typeof releaseMovieSession === "function") releaseMovieSession();
        document.getElementById("movie-lock-audio")?.pause();
      }
    } catch (_) {}
  });
}

function wireVideoFolds() {
  document.querySelectorAll("details.video-fold").forEach((d) => {
    if (d.__tpFoldWired) return;
    d.__tpFoldWired = true;
    const sum = d.querySelector("summary");
    if (sum) {
      const onToggleClick = (e) => {
        if (e.target.closest("button, a, input, textarea, select, label")) return;
        e.preventDefault();
        e.stopPropagation();
        d.open = !d.open;
      };
      sum.addEventListener("click", onToggleClick);
    }
    d.addEventListener("toggle", () => {
      if (!d.open) pauseFoldMedia(d);
    });
  });
}


function wireLatestVideo() {
  document.querySelectorAll("[data-video-embed]").forEach((wrap) => {
    const latest = wrap.querySelector(".bio-latest-video");
    const playBtn = wrap.querySelector(".bio-latest-play");
    if (!latest || latest.__wired) return;
    latest.__wired = true;
    const showThumb = () => wrap.classList.remove("is-playing");
    const hideThumb = () => wrap.classList.add("is-playing");
    const start = () => {
      const fold = wrap.closest("details.video-fold");
      if (fold && !fold.open) return;
      hideThumb();
      pauseLatestVideos(latest);
      pauseMedia();
      latest.play().catch(() => showThumb());
    };
    const id = wrap.getAttribute("data-video-id");
    let seeking = false;
    latest.__viewCounted = false;

    const maybeCountView = () => {
      if (!id || latest.__viewCounted) return;
      const dur = latest.duration;
      if (!isFinite(dur) || dur <= 0) return;
      const short = dur < 60;
      const threshold = short ? Math.max(0, dur - 0.25) : 60;
      if (latest.currentTime + 0.05 >= threshold || (short && latest.ended)) {
        latest.__viewCounted = true;
        if (window.TelephantimVisitorCounter && window.TelephantimVisitorCounter.recordView) {
          window.TelephantimVisitorCounter.recordView(id);
        }
      }
    };

    playBtn?.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      start();
    });
    latest.addEventListener("seeking", () => {
      seeking = true;
    });
    latest.addEventListener("seeked", () => {
      maybeCountView();
      setTimeout(() => {
        seeking = false;
      }, 0);
    });
    latest.addEventListener("timeupdate", maybeCountView);
    latest.addEventListener("play", () => {
      const fold = wrap.closest("details.video-fold");
      if (fold && !fold.open) {
        try { latest.pause(); } catch (_) {}
        return;
      }
      hideThumb();
      pauseLatestVideos(latest);
      pauseMedia();
      if (seeking) return;
      // New start from the beginning can earn another view; pause/resume mid-stream cannot.
      if (latest.currentTime < 0.5) latest.__viewCounted = false;
      if (id && window.TelephantimVisitorCounter && window.TelephantimVisitorCounter.recordPlay) {
        window.TelephantimVisitorCounter.recordPlay(id);
      }
    });
    latest.addEventListener("pause", () => {
      if (latest.ended || latest.currentTime < 0.2) showThumb();
      if (latest.ended) return;
      resumeMedia();
    });
    latest.addEventListener("ended", () => {
      maybeCountView();
      showThumb();
      try {
        latest.currentTime = 0;
      } catch (_) {}
      resumeMedia();
    });
  });
}

function onScene(e) {
  const scene = e.detail?.scene;
  if (scene === "bio") {
    applyMedia();
    resumeMedia();
  } else {
    pauseMedia();
    pauseLatestVideos();
  }
}

async function wire() {
  // Paint socials immediately from defaults (HTML fallback already visible)
  try {
    renderSocials();
  } catch (_) {}
  try {
    await hydrateSiteContent();
  } catch (err) {
    console.warn("Bio CMS hydrate failed; using defaults", err);
  }
  renderProfile();
  renderSocials();
  renderLinks();
  applyMedia();
  wireLatestVideo();
  wireVideoFolds();
  window.addEventListener("telephantim-scene", onScene);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseMedia();
    else if (document.body?.dataset?.scene === "bio") resumeMedia();
  });
  // Landing on Arcane / Relics: keep the hidden Bio bg video paused
  if (document.body?.dataset?.scene !== "bio") {
    pauseMedia();
    const v = $("bio-video");
    v?.addEventListener("play", () => { if (document.body.dataset.scene !== "bio") v.pause(); });
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    wire();
  });
} else {
  wire();
}

window.TelephantimBio = { applyMedia, BIO, refresh: wire };
