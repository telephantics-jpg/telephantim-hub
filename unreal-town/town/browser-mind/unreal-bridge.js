import { TownMindEngine } from "./mind-engine.js";
import { NativeBrowserAiBrain } from "./native-ai-brain.js";
import { BrowserVoiceBridge } from "./voice-bridge.js";
import { BrowserMindStore } from "./storage-idb.js";
import { TownBuildManager } from "./town-build.js";
import { scrubSpeech } from "./native-ai-brain.js";
import { parseVoiceCommand, applyVoiceCommand, listVoiceCommands, VOICE_COMMAND_CATALOG, RESIDENT_STATUSES } from "./voice-commands.js";
import { createDefaultMiniState, parseMiniTags, applyMiniTagsToResident, getPublicMiniState } from "./mini-capabilities.js";
import { AttentionSelector, ActiveBubbleManager, buildMiniAlphaCreation } from "./mini-alpha-hooks.js";

export class UnrealTownMindBridge {
  constructor(options = {}) {
    this.store = new BrowserMindStore(options.storageKey || "unreal_town_minds_v1");
    this.engine = new TownMindEngine(options.seedData || null);
    this.town = new TownBuildManager(this.engine);
    this.brain = new NativeBrowserAiBrain({
      modelId: options.modelId,
      onProgress: (p) => this.engine.emit("brain:progress", p),
      customGenerator: options.customGenerator,
    });
    this.voice = new BrowserVoiceBridge((text, meta) => {
      this.hearCommand(text, null, meta).catch((err) => console.error("[UnrealTownMind] hearCommand error:", err));
    });
    this.activeWomanId = options.defaultWomanId || "vessa";
    this._ready = false;
    // Voice-command routing: recognised commands set statuses directly; spoken replies still come
    // from the brain. Set false to restore the original pure-brain hearCommand behaviour.
    this.voiceCommandsEnabled = options.voiceCommands !== false;
    this.preferNearestForDefaultCommands = Boolean(options.preferNearest);
    this.engine.attachBrain(this.brain);
    this.engine.setPeerSpeaker((line, voice, id) => this.voice.speak(line, voice, id));
    if (options.peerBanter) this.engine.configurePeerBanter(options.peerBanter);
    this.tabulaBases = new Map();
    this.attention = new AttentionSelector(options.attention || {});
    this.bubbles = new ActiveBubbleManager(2);
    this.engine.on("peer:spoke", (ev) => { if (ev?.speakerId && ev?.line) this.showChatBubble(ev.speakerId, ev.speakerName, ev.line); });
  }

  async init(options = {}) {
    if (options.seedUrl && typeof fetch === "function") {
      const res = await fetch(options.seedUrl);
      if (res.ok) this.engine.loadSeed(await res.json());
    } else if (options.seedData) {
      this.engine.loadSeed(options.seedData);
    }

    if (options.townPlanUrl && typeof fetch === "function") {
      const res = await fetch(options.townPlanUrl);
      if (res.ok) { const plan = await res.json(); this.town.loadTownPlan(plan); this.engine.setTownPlan(plan); }
    } else if (options.townPlanData) {
      this.town.loadTownPlan(options.townPlanData);
      this.engine.setTownPlan(options.townPlanData);
    }

    await this._loadTabulaBases(options);

    if (options.banterUrl && typeof fetch === "function") {
      const res = await fetch(options.banterUrl);
      if (res.ok) this.brain.setBanterPack(await res.json());
    } else if (options.banterData) {
      this.brain.setBanterPack(options.banterData);
    }

    const saved = await this.store.load();
    if (saved) {
      this.engine.hydrate(saved);
      if (saved.buildState) this.town.hydrateBuildState(saved.buildState);
    }

    if (typeof window !== "undefined") {
      this.voice.attach(window);
      window.UnrealTownMind = this;
    }
    if (options.preloadBrain) {
      this.brain.init().catch((err) => this.engine.emit("brain:error", { error: String(err) }));
    }

    this._ready = true;
    this.engine.emit("mind:ready", this.getSnapshot());
    return this;
  }

  on(event, fn) { return this.engine.on(event, fn); }
  tick(dtSeconds) { this.engine.tick(dtSeconds); }
  loadBanterPack(pack) { return this.brain.setBanterPack(pack); }
  setActiveWoman(womanId) { const id = String(womanId || "").toLowerCase(); if (this.engine.women.has(id)) this.activeWomanId = id; }

