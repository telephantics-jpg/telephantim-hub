const SLEEP_WAKE_ENERGY = 95.0;
const SLEEP_MAX_SECONDS = 8 * 60;
const SLEEP_COOLDOWN_SECONDS = 5 * 60;
const POSE_WATCHDOG_SECONDS = 120;
const REACT_RADIUS_M = 10.0;
const REACT_COOLDOWN_S = 8.0;
const REACT_MAX_PER_EVENT = 3;
import { scrubSpeech } from "./native-ai-brain.js";

const PEER_EARSHOT_M = 14.0;
const PEER_TURN_GAP_S = 4.0;
const PEER_MAX_TURNS = 6;
const PEER_PAIR_COOLDOWN_S = 90;
const PEER_RESIDENT_COOLDOWN_S = 30;
const STATUS_HISTORY_MAX = 30;
const SPRITE_GROVE_POS = { cadu: { x: 22, z: 168 }, nir: { x: 26, z: 168 } };
const NEED_KEYS = ["joy", "energy", "social", "fun", "curiosity", "comfort", "focus"];

function clamp(v, lo = 0, hi = 100) {
  return Math.max(lo, Math.min(hi, v));
}

function dist2D(a, b) {
  const dx = (a?.x ?? 0) - (b?.x ?? 0);
  const dz = (a?.z ?? 0) - (b?.z ?? 0);
  return Math.hypot(dx, dz);
}

