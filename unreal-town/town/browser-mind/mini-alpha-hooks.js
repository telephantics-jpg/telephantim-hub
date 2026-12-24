import { scrubSpeech } from "./native-ai-brain.js";

export const MINI_ALPHA_SHAPES = [
  "ember_spire",
  "torus_knot",
  "harmonic_ribbon",
  "crystal_arch",
  "star_poly",
];

export const MINI_ALPHA_SCALES = [
  "G minor",
  "D dorian",
  "A minor",
  "E phrygian",
  "C lydian",
];

export class AttentionSelector {
  constructor(options = {}) {
    this.maxDistance = options.maxDistance ?? 18;
    this.hysteresis = options.hysteresis ?? 0.12;
    this.currentId = null;
    this.lastScore = 0;
  }

  /**
   * Pick whichever resident has the player's attention using look-cone alignment + distance + active speech bonus.
   * playerPos: { x, z }, lookDir: { x, z } (optional unit vector)
   */
  evaluate(residents, playerPos, lookDir = null, activeSpeakerIds = new Set()) {
    if (!playerPos || !Array.isArray(residents) || !residents.length) return null;
    let lx = 0, lz = 0;
    if (lookDir && (lookDir.x || lookDir.z)) {
      const mag = Math.hypot(lookDir.x, lookDir.z) || 1;
      lx = lookDir.x / mag;
      lz = lookDir.z / mag;
    }
    const hasLook = Boolean(lx || lz);
    let best = null;
    let bestScore = -1;
    let currentScore = -1;

    for (const r of residents) {
      if (!r || !r.position) continue;
      const dx = (r.position.x ?? 0) - (playerPos.x ?? 0);
      const dz = (r.position.z ?? 0) - (playerPos.z ?? 0);
      const dist = Math.hypot(dx, dz);
      if (dist > this.maxDistance) continue;
      const distScore = Math.max(0, 1 - dist / this.maxDistance);
      let lookScore = 0.5;
      if (hasLook && dist > 0.05) {
        const dot = (dx / dist) * lx + (dz / dist) * lz;
        if (dot < -0.15) continue; // behind player
        lookScore = Math.max(0, (dot + 0.15) / 1.15);
      }
      const speakBonus = activeSpeakerIds.has(r.id) ? 0.2 : 0;
      const score = distScore * 0.45 + lookScore * 0.55 + speakBonus;
      if (r.id === this.currentId) currentScore = score;
      if (score > bestScore) { bestScore = score; best = r; }
    }

    if (!best) return this.currentId;
    if (this.currentId && best.id !== this.currentId && currentScore >= 0 && bestScore < currentScore + this.hysteresis) {
      return this.currentId;
    }
    const changed = best.id !== this.currentId;
    this.currentId = best.id;
    this.lastScore = bestScore;
    return { residentId: best.id, name: best.name, score: Number(bestScore.toFixed(3)), changed };
  }
}

export class ActiveBubbleManager {
  constructor(maxConcurrent = 2) {
    this.maxConcurrent = Math.max(1, Math.min(2, maxConcurrent));
    this.bubbles = []; // [{ residentId, name, text, startedAt, expiresAt, interrupted }]
  }

  prune(now = Date.now()) {
    const expired = [];
    this.bubbles = this.bubbles.filter((b) => {
      if (b.expiresAt <= now) { expired.push(b); return false; }
      return true;
    });
    return expired;
  }

  show(residentId, name, text, durationMs = 6500, now = Date.now()) {
    this.prune(now);
    const clean = scrubSpeech(String(text || "").trim());
    if (!clean) return { bubble: null, interrupted: [] };
    const interrupted = [];

    // Replace existing bubble for same speaker
    const sameIdx = this.bubbles.findIndex((b) => b.residentId === residentId);
    if (sameIdx !== -1) {
      interrupted.push({ ...this.bubbles[sameIdx], reason: "replaced" });
      this.bubbles.splice(sameIdx, 1);
    }

    // Enforce max 2 simultaneous speakers by interrupting oldest
    while (this.bubbles.length >= this.maxConcurrent) {
      const oldest = this.bubbles.shift();
      interrupted.push({ ...oldest, reason: "max_speakers" });
    }

    const bubble = {
      residentId,
      name: name || residentId,
      text: clean,
      startedAt: now,
      expiresAt: now + Math.max(1500, durationMs),
    };
    this.bubbles.push(bubble);
    return { bubble, interrupted };
  }

  interrupt(residentId = null) {
    if (!residentId) {
      const all = this.bubbles.map((b) => ({ ...b, reason: "user_interrupt" }));
      this.bubbles = [];
      return all;
    }
    const id = String(residentId).toLowerCase();
    const removed = [];
    this.bubbles = this.bubbles.filter((b) => {
      if (b.residentId === id) { removed.push({ ...b, reason: "user_interrupt" }); return false; }
      return true;
    });
    return removed;
  }

  getActive(now = Date.now()) {
    this.prune(now);
    return this.bubbles.map((b) => ({ ...b }));
  }

  getActiveIds(now = Date.now()) {
    this.prune(now);
    return new Set(this.bubbles.map((b) => b.residentId));
  }
}

/**
 * Build a deterministic, mood-synced Mini Alpha music + math-sculpture spec for a resident.
 */
export function buildMiniAlphaCreation(resident, kind = "sound_sculpture", prompt = "") {
  const id = String(resident?.id || "ani").toLowerCase();
  const name = resident?.name || id;
  const mood = resident?.mood || "calm";
  const accent = resident?.miniState?.accent || (mood === "firedup" ? "ember" : mood === "playful" ? "gold" : "steel");
  const hash = [...(id + ":" + prompt)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const scale = MINI_ALPHA_SCALES[hash % MINI_ALPHA_SCALES.length];
  const shapeFn = MINI_ALPHA_SHAPES[(hash >> 3) % MINI_ALPHA_SHAPES.length];
  const bpm = mood === "firedup" ? 104 : mood === "playful" ? 96 : mood === "wise" ? 78 : 88;
  const cleanPrompt = scrubSpeech(String(prompt || "").trim());
  const normalizedKind = ["music", "sculpture", "sound_sculpture"].includes(kind) ? kind : "sound_sculpture";
  const title = scrubSpeech(cleanPrompt ? `${name}'s ${cleanPrompt}` : `${name}'s ${shapeFn.replace("_", " ")} in ${scale}`);

  return {
    id: `ma_${id}_${Date.now().toString(36)}`,
    residentId: id,
    residentName: name,
    kind: normalizedKind,
    title,
    mood,
    accent,
    music: {
      bpm,
      scale,
      waveform: mood === "firedup" ? "sawtooth" : mood === "playful" ? "triangle" : "sine",
      subBassHz: scale.startsWith("G") ? 49.0 : scale.startsWith("D") ? 73.42 : 55.0,
      swing: mood === "playful" ? 0.16 : 0.08,
      steps: [1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0],
    },
    sculpture: {
      shapeFn,
      materialPalette: { primary: "gilded_steel", accent },
      params: {
        p: 2 + (hash % 4),
        q: 3 + ((hash >> 2) % 5),
        radiusM: Number((0.9 + ((hash % 7) * 0.15)).toFixed(2)),
        heightM: Number((1.8 + ((hash % 5) * 0.35)).toFixed(2)),
        twist: Number((0.4 + ((hash % 6) * 0.25)).toFixed(2)),
        audioReactive: normalizedKind !== "sculpture",
      },
    },
    createdAt: Date.now(),
  };
}