  // Town & Build Mode API
  loadTownPlan(plan) { this.engine.setTownPlan(plan); return this.town.loadTownPlan(plan); }
  setBuildMode(mode) { return this.town.setBuildMode(mode); }
  placeItem(spec) { const r = this.town.placeItem(spec); this.saveNow().catch(() => {}); return r; }
  moveItem(id, patch) { const r = this.town.moveItem(id, patch); this.saveNow().catch(() => {}); return r; }
  removeItem(id) { const r = this.town.removeItem(id); this.saveNow().catch(() => {}); return r; }
  placeWall(spec) { const r = this.town.placeWall(spec); this.saveNow().catch(() => {}); return r; }
  removeWall(id) { const r = this.town.removeWall(id); this.saveNow().catch(() => {}); return r; }
  contributeBlueprint(bpId, womanId, delta) { const r = this.town.contributeBlueprint(bpId, womanId, delta); this.saveNow().catch(() => {}); return r; }
  getCatalog() { return this.town.getCatalog(); }
  getTownSummary() { return this.town.getTownSummary(); }

  resolveTargetWoman(text, explicitId = null) {
    if (explicitId && this.engine.women.has(String(explicitId).toLowerCase())) return String(explicitId).toLowerCase();
    const low = String(text || "").toLowerCase();
    for (const w of this.engine.getResidents()) {
      const re = new RegExp(`\\b${w.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`);
      if (re.test(low)) return w.id;
    }
    return this.activeWomanId;
  }

  async hearCommand(text, targetWomanId = null, meta = {}) {
    const clean = String(text || "").trim();
    if (!clean) return null;
    if (this.voiceCommandsEnabled && !meta.skipVoiceCommands) {
      const parsed = this.parseVoiceCommand(clean, targetWomanId);
      if (parsed.matched) return this.handleVoiceCommand(clean, parsed, { ...meta, targetWomanId });
    }
    const womanId = this.resolveTargetWoman(clean, targetWomanId);
    const ctx = this.engine.buildBrainContext(womanId);
    if (!ctx) return null;
    this.engine.emit("command:heard", { womanId, text: clean, source: meta.source || "mic" });
    const decision = await this.brain.thinkAndReply(ctx, clean);
    const parsedMini = parseMiniTags(decision.reply || "");
    if (parsedMini.hasAny) decision.reply = parsedMini.cleanText;
    const updatedWoman = this.engine.applyBrainDecision(womanId, decision);
    const liveResident = this.engine.getResident ? this.engine.getResident(womanId) : this.engine.women.get(String(womanId || "").toLowerCase());
    if (parsedMini.hasAny && liveResident) {
      const applied = applyMiniTagsToResident(liveResident, parsedMini.tags);
      for (const ev of applied.events) this.engine.emit(ev.type, ev.payload);
    }
    if (decision.reply) {
      this.showChatBubble(womanId, ctx.name, decision.reply);
      this.voice.speak(decision.reply, updatedWoman?.voice, womanId);
    }
    const result = { womanId, name: ctx.name, heard: clean, thought: decision.thought, reply: decision.reply, action: decision.action, targetObject: decision.targetObject, memoryNote: decision.memoryNote, evolutionNote: decision.evolutionNote, woman: updatedWoman };
    this.engine.emit("woman:spoke", result);
    await this.saveNow();
    return result;
  }

  registerObject(obj) { return this.engine.registerObject(obj); }
  onObjectEvent(evt) { const r = this.engine.onObjectEvent(evt); this.saveNow().catch(() => {}); return r; }
  onTvSongChanged(track) { this.engine.onTvSongChanged(track); this.saveNow().catch(() => {}); }
  createCustomCharacter(spec) { const w = this.engine.createCustomCharacter(spec); this.saveNow().catch(() => {}); return w; }
  updateWomanPosition(womanId, x, z) { this.engine.updateWomanPosition(womanId, x, z); }
  updateResidentPosition(residentId, x, z) { return this.engine.updateResidentPosition(residentId, x, z); }
  getVisualState(womanId) { return this.engine.getVisualState(womanId); }
  getSnapshot() { return { ...this.engine.getSnapshot(), town: this.town.getTownSummary() }; }
  async saveNow() {
    const ok = await this.store.save({ ...this.engine.serialize(), buildState: this.town.serializeBuildState() });
    await this.saveAllTabulas().catch(() => {});
    return ok;
  }

  // ------------------------------------------------------------------------------------------
  // Voice commands & statuses
  // ------------------------------------------------------------------------------------------