export class TownMindEngine {
  constructor(seedData = null) {
    this.women = new Map();
    this.sprites = new Map();
    this.objects = new Map();
    this.listeners = new Map();
    this.simTime = 0;
    this.dayHour = 10.0;
    this.currentTvTrack = null;
    this.tvReactiveMode = true;
    this.tvPowered = false;
    this.brain = null;
    this.townPlan = null;
    this.playerPosition = { x: 96, z: 60 }; // Main House lot L_2_1 centre by default
    this.peerConversations = new Map();
    this._peerSeq = 0;
    this.peerBanter = { enabled: true, intervalS: 25, lastAt: -9999, maxDistanceM: 8, speakAloud: true, earshotM: PEER_EARSHOT_M };
    this._peerPairLastAt = new Map();
    this._peerResidentLastAt = new Map();
    this._pendingPeerWork = new Set();
    if (seedData) this.loadSeed(seedData);
  }

  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(fn);
    return () => this.listeners.get(event)?.delete(fn);
  }

  emit(event, payload) {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of [...set]) {
      try { fn(payload); } catch (err) { console.error(`[TownMindEngine] listener error on ${event}:`, err); }
    }
  }

  loadSeed(seedData) {
    for (const [id, raw] of Object.entries(seedData.women || {})) this._upsertWoman(id, raw, false);
    for (const [id, raw] of Object.entries(seedData.sprites || {})) this.sprites.set(id, this._normalizeSprite(id, raw));
  }

  _normalizeSprite(id, raw) {
    const sid = String(id).toLowerCase().trim();
    const pos = raw.position || raw.spawn || SPRITE_GROVE_POS[sid] || { x: 24, z: 168 };
    return {
      ...raw,
      id: sid,
      name: raw.name || sid,
      kind: "Sprite",
      position: { x: pos.x ?? 0, z: pos.z ?? 0 },
      spawn: { ...(raw.spawn || SPRITE_GROVE_POS[sid] || pos) },
      homeLot: raw.homeLot || "L_0_4",
      voice: raw.voice || (sid === "cadu" ? { pitch: 1.6, rate: 1.15 } : { pitch: 1.35, rate: 0.92 }),
      doing: raw.doing || "fluttering around the Sprite Grove",
      memories: [...(raw.memories || [])],
      bonds: { ...(raw.bonds || {}) },
      lastLines: [...(raw.lastLines || [])],
      tabulaId: raw.tabulaId || sid,
      activeStatus: raw.activeStatus || idleStatus(),
      statusHistory: [...(raw.statusHistory || [])],
      heldObjectId: raw.heldObjectId || null,
    };
  }

  // Unified resident access: the 10 women (+ custom characters) and the Sprites Cadu & Nir.
  getResident(id) {
    const k = String(id || "").toLowerCase().trim();
    return this.women.get(k) || this.sprites.get(k) || null;
  }

  getResidents() {
    return [...this.women.values(), ...this.sprites.values()];
  }

  updateResidentPosition(id, x, z) {
    const r = this.getResident(id);
    if (!r) return false;
    if (!r.position) r.position = { x: 0, z: 0 };
    r.position.x = x; r.position.z = z;
    if (r.currentAction) r.currentAction.lastProgressAt = this.simTime;
    this._checkStatusArrival(r);
    return true;
  }

  setPlayerPosition(x, z) {
    this.playerPosition = { x: Number(x) || 0, z: Number(z) || 0 };
    for (const r of this.getResidents()) {
      if (r.followPlayer && r.activeStatus?.status === "following") r.activeStatus.targetPosition = { ...this.playerPosition };
    }
    return { ...this.playerPosition };
  }

  setTownPlan(plan) {
    this.townPlan = plan || null;
  }

  getHomePosition(id) {
    const r = this.getResident(id);
    if (!r) return null;
    const k = r.id;
    if (this.townPlan) {
      const home = (this.townPlan.homes || []).find((h) => String(h.owner).toLowerCase() === k);
      if (home) {
        const lot = (this.townPlan.lots || []).find((l) => l.id === home.lot);
        const front = (this.townPlan.doors || []).find((d) => d.id === "door_" + home.id + "_front");
        if (front && Array.isArray(front.pos_m)) return { x: front.pos_m[0], z: front.pos_m[2] };
        if (lot?.center_m) return { x: lot.center_m[0], z: lot.center_m[2] };
      }
      if (r.kind === "Sprite") {
        const grove = (this.townPlan.lots || []).find((l) => l.kind === "sprite_grove");
        if (grove?.center_m) return { x: grove.center_m[0] + (k === "cadu" ? -2 : 2), z: grove.center_m[2] };
      }
    }
    return r.spawn ? { ...r.spawn } : { ...r.position };
  }

  getPlacePosition(place, resident) {
    const plan = this.townPlan;
    const here = resident?.position || { x: 0, z: 0 };
    const lotCenter = (kind) => {
      const lot = (plan?.lots || []).find((l) => l.kind === kind);
      return lot?.center_m ? { x: lot.center_m[0], z: lot.center_m[2] } : null;
    };
    const roomPos = (room) => {
      if (!room || !Array.isArray(room.pos_m)) return null;
      const sx = room.size_m?.[0] ?? 2, sz = room.size_m?.[1] ?? 2;
      return { x: room.pos_m[0] + sx / 2, z: room.pos_m[2] + sz / 2 };
    };
    const nearestRoom = (pred) => {
      if (!plan) return null;
      const all = [...(plan.homes || []), ...(plan.civic || [])];
      const hits = [];
      for (const b of all) for (const room of (b.rooms || [])) if (pred(room, b)) { const q = roomPos(room); if (q) hits.push({ p: q, owner: b.owner || null }); }
      if (!hits.length) return null;
      const own = resident && hits.find((h) => h.owner === resident.id);
      if (own && ["bedroom", "kitchen", "hearth"].includes(place)) return own.p;
      hits.sort((a, b) => dist2D(a.p, here) - dist2D(b.p, here));
      return hits[0].p;
    };
    const nearestObj = (pred) => {
      const hits = [...this.objects.values()].filter(pred).sort((a, b) => dist2D(a.position, here) - dist2D(b.position, here));
      return hits.length ? { position: { ...hits[0].position }, objectId: hits[0].id } : null;
    };
    let position = null;
    switch (place) {
      case "plaza": case "courtyard": position = lotCenter("plaza"); break;
      case "garden": position = lotCenter("garden_pool") || lotCenter("flower_walk"); break;
      case "park": position = lotCenter("park"); break;
      case "grove": position = lotCenter("sprite_grove"); break;
      case "stage": case "dance floor": position = lotCenter("music_stage"); break;
      case "workshop": position = lotCenter("workshop"); break;
      case "pool": position = lotCenter("garden_pool"); break;
      case "kitchen": position = nearestRoom((r) => r.id === "kitchen"); break;
      case "bedroom": position = nearestRoom((r, b) => /^bedroom/.test(r.id) && (!resident || b.owner === resident.id || b.owner === "player")) || nearestRoom((r) => /^bedroom/.test(r.id)); break;
      case "hearth": position = nearestRoom((r) => /hearth/.test(r.id)) || nearestRoom((r) => r.id === "living"); break;
      case "bar": position = nearestRoom((r) => r.id === "bar"); break;
      case "lounge": position = nearestRoom((r) => r.id === "lounge" || r.id === "living"); break;
      case "library": position = lotCenter("library"); break;
      case "cafe": position = lotCenter("cafe"); break;
      case "shop": position = lotCenter("shop"); break;
      case "gym": position = lotCenter("gym"); break;
      case "music room": position = nearestRoom((r) => /music/.test(r.id)); break;
      default: position = null;
    }
    if (place === "couch") return nearestObj((o) => /sofa|couch/.test(o.id + o.category)) || { position: null, objectId: null };
    if (place === "tv") return nearestObj((o) => o.category === "tv" || /(^|_)tv(_|$)/.test(o.id)) || { position: null, objectId: null };
    if (place === "table") return nearestObj((o) => /table/.test(o.id)) || { position: null, objectId: null };
    if (!position && place === "kitchen") { const k = nearestObj((o) => /stove|fridge|sink/.test(o.id)); if (k) return k; }
    return { position, objectId: null };
  }

  _checkStatusArrival(r) {
    const st = r?.activeStatus;
    if (!st || st.achieved || !st.targetPosition) return;
    if (["coming_to_player", "walking_to_target", "going_home", "gathering", "stepping_back", "chatting_with_peer", "fetching_object", "handing_over", "sleeping", "holding_object"].includes(st.status)) {
      const radius = st.status === "gathering" ? 1.2 : st.status === "chatting_with_peer" ? 3 : 1.8;
      if (dist2D(r.position, st.targetPosition) <= radius) {
        st.achieved = true;
        this.emit("resident:status_achieved", { residentId: r.id, name: r.name, activeStatus: { ...st } });
      }
    }
  }

  markStatusAchieved(id) {
    const r = this.getResident(id);
    if (!r?.activeStatus) return null;
    r.activeStatus.achieved = true;
    this.emit("resident:status_achieved", { residentId: r.id, name: r.name, activeStatus: { ...r.activeStatus } });
    return { ...r.activeStatus };
  }

  setResidentStatus(id, patch = {}) {
    const r = this.getResident(id);
    if (!r) return null;
    if (!Array.isArray(r.statusHistory)) r.statusHistory = [];
    if (r.activeStatus) r.statusHistory.push({ ...r.activeStatus, endedAt: this.simTime });
    if (r.statusHistory.length > STATUS_HISTORY_MAX) r.statusHistory = r.statusHistory.slice(-STATUS_HISTORY_MAX);
    r.activeStatus = { ...idleStatus(), ...patch, startedAt: this.simTime };
    return { ...r.activeStatus };
  }

  _upsertWoman(id, raw, emitAdded = false) {
    const normId = String(id).toLowerCase().trim();
    const woman = {
      id: normId,
      name: raw.name || normId,
      kind: "woman",
      isCustom: Boolean(raw.isCustom),
      temperament: raw.temperament || "warm, curious, observant",
      homeLot: raw.homeLot || "L_2_0",
      position: { x: raw.spawn?.x ?? raw.position?.x ?? 0, z: raw.spawn?.z ?? raw.position?.z ?? 0 },
      spawn: { x: raw.spawn?.x ?? 0, z: raw.spawn?.z ?? 0 },
      voice: raw.voice || { pitch: 1.0, rate: 1.0 },
      appearance: raw.appearance || null,
      mood: raw.mood || "calm",
      moodScore: raw.moodScore ?? 68,
      needs: {
        joy: raw.needs?.joy ?? 72,
        energy: raw.needs?.energy ?? 75,
        social: raw.needs?.social ?? 65,
        fun: raw.needs?.fun ?? 68,
        curiosity: raw.needs?.curiosity ?? 70,
        comfort: raw.needs?.comfort ?? 70,
        focus: raw.needs?.focus ?? 68,
      },
      bondTele: raw.bondTele ?? 55,
      bonds: { ...(raw.bonds || {}) },
      doing: raw.doing || "exploring the town",
      currentAction: null,
      lastSleepEndedAt: -9999,
      lastReactedAt: -9999,
      dayGoal: raw.dayGoal || "explore and spend time with Tele",
      openTopics: [...(raw.openTopics || [])],
      dream: raw.dream || "",
      onMind: raw.onMind || "",
      memories: [...(raw.memories || [])],
      evolutions: [...(raw.evolutions || [])],
      habits: [...(raw.habits || [])],
      skills: { ...(raw.skills || {}) },
      favoriteSongs: [...(raw.favoriteSongs || [])],
      recentTurns: [...(raw.recentTurns || [])],
      lastLines: [...(raw.lastLines || [])],
      rhythm: raw.rhythm || { morning: "coffee_and_roam", day: "hobby_and_craft", evening: "music_and_social", night: "rest_and_dream" },
      tabulaId: raw.tabulaId || normId,
      activeStatus: raw.activeStatus ? { ...raw.activeStatus } : idleStatus(),
      statusHistory: [...(raw.statusHistory || [])],
      heldObjectId: raw.heldObjectId || null,
      peerChats: raw.peerChats ?? 0,
    };
    this.women.set(normId, woman);
    if (emitAdded) this.emit("woman:added", { woman: this._publicWoman(woman) });
    return woman;
  }

  createCustomCharacter(spec) {
    const baseName = (spec.name || "Newcomer").trim();
    const id = (spec.id || baseName.toLowerCase().replace(/[^a-z0-9]+/g, "_")) || `custom_${Date.now()}`;
    const traits = Array.isArray(spec.traits) ? spec.traits.join(", ") : (spec.temperament || "curious, warm, creative");
    const woman = this._upsertWoman(id, {
      name: baseName,
      isCustom: true,
      temperament: traits,
      homeLot: spec.homeLot || "L_2_0",
      spawn: spec.spawn || { x: 10, z: 10 },
      voice: spec.voice || { pitch: 1.04, rate: 1.0 },
      appearance: spec.appearance || {},
      dayGoal: spec.dayGoal || "meet Tele and settle into town",
      memories: [{ text: "Just arrived in town, created by Tele.", source: "character-creator", ts: new Date().toISOString() }],
    }, true);
    return this._publicWoman(woman);
  }

  registerObject(obj) {
    if (!obj || !obj.id) throw new Error("registerObject requires an object with id");
    const entry = {
      id: String(obj.id),
      name: obj.name || obj.id,
      category: obj.category || "prop",
      position: { x: obj.position?.x ?? 0, z: obj.position?.z ?? 0 },
      interactable: obj.interactable !== false,
      heldBy: obj.heldBy || null,
      occupiedBy: obj.occupiedBy || null,
      ownerId: obj.ownerId ? String(obj.ownerId).toLowerCase() : null,
      adverts: { ...(obj.adverts || { curiosity: 8 }) },
      pose: obj.pose || null,
      actionType: obj.actionType || "use_object",
      durationS: obj.durationS || 45,
    };
    this.objects.set(entry.id, entry);
    this.emit("object:registered", { object: entry });
    return entry;
  }

  updateWomanPosition(womanId, x, z) {
    const w = this.women.get(String(womanId).toLowerCase()) || this.sprites.get(String(womanId).toLowerCase());
    if (!w) return;
    if (!w.position) w.position = { x: 0, z: 0 };
    w.position.x = x;
    w.position.z = z;
    if (w.currentAction) w.currentAction.lastProgressAt = this.simTime;
    this._checkStatusArrival(w);
  }

  onObjectEvent(evt) {
    const { type, objectId, actorId = "tele", targetWomanId = null, position = null } = evt || {};
    const obj = this.objects.get(objectId);
    if (obj && position) obj.position = { x: position.x ?? obj.position.x, z: position.z ?? obj.position.z };
    if (obj) {
      if (type === "pickup") obj.heldBy = actorId;
      else if (type === "drop" || type === "place" || type === "throw" || type === "knock_over") obj.heldBy = null;
      else if (type === "hand_over" && targetWomanId) obj.heldBy = String(targetWomanId).toLowerCase();
    }

    const origin = position || obj?.position || { x: 0, z: 0 };
    const objName = obj?.name || objectId || "an item";

    const candidates = [];
    for (const w of this.women.values()) {
      const isDirectTarget = targetWomanId && w.id === String(targetWomanId).toLowerCase();
      const d = dist2D(w.position, origin);
      if (isDirectTarget || (d <= REACT_RADIUS_M && this.simTime - w.lastReactedAt >= REACT_COOLDOWN_S)) {
        candidates.push({ woman: w, dist: isDirectTarget ? -1 : d, isDirectTarget });
      }
    }
    candidates.sort((a, b) => a.dist - b.dist);

    const reactions = [];
    for (const c of candidates.slice(0, REACT_MAX_PER_EVENT)) {
      const w = c.woman;
      w.lastReactedAt = this.simTime;
      let icon = "curious", moodDelta = 2, memText = `Noticed ${actorId} ${type.replace("_", " ")} ${objName}.`;
      if (type === "hand_over" && c.isDirectTarget) {
        icon = "delighted"; moodDelta = 8;
        w.bondTele = clamp(w.bondTele + 3, 0, 100);
        w.needs.joy = clamp(w.needs.joy + 6);
        w.needs.social = clamp(w.needs.social + 6);
        memText = `${actorId} handed me ${objName}.`;
      } else if (type === "knock_over" || type === "throw") {
        icon = "surprised"; moodDelta = -2;
        w.needs.curiosity = clamp(w.needs.curiosity + 4);
        memText = `Saw ${objName} get tossed or knocked over nearby.`;
      } else if (type === "place") {
        icon = "admire"; moodDelta = 4;
        w.needs.curiosity = clamp(w.needs.curiosity + 5);
        memText = `Saw ${actorId} place ${objName} in the room.`;
      }
      w.moodScore = clamp(w.moodScore + moodDelta);
      this._refreshMoodLabel(w);
      this.recordMemory(w.id, memText, `object:${type}`);
      const reaction = { womanId: w.id, name: w.name, eventType: type, objectId, objectName: objName, icon, durationS: 3.5 };
      reactions.push(reaction);
      this.emit("woman:reacted", reaction);
    }
    return reactions;
  }

  onTvSongChanged(track) {
    this.currentTvTrack = track || null;
    if (!track || !track.title) return;
    for (const w of this.women.values()) {
      const likes = w.favoriteSongs.includes(track.title);
      w.needs.fun = clamp(w.needs.fun + (likes ? 8 : 4));
      w.needs.joy = clamp(w.needs.joy + (likes ? 6 : 3));
      const songSkillKey = `song:${track.title}`;
      w.skills[songSkillKey] = (w.skills[songSkillKey] || 0) + 1;
      if (w.skills[songSkillKey] >= 2 && !w.favoriteSongs.includes(track.title)) {
        w.favoriteSongs.push(track.title);
        this.recordMemory(w.id, `Really grew to love "${track.title}" on the TV.`, "music-taste");
      }
      this._refreshMoodLabel(w);
    }
    this.emit("tv:song_changed", { track, tvReactiveMode: this.tvReactiveMode });
  }

  recordMemory(womanId, text, source = "live") {
    const w = this.women.get(String(womanId).toLowerCase());
    if (!w || !text) return;
    w.memories.push({ text: String(text).trim(), source, ts: new Date().toISOString() });
    if (w.memories.length > 60) w.memories = w.memories.slice(-60);
  }

  recordEvolution(womanId, note) {
    const w = this.women.get(String(womanId).toLowerCase());
    if (!w || !note) return;
    w.evolutions.push({ stamp: new Date().toISOString(), note: String(note).trim() });
    if (w.evolutions.length > 20) w.evolutions = w.evolutions.slice(-20);
  }

  applyBrainDecision(womanId, decision) {
    const w = this.women.get(String(womanId).toLowerCase());
    if (!w || !decision) return null;
    if (typeof decision.moodShift === "number") { w.moodScore = clamp(w.moodScore + decision.moodShift); this._refreshMoodLabel(w); }
    if (decision.memoryNote) this.recordMemory(w.id, decision.memoryNote, "ai-thought");
    if (decision.evolutionNote) this.recordEvolution(w.id, decision.evolutionNote);
    if (decision.reply) {
      w.lastLines.push(decision.reply);
      if (w.lastLines.length > 10) w.lastLines = w.lastLines.slice(-10);
      w.needs.social = clamp(w.needs.social + 8);
      w.bondTele = clamp(w.bondTele + 1.5, 0, 100);
    }
    const actionType = decision.action || "idle";
    if (actionType && actionType !== "idle") {
      this._startAction(w, { type: actionType, objectId: decision.targetObject || null, pose: actionType === "sit" ? "sit" : actionType === "lie" ? "lie" : null, durationS: 45, source: "ai-brain" });
    }
    return this._publicWoman(w);
  }

  tick(dtSeconds) {
    const dt = Math.max(0, Math.min(dtSeconds, 10));
    this.simTime += dt;
    this.dayHour = (this.dayHour + dt / 120) % 24;
    for (const w of this.women.values()) {
      w.needs.energy = clamp(w.needs.energy - 0.015 * dt, 15, 100);
      w.needs.social = clamp(w.needs.social - 0.012 * dt, 20, 100);
      w.needs.fun = clamp(w.needs.fun - 0.014 * dt, 20, 100);
      w.needs.curiosity = clamp(w.needs.curiosity - 0.01 * dt, 25, 100);
      w.needs.comfort = clamp(w.needs.comfort - 0.008 * dt, 25, 100);
      if (w.currentAction) this._stepCurrentAction(w, dt);
      else if (!this._statusHoldsAutonomy(w)) this._pickAutonomousAction(w);
      this._refreshMoodLabel(w);
      this._checkStatusArrival(w);
    }
    for (const s of this.sprites.values()) this._checkStatusArrival(s);
    this._stepPeerConversations(dt);
    this._maybeAutoPeerBanter();
  }

  _statusHoldsAutonomy(w) {
    const st = w.activeStatus;
    if (!st || st.status === "idle") return false;
    if (st.status === "sleeping") return false;
    return this.simTime - (st.startedAt ?? 0) < 90;
  }

  _stepCurrentAction(w, dt) {
    const act = w.currentAction;
    const elapsed = this.simTime - act.startedAt;
    const idleFor = this.simTime - act.lastProgressAt;
    if (act.pose && idleFor >= POSE_WATCHDOG_SECONDS) { this._endAction(w, "watchdog"); return; }
    const obj = act.objectId ? this.objects.get(act.objectId) : null;
    if (obj && obj.adverts) {
      for (const [need, gainPerMin] of Object.entries(obj.adverts)) {
        if (need in w.needs) w.needs[need] = clamp(w.needs[need] + (gainPerMin / 60) * dt);
      }
      act.lastProgressAt = this.simTime;
    }
    if (act.type === "sleep" || act.pose === "lie") {
      w.needs.energy = clamp(w.needs.energy + (14 / 60) * dt);
      const isMorning = this.dayHour >= 7.0 && this.dayHour < 8.0 && elapsed > 20;
      if (w.needs.energy >= SLEEP_WAKE_ENERGY || elapsed >= SLEEP_MAX_SECONDS || isMorning) {
        w.lastSleepEndedAt = this.simTime;
        this._endAction(w, "sleep_complete");
        return;
      }
    }
    if (act.type === "play_instrument" && obj) {
      const key = `instrument:${obj.id}`;
      w.skills[key] = clamp((w.skills[key] || 0) + (0.25 / 60) * dt, 0, 10);
    }
    if (elapsed >= (act.durationS || 45)) this._endAction(w, "completed");
  }

  _pickAutonomousAction(w) {
    const timeBand = this.dayHour < 11 ? "morning" : this.dayHour < 17 ? "day" : this.dayHour < 22 ? "evening" : "night";
    let bestScore = -Infinity, bestObj = null;
    for (const obj of this.objects.values()) {
      if (!obj.interactable) continue;
      if (obj.occupiedBy && obj.occupiedBy !== w.id) continue;
      if (obj.ownerId && obj.ownerId !== w.id) continue;
      const isSleepObj = obj.actionType === "sleep" || obj.pose === "lie";
      if (isSleepObj && (this.simTime - w.lastSleepEndedAt) < SLEEP_COOLDOWN_SECONDS && w.needs.energy >= 20) continue;
      let score = 0;
      for (const [need, gain] of Object.entries(obj.adverts || {})) {
        score += ((100 - (w.needs[need] ?? 65)) / 100) * gain;
      }
      if (timeBand === "evening" && (obj.category === "tv" || obj.category === "instrument")) score += 6;
      if (timeBand === "night" && isSleepObj) score += 8;
      if (timeBand === "day" && obj.category === "craft") score += 5;
      score += Math.min(5, (w.skills[`habit:${obj.category}`] || 0) * 0.5);
      score -= dist2D(w.position, obj.position) * 0.15;
      if (score > bestScore) { bestScore = score; bestObj = obj; }
    }
    if (bestObj && bestScore > 1.5) {
      this._startAction(w, { type: bestObj.actionType || "use_object", objectId: bestObj.id, pose: bestObj.pose || null, durationS: bestObj.durationS || 45, source: "autonomous" });
    }
  }

  _startAction(w, spec) {
    if (w.currentAction) this._endAction(w, "interrupted");
    const obj = spec.objectId ? this.objects.get(spec.objectId) : null;
    if (obj) { obj.occupiedBy = w.id; w.skills[`habit:${obj.category}`] = (w.skills[`habit:${obj.category}`] || 0) + 1; }
    w.currentAction = { type: spec.type, objectId: spec.objectId || null, pose: spec.pose || null, startedAt: this.simTime, lastProgressAt: this.simTime, durationS: spec.durationS || 45, source: spec.source || "autonomous" };
    w.doing = obj ? `${spec.type.replace("_", " ")} (${obj.name})` : spec.type.replace("_", " ");
    this.emit("action:started", { womanId: w.id, action: w.currentAction, object: obj || null });
  }

  _endAction(w, reason) {
    const prev = w.currentAction;
    if (!prev) return;
    if (prev.objectId) { const obj = this.objects.get(prev.objectId); if (obj && obj.occupiedBy === w.id) obj.occupiedBy = null; }
    w.currentAction = null;
    w.doing = "exploring the town";
    this.emit("action:ended", { womanId: w.id, action: prev, reason });
  }

  _refreshMoodLabel(w) {
    const avg = NEED_KEYS.reduce((acc, k) => acc + (w.needs[k] ?? 65), 0) / NEED_KEYS.length;
    const blended = 0.6 * w.moodScore + 0.4 * avg;
    if (blended >= 78) w.mood = "happy";
    else if (blended >= 66) w.mood = "excited";
    else if (blended >= 48) w.mood = "calm";
    else w.mood = "upset";
  }

  getVisualState(womanId) {
    const key = String(womanId).toLowerCase();
    const w = this.women.get(key) || this.sprites.get(key);
    if (!w) return null;
    if (w.kind === "Sprite") {
      return {
        womanId: w.id, residentId: w.id, kind: "Sprite", mood: typeof w.mood === "number" ? (w.mood >= 66 ? "happy" : "calm") : w.mood,
        sigilColor: "bright_gold", bars: {},
        tabulaId: w.tabulaId || w.id, activeStatus: w.activeStatus ? { ...w.activeStatus } : idleStatus(),
        status: w.activeStatus?.status || "idle", position: { ...w.position },
      };
    }
    const sigilColor = w.mood === "happy" ? "bright_gold" : w.mood === "excited" ? "ember" : w.mood === "upset" ? "deep_red" : "steel";
    return {
      womanId: w.id,
      mood: w.mood,
      sigilColor,
      bars: { joy: +(w.needs.joy / 100).toFixed(2), energy: +(w.needs.energy / 100).toFixed(2), social: +(w.needs.social / 100).toFixed(2), fun: +(w.needs.fun / 100).toFixed(2), curiosity: +(w.needs.curiosity / 100).toFixed(2) },
      tabulaId: w.tabulaId || w.id,
      activeStatus: w.activeStatus ? { ...w.activeStatus } : idleStatus(),
      status: w.activeStatus?.status || "idle",
      pose: w.activeStatus?.pose || w.currentAction?.pose || null,
      position: { ...w.position },
      heldObjectId: w.heldObjectId || null,
    };
  }

  buildBrainContext(womanId) {
    const w = this.women.get(String(womanId).toLowerCase());
    if (!w) return null;
    const nearbyObjects = [...this.objects.values()].filter((o) => dist2D(w.position, o.position) <= 15).slice(0, 8).map((o) => ({ id: o.id, name: o.name, category: o.category, action: o.actionType }));
    return {
      id: w.id, name: w.name, temperament: w.temperament, mood: w.mood, doing: w.doing, dayGoal: w.dayGoal, bondTele: Math.round(w.bondTele), needs: w.needs, dream: w.dream, onMind: w.onMind,
      recentMemories: w.memories.slice(-6).map((m) => m.text), recentEvolutions: w.evolutions.slice(-2).map((e) => e.note), favoriteSongs: w.favoriteSongs.slice(-4),
      tvPlaying: this.currentTvTrack ? this.currentTvTrack.title : null, nearbyObjects,
    };
  }

  _publicWoman(w) {
    return { id: w.id, name: w.name, isCustom: w.isCustom, temperament: w.temperament, homeLot: w.homeLot, position: { ...w.position }, voice: { ...w.voice }, mood: w.mood, moodScore: Math.round(w.moodScore), doing: w.doing, needs: { ...w.needs }, bondTele: Math.round(w.bondTele), tabulaId: w.tabulaId || w.id, activeStatus: w.activeStatus ? { ...w.activeStatus } : idleStatus(), status: w.activeStatus?.status || "idle", heldObjectId: w.heldObjectId || null, visual: this.getVisualState(w.id) };
  }

  serialize() {
    return { schemaVersion: 1, savedAt: new Date().toISOString(), simTime: this.simTime, dayHour: this.dayHour, women: Object.fromEntries([...this.women.entries()]), sprites: Object.fromEntries([...this.sprites.entries()]), playerPosition: { ...this.playerPosition } };
  }

  hydrate(saved) {
    if (!saved || !saved.women) return;
    if (typeof saved.simTime === "number") this.simTime = saved.simTime;
    if (typeof saved.dayHour === "number") this.dayHour = saved.dayHour;
    for (const [id, raw] of Object.entries(saved.women)) this._upsertWoman(id, raw, false);
    if (saved.sprites) for (const [id, raw] of Object.entries(saved.sprites)) this.sprites.set(id, this._normalizeSprite(id, raw));
    if (saved.playerPosition) this.playerPosition = { ...saved.playerPosition };
  }

  getSnapshot() {
    return { simTime: Math.round(this.simTime), dayHour: +this.dayHour.toFixed(2), tvPlaying: this.currentTvTrack, women: [...this.women.values()].map((w) => this._publicWoman(w)), sprites: [...this.sprites.values()].map((s) => ({ ...s, tabulaId: s.tabulaId || s.id, activeStatus: s.activeStatus ? { ...s.activeStatus } : idleStatus(), visual: this.getVisualState(s.id) })), objects: [...this.objects.values()], playerPosition: { ...this.playerPosition }, peerConversations: [...this.peerConversations.values()].map((c) => ({ id: c.id, participants: [...c.participants], turns: c.history.length, active: c.active })) };
  }
}

