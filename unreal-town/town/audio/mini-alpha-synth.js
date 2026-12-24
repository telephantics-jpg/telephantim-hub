// Mini Alpha: zero-dependency Web Audio synth + Sound-to-Sculpture generator for UnrealTownWeb (Agent Alpha)
export const MINI_ALPHA_SCALES = {
  dorian:     [0, 2, 3, 5, 7, 9, 10],
  phrygian:   [0, 1, 3, 5, 7, 8, 10],
  pentatonic: [0, 3, 5, 7, 10],
  lydian:     [0, 2, 4, 6, 7, 9, 11],
  minor:      [0, 2, 3, 5, 7, 8, 10],
};

export const MINI_ALPHA_PRESETS = {
  deepSub:      { wave: "sine",     overtone: "triangle", overtoneMix: 0.25, cutoff: 420,  attack: 0.015, decay: 0.35, gain: 0.42, palette: "gunmetal" },
  gildedRhodes: { wave: "sine",     overtone: "sine",     overtoneMix: 0.22, cutoff: 1900, attack: 0.02,  decay: 0.65, gain: 0.28, palette: "gold" },
  emberPower:   { wave: "sawtooth", overtone: "square",   overtoneMix: 0.30, cutoff: 1450, attack: 0.008, decay: 0.28, gain: 0.24, palette: "ember" },
  hypnoticArp:  { wave: "triangle", overtone: "sine",     overtoneMix: 0.35, cutoff: 2600, attack: 0.006, decay: 0.22, gain: 0.22, palette: "steel" },
  steelChime:   { wave: "sine",     overtone: "triangle", overtoneMix: 0.40, cutoff: 3600, attack: 0.004, decay: 0.55, gain: 0.20, palette: "gold" },
  dubPulse:     { wave: "triangle", overtone: "sine",     overtoneMix: 0.18, cutoff: 680,  attack: 0.01,  decay: 0.30, gain: 0.35, palette: "deep_red" },
};