  getVoiceCommands() { return listVoiceCommands(); }
  getResidentStatuses() { return [...RESIDENT_STATUSES]; }
  setVoiceCommandsEnabled(on) { this.voiceCommandsEnabled = Boolean(on); return this.voiceCommandsEnabled; }
  setPlayerPosition(x, z) { return this.engine.setPlayerPosition(x, z); }
  markStatusAchieved(residentId) { return this.engine.markStatusAchieved(residentId); }
  getActiveStatus(residentId) { const r = this.engine.getResident(residentId); return r?.activeStatus ? { ...r.activeStatus } : null; }

  parseVoiceCommand(text, explicitTargetId = null) {
    return parseVoiceCommand(text, {
      residents: this.engine.getResidents(),
      activeId: this.activeWomanId,
      explicitTargetId,
      playerPosition: this.engine.playerPosition,
      preferNearest: this.preferNearestForDefaultCommands,
      objects: this.engine.objects,
    });
  }

  /**
   * Execute a recognised voice command: sets each addressed resident's activeStatus, then lets the
   * brain speak an in-character reply for the first addressed resident (falls back to a short
   * cordial acknowledgement when the brain is unavailable). "talk to X" starts a peer conversation.
   */
  async handleVoiceCommand(text, parsed = null, meta = {}) {
    const cmd = parsed && parsed.matched ? parsed : this.parseVoiceCommand(text, meta.targetWomanId || null);
    if (!cmd.matched) return null;
    this.engine.emit("command:heard", { womanId: cmd.targetWomanId, text: cmd.raw, source: meta.source || "mic", commandId: cmd.commandId });
    const applied = applyVoiceCommand(this.engine, cmd, this.engine.playerPosition);
    const first = applied.results[0] || null;
    const results = [];
    let peer = null;

    for (const res of applied.results) {
      let reply = res.reply;
      let thought = "";
      const isWoman = this.engine.women.has(res.residentId);
      if (res === first && isWoman && cmd.commandId !== "talk_to_peer") {
        try {
          const ctx = this.engine.buildBrainContext(res.residentId);
          const decision = await this.brain.thinkAndReply(ctx, 'Tele says: "' + cmd.raw + '". You are now ' + res.status.replace(/_/g, " ") + ". Reply briefly, warmly and with a little humour, in character.");
          if (decision?.reply) { reply = decision.reply; thought = decision.thought || ""; }
          if (decision?.memoryNote) this.engine.recordMemory(res.residentId, decision.memoryNote, "voice-command");
          if (typeof decision?.moodShift === "number") this.engine.applyBrainDecision(res.residentId, { moodShift: decision.moodShift });
        } catch {}
      }
      reply = scrubSpeech(reply);
      const r = this.engine.getResident(res.residentId);
      if (r) { if (!Array.isArray(r.lastLines)) r.lastLines = []; r.lastLines.push(reply); if (r.lastLines.length > 10) r.lastLines = r.lastLines.slice(-10); }
      results.push({ ...res, reply, thought, activeStatus: r?.activeStatus ? { ...r.activeStatus } : res.activeStatus });
    }

    if (cmd.commandId === "talk_to_peer" && first && first.peerId) {
      peer = await this.engine.startPeerConversation(first.residentId, first.peerId, "", { speak: false });
      if (peer?.turn?.line && results[0]) results[0].reply = peer.turn.line;
    }

    const speaker = results[0] || null;
    if (speaker?.reply && cmd.commandId !== "talk_to_peer") {
      const r = this.engine.getResident(speaker.residentId);
      this.voice.speak(speaker.reply, r?.voice, speaker.residentId);
    }

    const out = {
      handled: "voice_command",
      commandId: cmd.commandId,
      scope: cmd.scope,
      addressing: cmd.addressing,
      heard: cmd.raw,
      parsed: cmd,
      womanId: speaker?.residentId || null,
      residentId: speaker?.residentId || null,
      name: speaker?.name || null,
      reply: speaker?.reply || "",
      thought: speaker?.thought || "",
      action: cmd.commandId === "tv_control" && cmd.tvAction !== "off" ? "turn_on_tv" : (speaker?.status || null),
      status: speaker?.status || null,
      activeStatus: speaker?.activeStatus || null,
      results,
      peerConversationId: peer?.conversationId || null,
      peerTurn: peer?.turn || null,
      woman: speaker && this.engine.women.has(speaker.residentId) ? this.engine._publicWoman(this.engine.women.get(speaker.residentId)) : null,
    };
    this.engine.emit("voice:command_result", out);
    if (speaker) this.engine.emit("woman:spoke", { womanId: speaker.residentId, name: speaker.name, heard: cmd.raw, thought: out.thought, reply: out.reply, action: out.action, targetObject: speaker.activeStatus?.targetObjectId || null, memoryNote: null, evolutionNote: null, woman: out.woman, commandId: cmd.commandId, activeStatus: out.activeStatus });
    await this.saveNow().catch(() => {});
    return out;
  }