export function idleStatus() {
  return { status: "idle", pose: "stand", animationHint: "idle_relaxed", commandId: null, targetWomanId: null, targetObjectId: null, targetPosition: null, startedAt: 0, achieved: true };
}

function pairKey(a, b) { return [a, b].sort().join("|"); }

function bumpBond(a, b, amount) {
  if (!a.bonds || typeof a.bonds !== "object" || Array.isArray(a.bonds)) a.bonds = {};
  const cur = typeof a.bonds[b.id] === "number" ? a.bonds[b.id] : 50;
  a.bonds[b.id] = clamp(cur + amount, 0, 100);
}

// ---------------------------------------------------------------------------------------------
// Peer-to-peer cordial & funny conversations (women and Sprites alike)
// ---------------------------------------------------------------------------------------------

TownMindEngine.prototype.attachBrain = function (brain) { this.brain = brain || null; };

TownMindEngine.prototype.configurePeerBanter = function (opts = {}) {
  Object.assign(this.peerBanter, opts || {});
  return { ...this.peerBanter };
};

TownMindEngine.prototype.setPeerSpeaker = function (fn) { this._peerSpeaker = typeof fn === "function" ? fn : null; };

TownMindEngine.prototype._peerAvailable = function (r) {
  if (!r) return false;
  const st = r.activeStatus?.status;
  if (st === "sleeping" || st === "quiet") return false;
  if (r.currentAction && (r.currentAction.type === "sleep" || r.currentAction.pose === "lie")) return false;
  for (const c of this.peerConversations.values()) if (c.active && c.participants.includes(r.id)) return false;
  return true;
};

