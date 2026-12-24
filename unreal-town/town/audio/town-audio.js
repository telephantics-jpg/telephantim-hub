// Drop-in zero-dependency Web Audio manager for UnrealTownWeb (Agent Alpha)
export class UnrealTownAudio {
  constructor(baseUrl = "./audio/") {
    this.baseUrl = baseUrl.endsWith("/") ? baseUrl : baseUrl + "/";
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.musicEl = null;
    this.musicStarted = false;
    this.muted = false;
    this.buffers = new Map();
    this.sfxMap = {
      buildPlace: "sfx/sfx-build-place",
      buildBlueprint: "sfx/sfx-build-blueprint",
      buildComplete: "sfx/sfx-build-complete",
      buildRotate: "sfx/sfx-build-rotate",
      buildRemove: "sfx/sfx-build-remove",
      beingSpawn: "sfx/sfx-being-spawn",
      residentGreet: "sfx/sfx-resident-greet",
      doorOpen: "sfx/sfx-door-open",
      doorClose: "sfx/sfx-door-close",
      uiClick: "sfx/sfx-ui-click",
      uiHover: "sfx/sfx-ui-hover",
      uiConfirm: "sfx/sfx-ui-confirm",
      uiBack: "sfx/sfx-ui-back",
      talkOn: "sfx/sfx-talk-on",
      talkOff: "sfx/sfx-talk-off",
      footstepStone: ["sfx/sfx-footstep-stone-01", "sfx/sfx-footstep-stone-02"],
      footstepWood: ["sfx/sfx-footstep-wood-01", "sfx/sfx-footstep-wood-02"],
    };
  }

  _ext() {
    if (typeof document === "undefined") return ".ogg";
    const a = document.createElement("audio");
    return a.canPlayType && a.canPlayType("audio/ogg; codecs=vorbis") ? ".ogg" : ".mp3";
  }

  unlock() {
    if (!this.ctx && typeof window !== "undefined") {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.85;
        this.master.connect(this.ctx.destination);
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.42;
        this.musicGain.connect(this.master);
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.85;
        this.sfxGain.connect(this.master);
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (!this.musicStarted) this.startTownGroove();
  }

  attachAutoUnlock(win = typeof window !== "undefined" ? window : null) {
    if (!win) return;
    const go = () => {
      this.unlock();
      win.removeEventListener("pointerdown", go);
      win.removeEventListener("keydown", go);
    };
    win.addEventListener("pointerdown", go, { passive: true });
    win.addEventListener("keydown", go, { passive: true });
    // Duck music cleanly while residents speak aloud
    win.addEventListener("ah:speaking:start", () => this.duckMusic(true));
    win.addEventListener("ah:speaking:end", () => this.duckMusic(false));
  }

  startTownGroove() {
    if (typeof Audio === "undefined" || this.musicStarted) return;
    this.musicStarted = true;
    const el = new Audio(this.baseUrl + "town-twilight-groove" + this._ext());
    el.loop = true;
    el.volume = this.muted ? 0 : 0.35;
    if (this.ctx && this.musicGain) {
      try {
        const src = this.ctx.createMediaElementSource(el);
        src.connect(this.musicGain);
        el.volume = 1.0;
      } catch {}
    }
    el.play().catch(() => { this.musicStarted = false; });
    this.musicEl = el;
  }

  // Wild twist: gently shift groove tempo with average town mood (0..100)
  setTownMood(avgMood = 50) {
    if (!this.musicEl) return;
    const clamped = Math.max(0, Math.min(100, avgMood));
    this.musicEl.playbackRate = 0.95 + (clamped / 100) * 0.11;
  }

  duckMusic(ducked) {
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(ducked ? 0.14 : 0.42, this.ctx.currentTime, 0.12);
    } else if (this.musicEl) {
      this.musicEl.volume = this.muted ? 0 : (ducked ? 0.12 : 0.35);
    }
  }

  setMuted(muted) {
    this.muted = !!muted;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.05);
    if (this.musicEl && !this.master) this.musicEl.volume = this.muted ? 0 : 0.35;
  }

  async play(key, volume = 1.0) {
    if (this.muted) return;
    this.unlock();
    const entry = this.sfxMap[key];
    if (!entry) return;
    const stem = Array.isArray(entry) ? entry[Math.floor(Math.random() * entry.length)] : entry;
    const url = this.baseUrl + stem + this._ext();
    if (!this.ctx || !this.sfxGain) {
      const a = new Audio(url);
      a.volume = Math.min(1, volume * 0.75);
      a.play().catch(() => {});
      return;
    }
    let buf = this.buffers.get(url);
    if (!buf) {
      try {
        const res = await fetch(url);
        buf = await this.ctx.decodeAudioData(await res.arrayBuffer());
        this.buffers.set(url, buf);
      } catch { return; }
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.value = volume;
    src.connect(g);
    g.connect(this.sfxGain);
    src.start();
  }
}