  // ------------------------------------------------------------------------------------------
  // Peer-to-peer banter
  // ------------------------------------------------------------------------------------------

  findPeerConversationPair(maxDistanceM = 8) { return this.engine.findPeerConversationPair(maxDistanceM); }
  startPeerConversation(speakerId, listenerId, topicHint = "", opts = {}) { return this.engine.startPeerConversation(speakerId, listenerId, topicHint, opts); }
  stepPeerConversation(conversationId, opts = {}) { return this.engine.stepPeerConversation(conversationId, opts); }
  endPeerConversation(conversationId, reason) { return this.engine.endPeerConversation(conversationId, reason); }
  runPeerBanterTurn(speakerId, listenerId, topicHint = "", opts = {}) { return this.engine.runPeerBanterTurn(speakerId, listenerId, topicHint, opts); }
  setPeerBanter(opts = {}) { return this.engine.configurePeerBanter(opts); }
  async flushPeerWork() { return this.engine.flushPeerWork(); }

  // ------------------------------------------------------------------------------------------
  // Per-being tabulas
  // ------------------------------------------------------------------------------------------

  async _loadTabulaBases(options = {}) {
    if (options.tabulaData) {
      const arr = Array.isArray(options.tabulaData) ? options.tabulaData : Object.values(options.tabulaData);
      for (const t of arr) if (t && t.id) this.tabulaBases.set(String(t.id).toLowerCase(), t);
      return;
    }
    if (typeof fetch !== "function") return;
    try {
      let indexUrl = options.tabulaIndexUrl || null;
      if (!indexUrl) {
        const baseUrl = options.tabulaBaseUrl || (options.seedUrl ? new URL("tabulas/", new URL(options.seedUrl, typeof location !== "undefined" ? location.href : "http://localhost/")).href : null);
        if (!baseUrl) return;
        indexUrl = baseUrl + "index.json";
      }
      let index = options.tabulaIndex || null;
      if (!index) { const res = await fetch(indexUrl); if (res.ok) index = await res.json(); }
      for (const entry of index?.tabulas || []) {
        const url = new URL(entry.file || (entry.id + ".json"), indexUrl).href;
        const res = await fetch(url);
        if (res.ok) { const t = await res.json(); if (t?.id) this.tabulaBases.set(String(t.id).toLowerCase(), t); }
      }
    } catch {}
  }

  /** Live tabula for one resident (base file merged with the live mind state). */
  getTabula(id) {
    const k = String(id || "").toLowerCase();
    const live = this.engine.buildTabula(k, this.tabulaBases.get(k) || null);
    if (!live) return null;
    const base = this.tabulaBases.get(k);
    return base ? { ...base, ...live, seedMemories: base.memories || [] } : live;
  }

  getAllTabulas() {
    const out = {};
    for (const r of this.engine.getResidents()) out[r.id] = this.getTabula(r.id);
    return out;
  }

  /** Persist one resident's tabula (or a supplied tabula object) to per-being storage. */
  async saveTabula(id, data = null) {
    const k = String(id || "").toLowerCase();
    if (data) this.engine.applyTabula(k, data);
    const tab = this.getTabula(k);
    if (!tab) return false;
    return this.store.saveTabula(k, tab);
  }

  async loadTabula(id) { return this.store.loadTabula(id); }

  async saveAllTabulas() {
    const res = {};
    for (const r of this.engine.getResidents()) res[r.id] = await this.store.saveTabula(r.id, this.getTabula(r.id));
    return res;
  }

  async loadAllTabulas() { return this.store.loadAllTabulas(); }

  async restoreTabulas() {
    const stored = await this.store.loadAllTabulas();
    let n = 0;
    for (const [id, data] of Object.entries(stored || {})) if (this.engine.applyTabula(id, data)) n++;
    return n;
  }