/** Closest pair of available residents within maxDistanceM (Sprites included). Returns null if none. */
TownMindEngine.prototype.findPeerConversationPair = function (maxDistanceM = 8, opts = {}) {
  const all = this.getResidents().filter((r) => r.position && (opts.includeBusy || this._peerAvailable(r)));
  let best = null;
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j];
      const d = dist2D(a.position, b.position);
      if (d > maxDistanceM) continue;
      if (opts.respectCooldowns) {
        const pk = pairKey(a.id, b.id);
        if (this.simTime - (this._peerPairLastAt.get(pk) ?? -9999) < PEER_PAIR_COOLDOWN_S) continue;
        if (this.simTime - (this._peerResidentLastAt.get(a.id) ?? -9999) < PEER_RESIDENT_COOLDOWN_S) continue;
        if (this.simTime - (this._peerResidentLastAt.get(b.id) ?? -9999) < PEER_RESIDENT_COOLDOWN_S) continue;
      }
      const socialNeed = (100 - (a.needs?.social ?? 65)) + (100 - (b.needs?.social ?? 65));
      const score = d - socialNeed * 0.02;
      if (!best || score < best.score) best = { a, b, d, score };
    }
  }
  if (!best) return null;
  // the one with the lower social need opens the chat
  const [speaker, listener] = (best.a.needs?.social ?? 65) <= (best.b.needs?.social ?? 65) ? [best.a, best.b] : [best.b, best.a];
  return { speakerId: speaker.id, listenerId: listener.id, speakerName: speaker.name, listenerName: listener.name, distanceM: +best.d.toFixed(2) };
};

