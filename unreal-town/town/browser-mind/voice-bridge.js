export class BrowserVoiceBridge {
  constructor(onHeard) {
    this.onHeard = onHeard || (() => {});
    this._boundHeard = null;
    this._recognition = null;
    this.listening = false;
  }

  attach(win = typeof window !== "undefined" ? window : null) {
    if (!win) return;
    this._win = win;
    this._boundHeard = (ev) => {
      const text = (ev?.detail?.text || "").trim();
      if (text) this.onHeard(text, { source: ev?.detail?.source || "mic" });
    };
    win.addEventListener("ah:heard", this._boundHeard);
    win.TPTalk = win.TPTalk || {};
    const prevHear = win.TPTalk.hear;
    win.TPTalk.hear = (text, meta = {}) => {
      const clean = (text || "").trim();
      if (clean) this.onHeard(clean, { source: meta.src || meta.source || "mic" });
      if (typeof prevHear === "function") { try { prevHear(text, meta); } catch {} }
    };
  }

  detach() {
    if (this._win && this._boundHeard) { this._win.removeEventListener("ah:heard", this._boundHeard); this._boundHeard = null; }
    this.stopMic();
  }

  toggleMic() {
    if (this.listening) { this.stopMic(); return false; }
    const SR = this._win && (this._win.SpeechRecognition || this._win.webkitSpeechRecognition);
    if (!SR) return false;
    const rec = new SR();
    rec.continuous = true; rec.interimResults = true; rec.lang = "en-US";
    const tell = (speaking) => { try { this._win.dispatchEvent(new CustomEvent("town:user-speaking", { detail: { speaking } })); } catch {} };
    rec.onspeechstart = () => tell(true);
    rec.onerror = (ev) => {
      const err = ev && ev.error ? String(ev.error) : "";
      if (err === "not-allowed" || err === "service-not-allowed") { this.listening = false; }
    };
    rec.onresult = (e) => {
      // v11: interim results mean Joshua is talking -> residents hold their chatter and yield.
      let interim = "", finals = "";
      const start = typeof e.resultIndex === "number" ? e.resultIndex : 0;
      for (let i = start; i < e.results.length; i++) {
        const r = e.results[i];
        const t = (r && r[0] && r[0].transcript) || "";
        if (r && r.isFinal) finals += " " + t; else interim += " " + t;
      }
      if (interim.trim()) tell(true);
      finals = finals.trim();
      if (finals) { tell(false); this.onHeard(finals, { source: "mic" }); }
    };
    rec.onspeechend = () => tell(false);
    rec.onend = () => {
      // v12d: while resident TTS plays on mobile the mic is paused for audio focus; keep logical state and don't restart yet
      if (this.listening && this.pausedForTts) return;
      if (this.listening) {
        setTimeout(() => { if (this.listening && this._recognition === rec) { try { rec.start(); } catch {} } }, 350);
      }
    };
    if (this.pausedForTts) { this._recognition = rec; this.listening = true; return true; }
    this._recognition = rec; this.listening = true; rec.start();
    return true;
  }

  // v12d: mobile half-duplex handoff helpers (town-hud drives the actual handoff)
  pauseForTts() {
    this.pausedForTts = true;
    if (this._recognition) { try { this._recognition.abort(); } catch { try { this._recognition.stop(); } catch {} } }
  }
  resumeAfterTts() {
    this.pausedForTts = false;
    const rec = this._recognition;
    if (this.listening && rec) setTimeout(() => { if (this.listening && !this.pausedForTts) { try { rec.start(); } catch {} } }, 250);
  }

  stopMic() {
    this.listening = false; this.pausedForTts = false;
    if (this._recognition) { try { this._recognition.stop(); } catch {} this._recognition = null; }
  }

  speak(text, voiceProfile = { pitch: 1.0, rate: 1.0 }, womanId = null) {
    const clean = (text || "").trim();
    if (!clean) return false;
    const win = this._win || (typeof window !== "undefined" ? window : null);
    if (!win || !win.speechSynthesis || typeof win.SpeechSynthesisUtterance === "undefined") return false;
    try {
      const utter = new win.SpeechSynthesisUtterance(clean);
      utter.pitch = voiceProfile?.pitch ?? 1.0;
      utter.rate = voiceProfile?.rate ?? 1.0;
      utter.onstart = () => { try { win.dispatchEvent(new CustomEvent("ah:speaking:start", { detail: { womanId, text: clean } })); } catch {} };
      utter.onend = () => { try { win.dispatchEvent(new CustomEvent("ah:speaking:end", { detail: { womanId } })); } catch {} };
      win.speechSynthesis.speak(utter);
      return true;
    } catch { return false; }
  }
}