  // Mini-inspired autonomy: personal shelf, "Leave something", private journal, whims & ideal state
  leaveSomething(residentId, item, from = "Joshua") {
    const r = this.engine.getResident ? this.engine.getResident(residentId) : this.engine.women.get(String(residentId || "").toLowerCase());
    if (!r) return null;
    if (!r.miniState) r.miniState = createDefaultMiniState();
    const cleanItem = scrubSpeech(String(item || "").trim());
    if (!cleanItem) return null;
    const entry = { item: cleanItem, from: String(from || "Joshua"), at: Date.now() };
    r.miniState.inbox.push(entry);
    if (r.miniState.inbox.length > 30) r.miniState.inbox.shift();
    if (!r.miniState.shelf.some((x) => x.item === cleanItem)) {
      r.miniState.shelf.push({ item: cleanItem, at: entry.at, from: entry.from });
    }
    this.engine.emit("resident:shelf", { residentId: r.id, name: r.name, item: cleanItem, from: entry.from, shelfCount: r.miniState.shelf.length });
    this.saveNow().catch(() => {});
    return getPublicMiniState(r);
  }

  applyMiniReplyTags(residentId, rawText) {
    const r = this.engine.getResident ? this.engine.getResident(residentId) : this.engine.women.get(String(residentId || "").toLowerCase());
    const parsed = parseMiniTags(rawText);
    if (r && parsed.hasAny) {
      const applied = applyMiniTagsToResident(r, parsed.tags);
      for (const ev of applied.events) this.engine.emit(ev.type, ev.payload);
      this.saveNow().catch(() => {});
    }
    return parsed;
  }

  shareJournalEntry(residentId) {
    const r = this.engine.getResident ? this.engine.getResident(residentId) : this.engine.women.get(String(residentId || "").toLowerCase());
    if (!r || !r.miniState || !r.miniState.privateJournal.length) return null;
    const latest = [...r.miniState.privateJournal].reverse().find((j) => !j.shared);
    if (!latest) return null;
    latest.shared = true;
    r.miniState.sharedJournal.push({ text: latest.text, at: latest.at });
    this.engine.emit("resident:journal_shared", { residentId: r.id, name: r.name, text: latest.text });
    this.saveNow().catch(() => {});
    return latest.text;
  }

  getMiniState(residentId) {
    const r = this.engine.getResident ? this.engine.getResident(residentId) : this.engine.women.get(String(residentId || "").toLowerCase());
    return r ? getPublicMiniState(r) : null;
  }

  // v5: Attention-based auto-selection, max-2 floating bubbles + live interruption, and Mini Alpha creative hooks
  updatePlayerAttention(playerPos, lookDir = null) {
    if (playerPos) this.setPlayerPosition(playerPos.x ?? 0, playerPos.z ?? 0);
    const residents = this.engine.getResidents ? this.engine.getResidents() : [...this.engine.women.values()];
    const res = this.attention.evaluate(residents, playerPos, lookDir, this.bubbles.getActiveIds());
    if (res && typeof res === "object" && res.residentId) {
      if (res.changed) {
        this.activeWomanId = res.residentId;
        this.engine.emit("attention:changed", res);
      }
      return res;
    }
    return { residentId: this.activeWomanId, changed: false };
  }

  showChatBubble(residentId, name, text, durationMs = 6500) {
    const out = this.bubbles.show(residentId, name, text, durationMs);
    for (const intr of out.interrupted) this.engine.emit("bubble:interrupt", intr);
    if (out.bubble) this.engine.emit("bubble:show", out.bubble);
    return out;
  }

  interruptSpeakers(residentId = null) {
    const removed = this.bubbles.interrupt(residentId);
    for (const intr of removed) this.engine.emit("bubble:interrupt", intr);
    if (!residentId && typeof window !== "undefined" && window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    return removed;
  }

  getActiveBubbles() { return this.bubbles.getActive(); }

  triggerMiniAlphaCreate(residentId, kind = "sound_sculpture", prompt = "") {
    const r = this.engine.getResident ? this.engine.getResident(residentId || this.activeWomanId) : this.engine.women.get(String(residentId || this.activeWomanId).toLowerCase());
    if (!r) return null;
    const creation = buildMiniAlphaCreation(r, kind, prompt);
    this.leaveSomething(r.id, creation.title, r.name);
    this.engine.emit("minialpha:create", creation);
    this.saveNow().catch(() => {});
    return creation;
  }
}



export { TownMindEngine, NativeBrowserAiBrain, BrowserVoiceBridge, BrowserMindStore, TownBuildManager, parseMiniTags, getPublicMiniState, AttentionSelector, ActiveBubbleManager, buildMiniAlphaCreation };
export { parseVoiceCommand, applyVoiceCommand, listVoiceCommands, VOICE_COMMAND_CATALOG, RESIDENT_STATUSES } from "./voice-commands.js";
export { BrowserTabulaStore } from "./storage-idb.js";