TownMindEngine.prototype._setChatting = function (r, peer, conversationId) {
  if (!Array.isArray(r.statusHistory)) r.statusHistory = [];
  if (r.activeStatus && r.activeStatus.status !== "chatting_with_peer") r.statusHistory.push({ ...r.activeStatus, endedAt: this.simTime });
  if (r.statusHistory.length > STATUS_HISTORY_MAX) r.statusHistory = r.statusHistory.slice(-STATUS_HISTORY_MAX);
  r.activeStatus = { status: "chatting_with_peer", pose: "stand", animationHint: "talk_peer", commandId: "peer_banter", conversationId, targetWomanId: peer.id, targetObjectId: null, targetPosition: peer.position ? { ...peer.position } : null, startedAt: this.simTime, achieved: peer.position ? dist2D(r.position, peer.position) <= 3 : true };
  r.doing = "chatting with " + peer.name;
};

TownMindEngine.prototype.buildPeerContext = function (id) {
  const r = this.getResident(id);
  if (!r) return null;
  if (this.women.has(r.id)) {
    const ctx = this.buildBrainContext(r.id);
    return { ...ctx, kind: "woman", recentLines: [...(r.lastLines || [])].slice(-6) };
  }
  return {
    id: r.id, name: r.name, kind: "Sprite", temperament: r.temperament, mood: typeof r.mood === "number" ? (r.mood >= 66 ? "cheerful" : "calm") : r.mood,
    doing: r.doing, dayGoal: "keep Tele company and enjoy the town", bondTele: 70, needs: null, dream: "", onMind: "",
    recentMemories: (r.memories || []).slice(-4).map((m) => scrubSpeech(m.text || "")), recentEvolutions: [], favoriteSongs: [],
    tvPlaying: this.currentTvTrack ? this.currentTvTrack.title : null, nearbyObjects: [], recentLines: [...(r.lastLines || [])].slice(-6),
  };
};