function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function m2f(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Pure deterministic composer + Sound-to-Sculpture math spec (safe in Node & Browser)
export function composeMiniAlphaPiece({
  residentId = "ani",
  mood = "inspired",
  bpm = null,
  scale = null,
  preset = null,
  seed = Date.now(),
} = {}) {
  const rand = mulberry32(typeof seed === "number" ? seed : [...String(seed)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  const moodMap = {
    chill:    { bpm: 84,  scale: "dorian",     preset: "gildedRhodes", root: 50 },
    calm:     { bpm: 80,  scale: "lydian",     preset: "steelChime",   root: 50 },
    inspired: { bpm: 96,  scale: "dorian",     preset: "hypnoticArp",  root: 50 },
    daring:   { bpm: 112, scale: "phrygian",   preset: "emberPower",   root: 45 },
    proud:    { bpm: 102, scale: "pentatonic", preset: "deepSub",      root: 45 },
    playful:  { bpm: 106, scale: "pentatonic", preset: "dubPulse",     root: 50 },
  };
  const base = moodMap[String(mood).toLowerCase()] || moodMap.inspired;
  const finalBpm = bpm || base.bpm;
  const finalScaleName = scale && MINI_ALPHA_SCALES[scale] ? scale : base.scale;
  const finalPresetName = preset && MINI_ALPHA_PRESETS[preset] ? preset : base.preset;
  const intervals = MINI_ALPHA_SCALES[finalScaleName];
  const root = base.root;

  // Build 16-step groove: bass, lead/arp, kick, rim
  const steps = [];
  for (let i = 0; i < 16; i++) {
    const kick = i === 0 || i === 8 || (i === 10 && rand() > 0.35) || (i === 6 && rand() > 0.65);
    const rim = i === 4 || i === 12 || (i === 14 && rand() > 0.6);
    const bassHit = i === 0 || i === 6 || i === 8 || i === 11 || (rand() > 0.72);
    const leadHit = i % 2 === 0 ? rand() > 0.32 : rand() > 0.58;
    const degB = intervals[Math.floor(rand() * Math.min(4, intervals.length))];
    const degL = intervals[Math.floor(rand() * intervals.length)];
    const bassNote = bassHit ? (root - 12 + degB) : null;
    const leadNote = leadHit ? (root + 12 + degL + (rand() > 0.8 ? 12 : 0)) : null;
    const energy = (kick ? 0.45 : 0) + (rim ? 0.25 : 0) + (bassNote ? 0.2 : 0) + (leadNote ? 0.25 : 0);
    steps.push({ step: i, kick, rim, bassNote, leadNote, energy: Number(Math.min(1, energy).toFixed(3)) });
  }

  // Sound-to-Sculpture: derive deterministic 3D math-monument parameters from the beat
  const activeLeads = steps.filter(s => s.leadNote !== null);
  const avgEnergy = steps.reduce((a, s) => a + s.energy, 0) / 16;
  const noteSpread = activeLeads.length
    ? (Math.max(...activeLeads.map(s => s.leadNote)) - Math.min(...activeLeads.map(s => s.leadNote)))
    : 7;
  const presetObj = MINI_ALPHA_PRESETS[finalPresetName];
  const sculptureSpec = {
    shapeFamily: finalPresetName === "emberPower" ? "twisted_obelisk"
      : finalPresetName === "steelChime" ? "resonant_arch"
      : finalPresetName === "gildedRhodes" ? "tiered_lantern"
      : "harmonic_spire",
    symmetry: Math.max(3, Math.min(8, 3 + (activeLeads.length % 6))), // angular facet count (never kaleidoscope)
    tierCount: Math.max(3, Math.min(9, Math.round(3 + avgEnergy * 6))),
    twistRad: Number(((noteSpread / 24) * Math.PI * 0.85).toFixed(3)),
    ridgeAmp: Number((0.12 + avgEnergy * 0.34).toFixed(3)),
    baseRadius: Number((0.65 + (finalBpm - 75) / 140).toFixed(3)),
    height: Number((2.2 + avgEnergy * 2.4).toFixed(3)),
    palette: presetObj.palette, // gunmetal | gold | ember | steel | deep_red (zero black/purple)
    stepEnergies: steps.map(s => s.energy),
  };

  return {
    id: `ma_${residentId}_${Math.abs(seed % 100000)}`,
    residentId,
    mood,
    bpm: finalBpm,
    scale: finalScaleName,
    preset: finalPresetName,
    steps,
    sculptureSpec,
  };
}

export class MiniAlphaSynth {
  constructor(audioCtx = null) {
    this.ctx = audioCtx;
    this._timer = null;
    this.playing = false;
  }

  _ensureCtx() {
    if (!this.ctx && typeof window !== "undefined") {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  _triggerTone(midi, presetName, when, dur, gainScale = 1.0) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const p = MINI_ALPHA_PRESETS[presetName] || MINI_ALPHA_PRESETS.gildedRhodes;
    const freq = m2f(midi);
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const env = ctx.createGain();
    osc1.type = p.wave; osc1.frequency.setValueAtTime(freq, when);
    osc2.type = p.overtone; osc2.frequency.setValueAtTime(freq * 2, when);
    const g2 = ctx.createGain(); g2.gain.value = p.overtoneMix;
    filt.type = "lowpass"; filt.frequency.setValueAtTime(p.cutoff, when);
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(p.gain * gainScale, when + p.attack);
    env.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(p.decay, dur));
    osc1.connect(filt); osc2.connect(g2); g2.connect(filt);
    filt.connect(env); env.connect(ctx.destination);
    osc1.start(when); osc2.start(when);
    const stopAt = when + Math.max(p.decay, dur) + 0.04;
    osc1.stop(stopAt); osc2.stop(stopAt);
  }

  _triggerKick(when) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(125, when);
    osc.frequency.exponentialRampToValueAtTime(44, when + 0.09);
    env.gain.setValueAtTime(0.32, when);
    env.gain.exponentialRampToValueAtTime(0.0001, when + 0.16);
    osc.connect(env); env.connect(ctx.destination);
    osc.start(when); osc.stop(when + 0.18);
  }

  _triggerRim(when) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(620, when);
    osc.frequency.exponentialRampToValueAtTime(340, when + 0.03);
    env.gain.setValueAtTime(0.14, when);
    env.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
    osc.connect(env); env.connect(ctx.destination);
    osc.start(when); osc.stop(when + 0.06);
  }

  playPiece(piece, { loops = 2, onStep = null, onDone = null } = {}) {
    this.stop();
    const ctx = this._ensureCtx();
    if (!ctx || !piece) return;
    const stepSec = 60 / piece.bpm / 4;
    let idx = 0;
    const totalSteps = piece.steps.length * loops;
    this.playing = true;
    const tick = () => {
      if (!this.playing || idx >= totalSteps) {
        this.stop();
        if (onDone) onDone(piece);
        return;
      }
      const s = piece.steps[idx % piece.steps.length];
      const now = ctx.currentTime + 0.01;
      if (s.kick) this._triggerKick(now);
      if (s.rim) this._triggerRim(now);
      if (s.bassNote !== null) this._triggerTone(s.bassNote, "deepSub", now, stepSec * 1.8, 0.85);
      if (s.leadNote !== null) this._triggerTone(s.leadNote, piece.preset, now, stepSec * 1.5, 0.75);
      if (onStep) onStep(s, idx);
      idx++;
      this._timer = setTimeout(tick, stepSec * 1000);
    };
    tick();
  }

  stop() {
    this.playing = false;
    if (this._timer) { clearTimeout(this._timer); this._timer = null; }
  }
}