/**
 * Begin a peer conversation. Speaks the opening turn immediately.
 * opts: { speak = true, maxTurns }
 */
TownMindEngine.prototype.startPeerConversation = async function (speakerId, listenerId, topicHint = "", opts = {}) {
  const a = this.getResident(speakerId), b = this.getResident(listenerId);
  if (!a || !b || a.id === b.id) return null;
  for (const c of this.peerConversations.values()) {
    if (c.active && c.participants.includes(a.id) && c.participants.includes(b.id)) {
      const turn = await this.stepPeerConversation(c.id, opts);
      return { conversationId: c.id, resumed: true, turn };
    }
  }
  const id = "peer_" + (++this._peerSeq);
  const conv = { id, participants: [a.id, b.id], nextSpeakerId: a.id, topicHint: topicHint || "", history: [], active: true, startedAt: this.simTime, lastTurnAt: this.simTime, maxTurns: opts.maxTurns || PEER_MAX_TURNS, busy: false };
  this.peerConversations.set(id, conv);
  this._setChatting(a, b, id);
  this._setChatting(b, a, id);
  this.emit("peer:started", { conversationId: id, speakerId: a.id, listenerId: b.id, topicHint: conv.topicHint });
  const turn = await this.stepPeerConversation(id, opts);
  return { conversationId: id, resumed: false, turn };
};

TownMindEngine.prototype._endPeerConversation = function (conv, reason) {
  if (!conv.active) return;
  conv.active = false;
  conv.endedReason = reason;
  this._peerPairLastAt.set(pairKey(...conv.participants), this.simTime);
  for (const pid of conv.participants) {
    this._peerResidentLastAt.set(pid, this.simTime);
    const r = this.getResident(pid);
    if (r?.activeStatus?.status === "chatting_with_peer" && r.activeStatus.conversationId === conv.id) {
      r.statusHistory.push({ ...r.activeStatus, endedAt: this.simTime });
      r.activeStatus = { ...idleStatus(), startedAt: this.simTime };
      r.doing = r.kind === "Sprite" ? "fluttering around the Sprite Grove" : "exploring the town";
    }
  }
  this.emit("peer:ended", { conversationId: conv.id, participants: [...conv.participants], turns: conv.history.length, reason });
};

TownMindEngine.prototype.endPeerConversation = function (conversationId, reason = "ended") {
  const conv = this.peerConversations.get(conversationId);
  if (!conv) return false;
  this._endPeerConversation(conv, reason);
  return true;
};

/** Advance a conversation by one spoken turn (generated by NativeBrowserAiBrain.generatePeerTurn). */
TownMindEngine.prototype.stepPeerConversation = async function (conversationId, opts = {}) {
  const conv = this.peerConversations.get(conversationId);
  if (!conv || !conv.active || conv.busy) return null;
  conv.busy = true;
  try {
    const speaker = this.getResident(conv.nextSpeakerId);
    const listener = this.getResident(conv.participants.find((p) => p !== conv.nextSpeakerId));
    if (!speaker || !listener) { this._endPeerConversation(conv, "missing_resident"); return null; }
    const speakerCtx = this.buildPeerContext(speaker.id);
    const listenerCtx = this.buildPeerContext(listener.id);
    let turn;
    if (this.brain && typeof this.brain.generatePeerTurn === "function") {
      turn = await this.brain.generatePeerTurn(speakerCtx, listenerCtx, conv.history, conv.topicHint);
    } else {
      turn = { thought: "", reply: scrubSpeech(speaker.name + " smiles at " + listener.name + " and says hello."), moodShift: 1, memoryNote: null, source: "no-brain" };
    }
    const line = scrubSpeech(turn?.reply || "");
    const entry = { speakerId: speaker.id, speakerName: speaker.name, listenerId: listener.id, listenerName: listener.name, line, thought: scrubSpeech(turn?.thought || ""), at: this.simTime, source: turn?.source || null };
    conv.history.push(entry);
    conv.lastTurnAt = this.simTime;
    conv.nextSpeakerId = listener.id;

    for (const r of [speaker, listener]) {
      if (typeof turn?.moodShift === "number" && r === speaker) {
        if (typeof r.moodScore === "number") { r.moodScore = clamp(r.moodScore + turn.moodShift); this._refreshMoodLabel(r); }
        else if (typeof r.mood === "number") r.mood = clamp(r.mood + turn.moodShift);
      }
      if (r.needs) { r.needs.social = clamp(r.needs.social + 6); r.needs.fun = clamp(r.needs.fun + 3); r.needs.joy = clamp(r.needs.joy + 2); }
      r.peerChats = (r.peerChats || 0) + (r === speaker ? 1 : 0);
      if (!Array.isArray(r.lastLines)) r.lastLines = [];
    }
    speaker.lastLines.push(line);
    if (speaker.lastLines.length > 10) speaker.lastLines = speaker.lastLines.slice(-10);
    bumpBond(speaker, listener, 2);
    bumpBond(listener, speaker, 2);
    const note = turn?.memoryNote || (speaker.name + " shared a cheerful chat with " + listener.name + ".");
    const memText = scrubSpeech(note + (note.includes(line) ? "" : ' Said: "' + line + '"'));
    speaker.memories.push({ text: memText, source: "peer-chat:" + listener.id, ts: new Date().toISOString() });
    if (speaker.memories.length > 60) speaker.memories = speaker.memories.slice(-60);
    if (speaker.activeStatus?.status !== "chatting_with_peer") this._setChatting(speaker, listener, conv.id);
    if (listener.activeStatus?.status !== "chatting_with_peer") this._setChatting(listener, speaker, conv.id);

    const mid = { x: ((speaker.position?.x ?? 0) + (listener.position?.x ?? 0)) / 2, z: ((speaker.position?.z ?? 0) + (listener.position?.z ?? 0)) / 2 };
    const withinEarshot = dist2D(mid, this.playerPosition) <= (this.peerBanter.earshotM ?? PEER_EARSHOT_M);
    const payload = { conversationId: conv.id, speakerId: speaker.id, speakerName: speaker.name, listenerId: listener.id, listenerName: listener.name, line, tone: "cordial_funny", status: "chatting_with_peer", turnIndex: conv.history.length - 1, withinEarshot, speakerKind: speaker.kind || "woman", listenerKind: listener.kind || "woman", voice: { ...(speaker.voice || { pitch: 1, rate: 1 }) } };
    this.emit("peer:spoke", payload);
    if (withinEarshot && opts.speak !== false && this.peerBanter.speakAloud && this._peerSpeaker) {
      try { this._peerSpeaker(line, payload.voice, speaker.id); } catch {}
    }
    if (conv.history.length >= conv.maxTurns) this._endPeerConversation(conv, "completed");
    return payload;
  } finally {
    conv.busy = false;
  }
};

/** One banter turn between two residents: starts a conversation or continues the active one. */
TownMindEngine.prototype.runPeerBanterTurn = async function (speakerId, listenerId, topicHint = "", opts = {}) {
  for (const c of this.peerConversations.values()) {
    if (c.active && c.participants.includes(String(speakerId).toLowerCase()) && c.participants.includes(String(listenerId).toLowerCase())) {
      return this.stepPeerConversation(c.id, opts);
    }
  }
  const started = await this.startPeerConversation(speakerId, listenerId, topicHint, opts);
  return started ? started.turn : null;
};

TownMindEngine.prototype._stepPeerConversations = function (dt) {
  for (const conv of this.peerConversations.values()) {
    if (!conv.active || conv.busy || conv.manual) continue;
    if (this.simTime - conv.lastTurnAt < PEER_TURN_GAP_S) continue;
    const p = this.stepPeerConversation(conv.id).catch(() => null);
    this._pendingPeerWork.add(p);
    p.finally(() => this._pendingPeerWork.delete(p));
  }
};

TownMindEngine.prototype._maybeAutoPeerBanter = function () {
  const cfg = this.peerBanter;
  if (!cfg.enabled || !this.brain) return;
  if (this.simTime - cfg.lastAt < cfg.intervalS) return;
  const activeCount = [...this.peerConversations.values()].filter((c) => c.active).length;
  if (activeCount >= 2) return;
  const pair = this.findPeerConversationPair(cfg.maxDistanceM ?? 8, { respectCooldowns: true });
  cfg.lastAt = this.simTime;
  if (!pair) return;
  const p = this.startPeerConversation(pair.speakerId, pair.listenerId, "").catch(() => null);
  this._pendingPeerWork.add(p);
  p.finally(() => this._pendingPeerWork.delete(p));
};

/** Await any peer turns started by tick() (useful for tests and saves). */
TownMindEngine.prototype.flushPeerWork = async function () {
  while (this._pendingPeerWork.size) await Promise.allSettled([...this._pendingPeerWork]);
};

// ---------------------------------------------------------------------------------------------
// Per-being tabulas ("each one its own tabula")
// ---------------------------------------------------------------------------------------------

TownMindEngine.prototype.buildTabula = function (id, base = null) {
  const r = this.getResident(id);
  if (!r) return null;
  const isSprite = r.kind === "Sprite";
  const home = this.townPlan ? (this.townPlan.homes || []).find((h) => String(h.owner).toLowerCase() === r.id) : null;
  const peerBonds = r.bonds && typeof r.bonds === "object" && !Array.isArray(r.bonds) ? { ...r.bonds } : {};
  return {
    schemaVersion: 1,
    tabulaId: r.tabulaId || r.id,
    id: r.id,
    name: r.name,
    kind: isSprite ? "Sprite" : "woman",
    temperament: r.temperament,
    homeLot: home?.lot || r.homeLot || null,
    home: home ? { id: home.id, display: home.display, lot: home.lot, footprint_m: home.footprint_m } : (base?.home || null),
    position: { ...(r.position || r.spawn || { x: 0, z: 0 }) },
    spawn: { ...(r.spawn || r.position || { x: 0, z: 0 }) },
    voice: { ...(r.voice || { pitch: 1, rate: 1 }) },
    mood: r.mood,
    moodScore: typeof r.moodScore === "number" ? Math.round(r.moodScore) : null,
    needs: r.needs ? { ...r.needs } : null,
    bondTele: typeof r.bondTele === "number" ? Math.round(r.bondTele) : null,
    bonds: peerBonds,
    doing: r.doing,
    dayGoal: r.dayGoal || null,
    openTopics: [...(r.openTopics || [])],
    dream: r.dream || "",
    onMind: r.onMind || "",
    memories: (r.memories || []).map((m) => ({ ...m })),
    evolutions: (r.evolutions || []).map((e) => ({ ...e })),
    habits: [...(r.habits || [])],
    skills: { ...(r.skills || {}) },
    favoriteSongs: [...(r.favoriteSongs || [])],
    recentLines: [...(r.lastLines || [])],
    peerChats: r.peerChats || 0,
    activeStatus: r.activeStatus ? { ...r.activeStatus } : idleStatus(),
    statusHistory: (r.statusHistory || []).map((s) => ({ ...s })),
    heldObjectId: r.heldObjectId || null,
    updatedAt: new Date().toISOString(),
  };
};

TownMindEngine.prototype.applyTabula = function (id, data) {
  const r = this.getResident(id);
  if (!r || !data) return false;
  for (const k of ["memories", "evolutions", "habits", "favoriteSongs", "openTopics", "statusHistory"]) if (Array.isArray(data[k])) r[k] = data[k].map((x) => (x && typeof x === "object" ? { ...x } : x));
  if (Array.isArray(data.recentLines)) r.lastLines = [...data.recentLines];
  for (const k of ["skills", "bonds"]) if (data[k] && typeof data[k] === "object") r[k] = { ...data[k] };
  if (data.needs && r.needs) r.needs = { ...r.needs, ...data.needs };
  for (const k of ["mood", "moodScore", "bondTele", "doing", "dayGoal", "dream", "onMind", "peerChats", "heldObjectId"]) if (data[k] !== undefined && data[k] !== null) r[k] = data[k];
  if (data.activeStatus) r.activeStatus = { ...data.activeStatus };
  if (data.position) r.position = { ...data.position };
  return true;
};
