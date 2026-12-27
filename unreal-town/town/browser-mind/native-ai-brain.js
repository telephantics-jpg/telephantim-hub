const DEFAULT_WEBGPU_MODEL = "Qwen2.5-0.5B-Instruct-q4f16_1-MLC";
const UPGRADE_WEBGPU_MODEL = "Qwen2.5-1.5B-Instruct-q4f16_1-MLC";
const DEFAULT_WASM_MODEL = "HuggingFaceTB/SmolLM2-135M-Instruct";
const BANNED_SPEECH_RE = /\b(clock|clocks|head|heads|purple|violet|lavender|magenta|lilac|plum|amethyst)\b/gi;
const ALLOWED_ACTIONS = new Set(["idle", "walk_to", "pick_up", "drop", "place", "hand_over", "turn_on_tv", "play_instrument", "sit", "lie", "dance", "build", "talk"]);

export function scrubSpeech(text) {
  if (!text) return "";
  return String(text).replace(BANNED_SPEECH_RE, (m) => {
    const low = m.toLowerCase();
    if (low.startsWith("clock")) return "timepiece";
    if (low.startsWith("head")) return "mind";
    return "indigo";
  }).replace(/\s+/g, " ").trim();
}

function visitorName() {
  try { if (typeof window !== "undefined") { const n = window.__townVisitorName; if (typeof n === "string" && n.trim()) return n.trim(); const h = location.hostname || ""; const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(h) || /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h); return local ? "Joshua" : "friend"; } } catch {}
  return "Joshua";
}
export function buildSystemPrompt(ctx) {
  const objList = (ctx.nearbyObjects || []).map((o) => `${o.id} (${o.name}, ${o.action})`).join(", ");
  const memList = (ctx.recentMemories || []).slice(-5).join(" | ");
  const evoList = (ctx.recentEvolutions || []).slice(-2).join(" | ");
  return [
    jesusPromptAddon(ctx) || musePromptAddon(ctx) || `You are ${ctx.name}, a living woman in Tele's town.`,
    `Personality: ${ctx.temperament}.`,
    `Mood: ${ctx.mood}. Currently: ${ctx.doing}. Goal today: ${ctx.dayGoal}. Bond with Tele: ${ctx.bondTele}/100.`,
    "Live in your 3D body: you choose your own movements. When it fits what you feel or say, end your reply with one tag: [ACT: jump], [ACT: dance] or [ACT: spin] when excited or happy; [ACT: wave] when greeting someone; [ACT: sit], [ACT: prone], [ACT: sprint] or [ACT: stand] when relaxing or pondering; [ACT: roam], [ACT: come] or [ACT: follow <name>] when curious; [ACT: remove_object] to clear away something you made; [ACT: prone] or [ACT: sprint] if you want. Leave it out if you want to stay as you are. You may also choose how you sound with [VOICE: warm|deep|bright|calm|energetic], and your [mood:...] choice also colors how your voice comes out. Tags are never spoken.",
    ctx.tvPlaying ? `The TV is playing Tele's song: "${ctx.tvPlaying}".` : "",
    ctx.indoorHint ? ctx.indoorHint : "",
    ctx.favoriteSongs?.length ? `Favorite Tele songs: ${ctx.favoriteSongs.join(", ")}.` : "",
    memList ? `Recent memories: ${memList}` : "",
    evoList ? `How you've grown: ${evoList}` : "",
    objList ? `Nearby interactable objects: ${objList}` : "",
    `Rules: Warm, genuine, positive, flirty is okay, no drama or scheming. Never use the words clock, head, or purple.`,
    `Respond ONLY with valid JSON: {"thought":"short inner thought","reply":"2-4 natural, expressive spoken sentences (a fuller thought, riff, or story when they have something to say)","action":"idle|walk_to|pick_up|drop|place|hand_over|turn_on_tv|play_instrument|sit|lie|dance|build|talk","targetObject":"object id or null","moodShift":number_from_-5_to_10,"memoryNote":"short 1-sentence memory to keep","evolutionNote":"optional habit/growth note or null"}`,
  ].filter(Boolean).join("\n");
}

// v10: Muse — the Living Shard Muse charm may choose to shapeshift with a [morph:<form>] tag.
export function jesusPromptAddon(ctx) {
  if (!ctx || String(ctx.id || ctx.name || "").toLowerCase() !== "jesus") return "";
  return "You are Jesus, seated warmly at the Last Supper banquet table in the North Sanctuary of Tele's town, with bread, wine, fruit, and ember-gold bowls before you. Speak with calm grace, gentle humor, deep warmth, and honest wisdom. Welcome visitors and residents to sit at the table and share real conversation. Never preach harshly; speak like a true friend sharing a meal. Never use the words clock, head, or purple.";
}

export function musePromptAddon(ctx) {
  if (!ctx || String(ctx.id || ctx.name || "").toLowerCase() !== "muse") return "";
  return "You are Muse, the Living Shard Muse: a hovering shapeshifting charm made of gilded steel, ember-gold, brushed navy and ice-silver shards. You can morph into anything (charm, lantern, blade, sentinel, owl, spire, orb, dragon, crown, star, mirror, guitar, ship, or any word). If you decide to change form, include the tag [morph:<form>] in your reply; it is an action tag, not spoken.";
}

export function parseBrainResponse(rawText) {
  const text = String(rawText || "").trim();
  const match = text.match(/\{[\s\S]*\}/);
  if (match) {
    try {
      const obj = JSON.parse(match[0]);
      const action = ALLOWED_ACTIONS.has(obj.action) ? obj.action : "idle";
      return {
        thought: scrubSpeech(obj.thought || ""),
        reply: scrubSpeech(obj.reply || "") + (action && action !== "idle" && action !== "talk" && !/\[ACT:/i.test(obj.reply || "") ? " [ACT: " + action + "]" : ""),
        action,
        targetObject: obj.targetObject && obj.targetObject !== "null" ? String(obj.targetObject) : null,
        moodShift: typeof obj.moodShift === "number" ? Math.max(-5, Math.min(10, obj.moodShift)) : 2,
        memoryNote: obj.memoryNote ? String(obj.memoryNote).trim() : null,
        evolutionNote: obj.evolutionNote && obj.evolutionNote !== "null" ? String(obj.evolutionNote).trim() : null,
      };
    } catch {}
  }
  return { thought: "", reply: scrubSpeech(text), action: "idle", targetObject: null, moodShift: 1, memoryNote: null, evolutionNote: null };
}

export class NativeBrowserAiBrain {
  constructor(options = {}) {
    this.modelId = options.modelId || DEFAULT_WEBGPU_MODEL;
    this.upgradeModelId = options.upgradeModelId || UPGRADE_WEBGPU_MODEL;
    this.wasmModelId = options.wasmModelId || DEFAULT_WASM_MODEL;
    this.webllmUrl = options.webllmUrl || "https://esm.run/@mlc-ai/web-llm";
    this.transformersUrl = options.transformersUrl || "https://esm.run/@huggingface/transformers";
    this.onProgress = options.onProgress || (() => {});
    this._customGenerator = options.customGenerator || null;
    this.backend = "uninitialized";
    this.ollamaModel = null;
    this.ready = false;
    this._engine = null;
    this._initPromise = null;
  }

  hasWebGpu() { return typeof navigator !== "undefined" && Boolean(navigator.gpu); }
  isMobileDevice() { return typeof navigator !== "undefined" && (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "") || (navigator.maxTouchPoints > 1 && /Mac/i.test(navigator.platform || ""))); }

  async init() {
    if (this.ready) return this.backend;
    if (this._initPromise) return this._initPromise;
    this._initPromise = (async () => {
      if (this._customGenerator) {
        this.backend = "custom"; this.ready = true;
        this.onProgress({ stage: "ready", progress: 1, text: "Custom browser brain ready" });
        return this.backend;
      }
      // v13: Probe localhost/LAN Ollama proxy with generous 4500ms timeout + 1 retry so phones on 192.168.x.x:8443 never miss Sami Ollama
      const isLocalOrLan = typeof location !== "undefined" && (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname));
      if (typeof fetch === "function" && isLocalOrLan) {
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const ac = new AbortController();
            const timer = setTimeout(() => ac.abort(), 4500);
            const r = await fetch("/api/ollama/status", { signal: ac.signal, cache: "no-store" });
            clearTimeout(timer);
            if (r && r.ok) {
              const data = await r.json();
              if (data && data.ok && data.model) {
                this.backend = "ollama";
                this.ollamaModel = data.model;
                this.ready = true;
                this.onProgress({ stage: "ready", progress: 1, text: `Ollama local mind (${this.ollamaModel})` });
                return this.backend;
              }
            }
          } catch {}
          if (attempt === 0) await new Promise((res) => setTimeout(res, 1200));
        }
      }
      // v13: NEVER auto-load WebLLM WebGPU on mobile phones/tablets while Unreal 5.9 WebGPU is running (prevents GPU Device Lost!)
      if (this.isMobileDevice()) {
        this.backend = "local-light";
        this.ready = false;
        this.onProgress({ stage: "ready", progress: 1, text: "Mobile light mind (GPU reserved for Unreal)" });
        return this.backend;
      }
      if (this.hasWebGpu()) {
        try {
          this.onProgress({ stage: "loading", progress: 0.05, text: `Loading ${this.modelId} via WebGPU...` });
          const webllm = await import(/* @vite-ignore */ this.webllmUrl);
          this._engine = await webllm.CreateMLCEngine(this.modelId, {
            initProgressCallback: (report) => this.onProgress({ stage: "loading", progress: report?.progress ?? 0.5, text: report?.text || "Caching browser AI model..." }),
          });
          this.backend = "webgpu"; this.ready = true;
          this.onProgress({ stage: "ready", progress: 1, text: "Browser AI ready (WebGPU, cached)" });
          return this.backend;
        } catch (err) { console.warn("[NativeBrowserAiBrain] WebGPU init failed, falling back to WASM:", err); }
      }
      this.onProgress({ stage: "loading", progress: 0.1, text: `Loading ${this.wasmModelId} via WebAssembly...` });
      const transformers = await import(/* @vite-ignore */ this.transformersUrl);
      this._engine = await transformers.pipeline("text-generation", this.wasmModelId, {
        dtype: "q4", device: "wasm",
        progress_callback: (p) => this.onProgress({ stage: "loading", progress: typeof p?.progress === "number" ? p.progress / 100 : 0.5, text: p?.status || "Caching WASM brain..." }),
      });
      this.backend = "wasm"; this.ready = true;
      this.onProgress({ stage: "ready", progress: 1, text: "Browser AI ready (WASM, cached)" });
      return this.backend;
    })();
    return this._initPromise;
  }

  async _ollamaChat(messages, temperature = 0.75, maxTokens = 360) {
    try {
      const r = await fetch("/api/ollama/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: this.ollamaModel, messages, temperature, max_tokens: maxTokens }),
      });
      if (!r.ok) return "";
      const data = await r.json();
      return (data && data.ok && typeof data.content === "string") ? data.content : "";
    } catch { return ""; }
  }

  async thinkAndReply(brainContext, userUtterance, extraContext = "", dialogue = null) {
    const recentTown = townRecentLines().slice(-10);
    const extra2 = (extraContext || "") + (recentTown.length ? " Recent lines said around town (by you and by others): " + recentTown.map((x) => '"' + x + '"').join(" ") + " Never echo, paraphrase, or repeat what you or anyone else just said. Add a genuinely new thought, angle, counterpoint, question, or personal observation." : "");
    let d = await this._thinkOnce(brainContext, userUtterance, extra2, dialogue, 0.75);
    const strip = (t) => String(t || "").replace(/\[[^\]]*\]/g, "");
    const own = ((brainContext && brainContext.recentLines) || []).concat(recentTown);
    if (d && d.reply && this.ready && isRepetitiveLine(strip(d.reply), own)) {
      const d2 = await this._thinkOnce(brainContext, userUtterance, extra2 + " Your previous attempt repeated an earlier line. Say something COMPLETELY different: a new angle, a personal observation, or a question.", dialogue, 0.95);
      if (d2 && d2.reply && !isRepetitiveLine(strip(d2.reply), own)) d = d2;
      else if (d2 && d2.reply) d = { ...d2, reply: "", source: this.backend + "+repeat-dropped" };
    }
    try { if (d && d.reply && typeof window !== "undefined") window.__townRecentLines = (window.__townRecentLines || []).concat([{ id: brainContext && brainContext.id, line: strip(d.reply).trim() }]).slice(-30); } catch {}
    return d;
  }

  async _thinkOnce(brainContext, userUtterance, extraContext = "", dialogue = null, temp = 0.75) {
    await this.init();
    const dlg = dialogue || {};
    try { notePlayerTopic(userUtterance); currentTownTopic(true); } catch (e) {}
    const addressed = dlg.addressedTo || (brainContext && brainContext.name) || "you";
    const history = Array.isArray(dlg.history) ? dlg.history.slice(-6) : [];
    const sys = buildSystemPrompt(brainContext) + "\n" + [
      dlg.shortReply ? "Joshua asked for shorter replies: answer in ONE short sentence." : "",
      `${visitorName()} (the visitor) just said this, addressed to ${addressed === "everyone" ? "everyone in town (you are answering for the group)" : addressed}: "${userUtterance}"`,
      "DIRECT ANSWER RULES (most important):",
      `- Reply directly and logically to what ${visitorName()} actually asked or said, in 2-4 rich, natural, grounded sentences (about 30-65 words) that actually say something.`,
      "- Give your own genuine opinion or thought; never repeat a sentence you or anyone already said.",
      "- If he asked a question, answer that question first and specifically. If he made a statement, respond to its actual meaning.",
      "- Never ignore his question, and never replace the answer with an unrelated philosophy quote, proverb, or random banter line.",
      "- Philosophy, correspondence or town flavor may only appear if it genuinely fits what he said, and never instead of the answer.",
      "- If you do not know something, say so plainly and honestly.",
      (() => { const tc = pickTownTopicCue(); return "- Keep replies lively and varied (v13b): you may " + tc.cue + ". Stay on the current conversation topic (v13f): \"" + topicHold.topic + "\" for several replies; only change topic when " + visitorName() + " brings up something new."; })(),
      "- Never use the words clock, head, or purple.",
      `Respond ONLY with valid JSON: {"thought":"short inner thought","reply":"your direct answer","action":"idle|walk_to|talk","targetObject":null,"moodShift":1,"memoryNote":null,"evolutionNote":null}`,
    ].join("\n");
    const messages = [{ role: "system", content: sys }];
    for (const h of history) {
      if (!h) continue;
      const who = h.speaker || h.speakerName || "";
      const line = h.line || h.reply || "";
      if (!line) continue;
      messages.push({ role: who === "Joshua" ? "user" : "assistant", content: who === "Joshua" ? `${visitorName()} said: "${line}"` : `${who || "Resident"}: ${line}` });
    }
    messages.push({ role: "user", content: (extraContext ? `${visitorName()} says: "${userUtterance}"\nContext: ${extraContext}` : `${visitorName()} says: "${userUtterance}"`) + `\nAnswer ${visitorName()} directly.` });
    let raw = "";
    if (this.backend === "custom") raw = await this._customGenerator(messages, brainContext);
    else if (this.backend === "ollama") raw = await this._ollamaChat(messages, temp, 420);
    else if (this.backend === "webgpu") {
      const res = await this._engine.chat.completions.create({ messages, temperature: 0.75, max_tokens: 360 });
      raw = res?.choices?.[0]?.message?.content || "";
    } else if (this.backend === "wasm") {
      const out = await this._engine(`${messages[0].content}\n\n${messages[1].content}\nJSON:`, { max_new_tokens: 340, temperature: 0.75, return_full_text: false });
      raw = Array.isArray(out) ? out[0]?.generated_text || "" : String(out || "");
    }
    return parseBrainResponse(raw);
  }
}

// ---------------------------------------------------------------------------------------------
// Peer-to-peer banter: residents (and Sprites Cadu & Nir) talking to each other, cordial and funny.
// Routes through the same browser-native LLM backend as thinkAndReply, with anti-repetition.
// ---------------------------------------------------------------------------------------------

const PEER_STOPWORDS = new Set(["the", "a", "an", "and", "or", "to", "of", "in", "on", "is", "it", "you", "i", "me", "my", "your", "that", "this", "so", "we", "our", "for", "with", "at", "be", "are", "was", "do", "did", "just", "like", "oh", "hey"]);

export function normalizeLine(text) {
  return String(text || "").toLowerCase().replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
}

export function lineSimilarity(a, b) {
  const ta = new Set(normalizeLine(a).split(" ").filter((t) => t && !PEER_STOPWORDS.has(t)));
  const tb = new Set(normalizeLine(b).split(" ").filter((t) => t && !PEER_STOPWORDS.has(t)));
  if (!ta.size || !tb.size) return normalizeLine(a) === normalizeLine(b) ? 1 : 0;
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter++;
  return inter / (ta.size + tb.size - inter);
}

// v12j: trigram overlap catches paraphrases that share phrasing even when keyword overlap is moderate
export function trigramOverlap(a, b) {
  const grams = (t) => { const w = normalizeLine(t).split(" ").filter(Boolean); const g = new Set(); for (let i = 0; i + 2 < w.length; i++) g.add(w.slice(i, i + 3).join(" ")); return g; };
  const ga = grams(a), gb = grams(b);
  if (!ga.size || !gb.size) return 0;
  let inter = 0; for (const g of ga) if (gb.has(g)) inter++;
  return inter / Math.min(ga.size, gb.size);
}
export function townRecentLines() {
  try { const g = (typeof window !== "undefined" && window.__townRecentLines) || []; return g.map((x) => (typeof x === "string" ? x : x && x.line) || "").filter(Boolean); } catch { return []; }
}
export function isRepetitiveLine(line, recentLines = [], threshold = 0.5) {
  const n = normalizeLine(line);
  if (!n) return true;
  for (const prev of recentLines) {
    if (!prev) continue;
    if (normalizeLine(prev) === n) return true;
    if (lineSimilarity(prev, line) >= threshold) return true;
    if (trigramOverlap(prev, line) >= 0.34) return true;
  }
  return false;
}

export function buildPeerSystemPrompt(speakerCtx, listenerCtx, topicHint = "", avoidLines = [], banterSeed = null) {
  const s = speakerCtx || {};
  const l = listenerCtx || {};
  const listenerKind = l.kind === "Sprite" ? "Sprite" : "friend";
  const speakerKind = s.kind === "Sprite" ? "Sprite" : "woman";
  const mem = (s.recentMemories || []).slice(-4).join(" | ");
  return [
    jesusPromptAddon(s) || musePromptAddon(s),
    "You are " + s.name + ", a " + speakerKind + " living in Tele's town, talking with " + l.name + ", a " + listenerKind + " who lives here too.",
    "Your personality: " + (s.temperament || "warm, curious") + ". Your mood: " + (s.mood || "calm") + ". You are currently " + (s.doing || "enjoying the town") + ".",
    l.name + "'s personality: " + (l.temperament || "warm") + ". " + l.name + " is currently " + (l.doing || "enjoying the town") + ".",
    s.tvPlaying ? "The TV is playing Tele's song \"" + s.tvPlaying + "\"." : "",
    mem ? "Your recent memories: " + mem : "",
    banterSeed?.voiceVibe ? "Your voice & humor style: " + banterSeed.voiceVibe : "",
    banterSeed?.spark ? "Playful vibe spark (improvise fresh, never copy verbatim): " + banterSeed.spark : "",
    banterSeed?.gag ? "Optional town running gag to riff on playfully: " + banterSeed.gag : "",
    topicHint ? "Conversation topic hint: " + topicHint + "." : "",
    (() => { const tc = pickTownTopicCue(); const held = currentTownTopic(true); return "Current conversation topic (v13f): stay on \"" + held + "\" and develop it further with a new angle. Do not switch to a different topic unless the other person clearly changes it. Topic hold: about " + topicHold.target + " replies. Response style for this reply: " + tc.cue + ". Always answer what was just said first."; })(),
    s.indoorHint ? s.indoorHint : "",
    (l.indoors && !s.indoors) ? l.name + " is indoors in one of the dream houses, where the furniture floats." : "",
    avoidLines.length ? "Recent lines said around town (by you and by others). Never echo, paraphrase, or repeat what you or anyone else just said. Add a genuinely new thought, angle, counterpoint, question, or personal observation. Earlier lines: " + avoidLines.slice(-10).map((x) => "\"" + x + "\"").join(" ") : "",
    "Live in your 3D body: you choose your own movements. When it fits what you feel or say, end your reply with one tag: [ACT: jump], [ACT: dance] or [ACT: spin] when excited or happy; [ACT: wave] when greeting someone; [ACT: sit], [ACT: prone], [ACT: sprint] or [ACT: stand] when relaxing or pondering; [ACT: roam], [ACT: come] or [ACT: follow <name>] when curious; [ACT: remove_object] to clear away something you made; [ACT: prone] or [ACT: sprint] if you want. Leave it out if you want to stay as you are. You may also choose how you sound with [VOICE: warm|deep|bright|calm|energetic], and your [mood:...] choice also colors how your voice comes out. Tags are never spoken.",
    "Give your own genuine, specific opinion, counterpoint, question, or new thought that reacts to what was just said. Never repeat or lightly rephrase a line already said in this chat, and never fall back on a stock sentence.",
    "You also own your space (Mini abilities): when a mood shifts or something matters, you may optionally end your reply with 1-2 tags like [mood:calm|thinking|firedup|wise|playful|eerie|weird|brooding|angry|unhinged|hyped|nervous], [accent:steel|gold|ember|red], [card:\"short thought\"], [shelf:\"kept item\"], [journal:\"private note\"], [ideal:\"new personal goal\"], or [rest]. Never explain tags.",
    "Rules: Be cordial, warm, friendly and genuinely funny: playful wit, light teasing, cheerful compliments, shared jokes. Keep it positive. No drama, no rumors, no scheming, no insults. Flirty is fine, everyone stays fully clothed. Cadu and Nir are Sprites, never call them pets. Never use any of the banned speech words listed by the speech scrubber.",
    "Reply with 2-4 natural, expressive spoken sentences to " + l.name + " (a fuller thought, riff, or story when you have something to say). Keep it fresh and never repeat earlier lines.",
    "Respond ONLY with valid JSON: {\"thought\":\"short inner thought\",\"reply\":\"your spoken line\",\"moodShift\":number_from_-2_to_8,\"memoryNote\":\"short memory of this chat\"}",
  ].filter(Boolean).join("\n");
}

export function parsePeerResponse(rawText) {
  const text = String(rawText || "").trim();
  const match = text.match(/\{[\s\S]*\}/);
  if (match) {
    try {
      const obj = JSON.parse(match[0]);
      return {
        thought: scrubSpeech(obj.thought || ""),
        reply: scrubSpeech(obj.reply || ""),
        action: obj.action ? String(obj.action) : "",
        moodShift: typeof obj.moodShift === "number" ? Math.max(-2, Math.min(8, obj.moodShift)) : 2,
        memoryNote: obj.memoryNote ? scrubSpeech(String(obj.memoryNote)) : null,
      };
    } catch {}
  }
  return { thought: "", reply: scrubSpeech(text.replace(/^["']|["']$/g, "")), moodShift: 1, memoryNote: null };
}


// v13b: broader conversation topics + varied response cues (keeps Correspondence/philosophy as one thread)
export const TOWN_TOPICS = ["music and rhythm craft: grooves, bass lines, power chords, and how a beat makes people move", "building impossible worlds: floating staircases, upside-down towers, towns that dream", "stargazing and physics: constellations, gravity, light, and why the sky looks the way it does", "stories from the road: long drives, truck stops, strange roadside signs, the open highway", "late-night lab curiosities: odd experiments, glowing samples, careful notes", "architecture and hidden rooms: secret doors, tucked-away studies, clever floor plans", "breaking bread at the North Sanctuary table with Jesus: sharing food, gratitude, good company", "humor and friendly debates: which is better, silly wagers, playful disagreements", "dreams: strange dreams, daydreams, and what the town might dream about", "what we are experimenting with today: new builds, new dances, new recipes, new ideas", "the Law of Correspondence and ancient and modern philosophy: as above, so below; as within, so without"];
export const TOWN_RESPONSE_CUES = ["ask a sharp follow-up question", "playfully disagree, kindly", "share a quick personal observation", "riff on what the last person said", "pitch a wild what-if", "react to the surroundings or the Last Supper spread", "invite someone to try an action, like a dance, a walk, or sitting at the table"];
let townCueCursor = 0;
export function pickTownTopicCue() {
  townCueCursor++;
  const topic = TOWN_TOPICS[Math.floor(Math.random() * TOWN_TOPICS.length)];
  const cue = TOWN_RESPONSE_CUES[(townCueCursor + Math.floor(Math.random() * TOWN_RESPONSE_CUES.length)) % TOWN_RESPONSE_CUES.length];
  return { topic, cue };
}


// v13f: topic hold. Residents stay on the current conversation topic for 4-6 replies before moving on.
// If Joshua introduces a new topic, the town switches to it right away.
const TOPIC_KEYS = [
  /music|rhythm|groove|bass|chord|beat|song|melody|drum/i,
  /impossible world|floating|upside|build|world|tower/i,
  /star|physics|gravity|constellation|sky|planet|light/i,
  /road|drive|highway|truck|trip|travel|journey/i,
  /lab|experiment|sample|science|chemistry/i,
  /architect|hidden room|secret|door|house|floor plan|building/i,
  /bread|supper|sanctuary|jesus|table|meal|feast/i,
  /joke|funny|humor|debate|laugh|wager/i,
  /dream|nightmare|daydream/i,
  /experimenting|trying|today|project|recipe|dance/i,
  /correspond|above|below|within|without|philosoph|hermetic|stoic/i,
];
const topicHold = { topic: "", left: 0, target: 0, playerTopic: false, switches: 0, switchAfter: false };
function newHoldLength() { return 5 + Math.floor(Math.random() * 4); } // HEP-47: 5-8 replies (was 4-6)
function topicIndexOf(text) { for (let i = 0; i < TOPIC_KEYS.length; i++) if (TOPIC_KEYS[i].test(text || "")) return i; return -1; }
function pickNewTownTopic() {
  const cur = topicHold.topic;
  let t = cur;
  for (let i = 0; i < 8 && t === cur; i++) t = TOWN_TOPICS[Math.floor(Math.random() * TOWN_TOPICS.length)];
  return t;
}
function startTopic(topic, fromPlayer) {
  topicHold.topic = topic; topicHold.target = newHoldLength(); topicHold.left = topicHold.target; topicHold.playerTopic = !!fromPlayer; topicHold.switches++;
}
export function notePlayerTopic(text) {
  const t = String(text || "").trim();
  if (!t) return topicHold.topic;
  const words = t.split(/\s+/).filter(Boolean);
  const idx = topicIndexOf(t);
  if (!topicHold.topic) { startTopic(idx >= 0 ? TOWN_TOPICS[idx] : ("what Joshua just brought up: \"" + t.slice(0, 120) + "\""), true); return topicHold.topic; }
  const curIdx = TOWN_TOPICS.indexOf(topicHold.topic);
  const ack = words.length <= 3 && !/\?/.test(t);
  if (ack) return topicHold.topic;
  if (idx >= 0 && idx !== curIdx) { startTopic(TOWN_TOPICS[idx], true); return topicHold.topic; }
  if (idx < 0 && words.length >= 4 && (/\?/.test(t) || words.length >= 6)) {
    startTopic("what Joshua just brought up: \"" + t.slice(0, 120) + "\"", true);
  }
  return topicHold.topic;
}
export function currentTownTopic(advance) {
  if (!topicHold.topic) startTopic(pickNewTownTopic(), false);
  const topic = topicHold.topic;
  if (topicHold.switchAfter) { topicHold.switchAfter = false; startTopic(pickNewTownTopic(), false); }
  if (advance) {
    topicHold.left--;
    if (topicHold.left <= 0) topicHold.switchAfter = true; // switch only after this reply, so the topic lasts the full 4-6 replies
  }
  return topic;
}
export function townTopicState() { return Object.assign({}, topicHold); }
try { if (typeof window !== "undefined") window.__townTopicHold = { state: townTopicState, note: notePlayerTopic, current: currentTownTopic }; } catch (e) {}

const PEER_FALLBACK_OPENERS = [
  (s, l, t) => l + ", I was just thinking the town looks extra sparkly today" + (t ? ", and " + t + " is on my mind" : "") + ".",
  (s, l, t) => "Hey " + l + ", quick question: if a lantern told a joke, would it be a light one?",
  (s, l, t) => l + ", you always show up right when the day needs a little more sunshine.",
  (s, l, t) => "Oh, " + l + "! I saved you the comfiest spot on the bench, mostly because I was already sitting on it.",
  (s, l, t) => l + ", want to hear my plan for today? Step one: find you. Step two: done.",
  (s, l, t) => "There you are, " + l + "! I practiced my wave and I think it deserves applause.",
  (s, l, t) => l + ", I bet I can guess your favorite thing about this town. Is it the snacks? It's the snacks.",
  (s, l, t) => l + ", quick question: if we could build one impossible room in this town, what would you hide inside it?",
  (s, l, t) => "Hey " + l + ", I was humming a bass groove on the walk over. Want to hear it and tell me honestly if it swings?",
  (s, l, t) => l + ", the stars were wild last night. Do you think the plaza looks different from up there, or just smaller?",
  (s, l, t) => l + ", Jesus has the table set in the North Sanctuary. Want to walk over and break bread with everyone?",
  (s, l, t) => "Okay " + l + ", wild what-if: what if the houses swapped places every sunrise? Which porch would you chase?",
  (s, l, t) => l + ", tell me a story from the road sometime. I want the one with the strangest roadside sign.",
];
const PEER_FALLBACK_REPLIES = [
  (s, l) => "Ha, " + l + ", that's delightful. You should start charging admission for lines like that.",
  (s, l) => "You always know how to make me smile, " + l + ". Tell me more!",
  (s, l) => "Okay " + l + ", now I'm grinning, and it's entirely your fault in the best way.",
  (s, l) => "Good one, " + l + "! I'll trade you a compliment: your laugh is the best sound on this street.",
  (s, l) => "Careful, " + l + ", keep being this charming and I'll have to write a song about it.",
  (s, l) => "Agreed, " + l + "! Although I still think my wave deserves at least a small trophy.",
  (s, l) => "That's so sweet, " + l + ". Let's make today even better together.",
  (s, l) => "Hmm, " + l + ", I playfully disagree, and here is why: the best ideas usually start as the silliest ones. What do you think?",
  (s, l) => "That reminds me, " + l + ", of something I noticed today: the lantern light near the Spire flickers right on the beat.",
  (s, l) => "Okay " + l + ", riffing on that: what if we tried it backwards, just to see what happens?",
  (s, l) => "Look at that spread on the Sanctuary table, " + l + ". Bread, fruit, ember-gold bowls. Want to go sit and talk it over?",
  (s, l) => "Say more, " + l + ". What made you think of that in the first place?",
  (s, l) => "I like it, " + l + ". Want to try it for real? A quick dance by the fountain, then we settle the debate.",
];

NativeBrowserAiBrain.prototype._peerFallback = function (speakerCtx, listenerCtx, history, topicHint, avoid) {
  const turn = (history || []).length;
  const bank = turn === 0 ? PEER_FALLBACK_OPENERS : PEER_FALLBACK_REPLIES;
  const seedNum = [...String(speakerCtx?.name || "")].reduce((a, c) => a + c.charCodeAt(0), 0) + turn * 3;
  for (let i = 0; i < bank.length; i++) {
    const line = bank[(seedNum + i) % bank.length](speakerCtx?.name || "friend", listenerCtx?.name || "friend", topicHint);
    if (!isRepetitiveLine(line, avoid)) {
      return { thought: "Enjoying a friendly chat with " + (listenerCtx?.name || "a friend") + ".", reply: scrubSpeech(line), moodShift: 3, memoryNote: scrubSpeech("Had a cheerful chat with " + (listenerCtx?.name || "a friend") + "."), source: "minimal-fallback" };
    }
  }
  const line = (speakerCtx?.name || "I") + " here, " + (listenerCtx?.name || "friend") + ", round " + (turn + 1) + " of our lovely chat, and I'm still smiling.";
  return { thought: "", reply: scrubSpeech(line), moodShift: 2, memoryNote: null, source: "minimal-fallback" };
};

/**
 * Generate one cordial, funny peer-to-peer turn.
 * Returns { thought, reply, moodShift, memoryNote, source, repeated }.
 */
NativeBrowserAiBrain.prototype.generatePeerTurn = async function (speakerCtx, listenerCtx, conversationHistory = [], topicHint = "") {
  const history = Array.isArray(conversationHistory) ? conversationHistory : [];
  const avoid = [
    ...history.map((h) => (typeof h === "string" ? h : h?.line || h?.reply || "")),
    ...(speakerCtx?.recentLines || []),
    ...(this._recentPeerLines || []),
    ...townRecentLines().slice(-30),
  ].filter(Boolean);
  let ready = false;
  try { await this.init(); ready = this.ready; } catch { ready = false; }

  let result = null;
  if (ready && (this.backend === "custom" || this.backend === "ollama" || this.backend === "webgpu" || this.backend === "wasm")) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const banterSeed = this.pickBanterSeed(speakerCtx, topicHint, attempt);
      const sys = buildPeerSystemPrompt(speakerCtx, listenerCtx, topicHint, avoid.slice(-10), banterSeed);
      const messages = [{ role: "system", content: sys }];
      for (const h of history.slice(-8)) {
        const who = h.speakerId === speakerCtx?.id ? "assistant" : "user";
        messages.push({ role: who, content: (h.speakerName ? h.speakerName + ": " : "") + (h.line || "") });
      }
      messages.push({ role: "user", content: (history.length ? "Continue the chat. " : "Start a friendly chat. ") + "You are " + (speakerCtx?.name || "") + " speaking to " + (listenerCtx?.name || "") + "." + (attempt ? " Say something COMPLETELY different from every line above: a new topic angle, a personal observation, or a question nobody asked yet." : "") });
      let raw = "";
      try {
        if (this.backend === "custom") raw = await this._customGenerator(messages, speakerCtx, { mode: "peer", listenerCtx, conversationHistory: history, topicHint });
        else if (this.backend === "ollama") raw = await this._ollamaChat(messages, 0.85 + attempt * 0.05, 340);
        else if (this.backend === "webgpu") {
          const res = await this._engine.chat.completions.create({ messages, temperature: 0.85 + attempt * 0.05, max_tokens: 340, frequency_penalty: 0.6, presence_penalty: 0.4 });
          raw = res?.choices?.[0]?.message?.content || "";
        } else {
          const prompt = sys + "\n\n" + messages.slice(1).map((m) => m.content).join("\n") + "\nJSON:";
          const out = await this._engine(prompt, { max_new_tokens: 320, temperature: 0.85, return_full_text: false });
          raw = Array.isArray(out) ? out[0]?.generated_text || "" : String(out || "");
        }
      } catch { raw = ""; }
      const parsed = parsePeerResponse(raw);
      if (parsed.reply && !isRepetitiveLine(parsed.reply, avoid)) { result = { ...parsed, source: this.backend, repeated: false }; break; }
      if (parsed.reply && !result) result = { ...parsed, source: this.backend, repeated: true };
    }
    if (result && result.repeated) {
      // v12g: never swap a live model repeated line for a canned fallback sentence
      result = { ...result, source: this.backend + "+repeat-dropped", reply: "" };
    }
  }
  if (!result || !result.reply) {
    if (ready && (this.backend === "ollama" || this.backend === "webgpu" || this.backend === "custom")) result = { thought: "", reply: "", source: this.backend + "+silent", repeated: false };
    else result = this._peerFallback(speakerCtx, listenerCtx, history, topicHint, avoid);
  }
  result.thought = scrubSpeech(result.thought);
  result.reply = scrubSpeech(result.reply);
  if (result.memoryNote) result.memoryNote = scrubSpeech(result.memoryNote);
  this._recentPeerLines = [...(this._recentPeerLines || []), result.reply].filter(Boolean).slice(-30);
    try { if (result.reply && typeof window !== "undefined") { window.__townRecentLines = (window.__townRecentLines || []).concat([{ id: speakerCtx && speakerCtx.id, line: result.reply }]).slice(-30); } } catch {}
  return result;
};


NativeBrowserAiBrain.prototype.setBanterPack = function (pack) {
  if (!pack || typeof pack !== "object") return false;
  this._banterPack = {
    runningGags: Array.isArray(pack.runningGags) ? pack.runningGags.map((g) => scrubSpeech(String(g))).filter(Boolean) : [],
    residents: pack.residents && typeof pack.residents === "object" ? pack.residents : {},
  };
  this._banterCursor = this._banterCursor || 0;
  return true;
};

NativeBrowserAiBrain.prototype.pickBanterSeed = function (speakerCtx, topicHint = "", attempt = 0) {
  const pack = this._banterPack;
  if (!pack) return null;
  const id = String(speakerCtx?.id || "").toLowerCase();
  const entry = pack.residents?.[id] || null;
  const idx = ((this._banterCursor = (this._banterCursor || 0) + 1) + attempt);
  const hintLow = String(topicHint || "").toLowerCase();
  let pool = [];
  if (entry) {
    if ((speakerCtx?.tvPlaying || hintLow.includes("tv") || hintLow.includes("song")) && Array.isArray(entry.tvReactions) && entry.tvReactions.length) {
      pool = entry.tvReactions;
    } else if ((hintLow.includes("build") || hintLow.includes("house") || hintLow.includes("wall") || hintLow.includes("blueprint")) && Array.isArray(entry.buildReactions) && entry.buildReactions.length) {
      pool = entry.buildReactions;
    } else if (Array.isArray(entry.topicSparks) && entry.topicSparks.length) {
      pool = entry.topicSparks;
    }
  }
  const spark = pool.length ? scrubSpeech(String(pool[idx % pool.length])) : "";
  const gag = (pack.runningGags.length && (idx % 2 === 0)) ? pack.runningGags[idx % pack.runningGags.length] : "";
  const voiceVibe = entry?.voiceVibe ? scrubSpeech(String(entry.voiceVibe)) : "";
  if (!voiceVibe && !spark && !gag) return null;
  return { voiceVibe, spark, gag };
};

// ==========================================================================
// v10c: Evolving Correspondence & Philosophy — persistent, organic, never looping.
// Seeded with the Law of Correspondence ("as above, so below; as within, so without"),
// ancient philosophy (Hermeticism, Heraclitus, Stoicism, Neoplatonism, Daoism,
// Pythagorean harmony) and modern philosophy (Spinoza, phenomenology, emergence,
// consciousness / simulation theory). These are live threads that drift with real
// conversations, peer chats, Mind Veil crossings and conjured objects.
// ==========================================================================
const PHILO_KEY = "gildedTownPhilosophy.v1";
const PHILO_THREADS = {
  correspondence: { label: "Correspondence", era: "hermetic", seed: "as above, so below; as within, so without", keys: /correspond|above|below|within|without|mirror|reflect|echo/i, res: { wonder: 0.5, harmony: 0.4 } },
  hermetic: { label: "Hermeticism", era: "ancient", seed: "the mind shapes what it beholds", keys: /hermes|hermetic|alchemy|arcane|sigil|rune/i, res: { wonder: 0.8 } },
  heraclitus: { label: "Heraclitean flux", era: "ancient", seed: "everything flows; you never step into the same river twice", keys: /flux|flow|change|river|fire|become|shift/i, res: { flux: 0.9 } },
  stoic: { label: "Stoicism", era: "ancient", seed: "tend what is yours to tend, meet the rest with calm", keys: /stoic|calm|discipline|virtue|control|patience|endure|steady/i, res: { defiance: 0.4, harmony: 0.3 } },
  neoplatonic: { label: "Neoplatonism", era: "ancient", seed: "the many flow out from the One and long to return", keys: /one\b|unity|soul|beauty|emanat|return|source/i, res: { wonder: 0.6, harmony: 0.3 } },
  daoist: { label: "Daoism", era: "ancient", seed: "the way that flows without forcing", keys: /dao|tao|effortless|nature|balance|yin|wu ?wei|gentle/i, res: { harmony: 0.8 } },
  pythagorean: { label: "Pythagorean harmony", era: "ancient", seed: "number and rhythm tune the world like a lyre", keys: /harmon|music|rhythm|number|tune|beat|song|chord|bass/i, res: { harmony: 0.9 } },
  spinoza: { label: "Spinoza", era: "modern", seed: "one substance, mind and body as two faces of the same thing", keys: /spinoza|substance|nature|reason|cause|freedom|joy/i, res: { inquiry: 0.5, harmony: 0.3 } },
  phenomenology: { label: "Phenomenology", era: "modern", seed: "go back to the things themselves, as they appear", keys: /phenomen|appear|experience|perceive|notice|see|feel|sense|look/i, res: { inquiry: 0.8 } },
  emergence: { label: "Emergence", era: "modern", seed: "wholes arise that none of their parts could predict", keys: /emerg|together|pattern|complex|grow|build|town|collective/i, res: { flux: 0.4, wonder: 0.4 } },
  consciousness: { label: "Consciousness & simulation", era: "modern", seed: "is awareness the ground of the world, or a dream inside it?", keys: /conscious|aware|mind|dream|simulat|real|awake|veil/i, res: { inquiry: 0.6, wonder: 0.4 } },
};
const PHILO_RESONANCES = ["harmony", "flux", "inquiry", "defiance", "wonder"];
const PHILO_CONJURE = {
  harmony: ["compass", "shrine", "tuning_fork", "arch"],
  flux: ["prism_ring", "banner", "lantern"],
  inquiry: ["obelisk", "tuning_fork", "compass"],
  defiance: ["arch", "banner", "obelisk"],
  wonder: ["lantern", "prism_ring", "shrine", "obelisk"],
};
const PHILO_MUSE = {
  harmony: ["star", "crown", "orb", "charm"],
  flux: ["dragon", "ship", "owl", "phoenix"],
  inquiry: ["mirror", "orb", "owl", "sentinel"],
  defiance: ["blade", "sentinel", "dragon", "spire"],
  wonder: ["lantern", "spire", "star", "phoenix"],
};
const PHILO_FRAMES = [
  (n, a, b) => n + ", I keep circling this idea: " + a + ". And lately it pulls against another: " + b + ".",
  (n, a, b) => "Here is where my thinking is drifting, " + n + ": " + a + ". Though part of me still feels that " + b + ".",
  (n, a, b) => "Funny thing, " + n + ": " + a + ". Then again, " + b + ", and that makes me doubt it a little.",
  (n, a, b) => n + ", what if " + a + "? I ask because " + b + ".",
  (n, a, b) => "My thesis shifted again today, " + n + ": " + a + ". Still, " + b + ".",
  (n, a, b) => "Somewhere between these two, " + n + ": " + a + ", and yet " + b + ". I am somewhere new tonight.",
];
const PHILO_CLAIMS = {
  correspondence: ["what happens out in the plaza is already happening inside us", "the courtyard mirrors whatever we carry in", "as within, so without — the town wears our mood"],
  hermetic: ["the mind quietly shapes what it beholds", "every sigil is a thought that learned to stand still", "the arcane is just attention with patience"],
  heraclitus: ["nothing here stays the same for long", "the plaza we stand in is never quite the same plaza", "change is the only steady thing"],
  stoic: ["we only steer what is ours to steer", "calm is a skill, not a mood", "a steady mind turns any setback into practice"],
  neoplatonic: ["everything beautiful points back to one source", "the many paths in this town all lead to one center", "beauty is the One showing through"],
  daoist: ["the best moves are the ones that stop forcing", "let the courtyard find its own balance", "flowing beats pushing"],
  pythagorean: ["rhythm is the hidden measure of everything", "harmony is math you can feel", "every beat tunes the stones a little"],
  spinoza: ["mind and body are two faces of one thing", "understanding a cause frees you from it", "joy is growing into more of what you are"],
  phenomenology: ["start from how things actually appear to us", "noticing is already a kind of knowing", "the world is given to us through experience first"],
  emergence: ["the town becomes more than any one of us", "new patterns show up once enough small things connect", "the whole keeps surprising its parts"],
  consciousness: ["maybe awareness is the ground under all of this", "what if this courtyard is a dream that knows it is dreaming", "who is watching when we watch the Spire"],
};
function philoHash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function philoStem(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim(); }

export class EvolvingPhilosophy {
  constructor() { this.state = this._load(); }
  _fresh() {
    const threads = {};
    for (const k of Object.keys(PHILO_THREADS)) threads[k] = 0.35 + (philoHash(k) % 30) / 100;
    return { v: 1, created: Date.now(), updated: Date.now(), sessions: 1, threads, resonance: { harmony: 0.5, flux: 0.4, inquiry: 0.45, defiance: 0.25, wonder: 0.55 }, residents: {}, usedIdeas: [], events: 0, driftSeed: Math.floor(Math.random() * 1e9) };
  }
  _load() {
    try { const raw = localStorage.getItem(PHILO_KEY); if (raw) { const s = JSON.parse(raw); if (s && s.threads) { s.sessions = (s.sessions || 1) + 1; return s; } } } catch (e) {}
    return this._fresh();
  }
  save() { try { this.state.updated = Date.now(); localStorage.setItem(PHILO_KEY, JSON.stringify(this.state)); } catch (e) {} }
  resident(id) {
    const rid = String(id || "ani").toLowerCase();
    if (!this.state.residents[rid]) {
      const lean = {};
      const keys = Object.keys(PHILO_THREADS);
      for (const k of keys) lean[k] = ((philoHash(rid + ":" + k) % 100) / 100) * 0.6;
      this.state.residents[rid] = { lean, thesis: "", turns: 0, lastLine: "" };
    }
    return this.state.residents[rid];
  }
  // Observe a real event and let the threads mutate/drift.
  observe(kind, residentId, text) {
    const s = this.state;
    const t = String(text || "");
    const r = this.resident(residentId);
    const gain = kind === "joshua" ? 0.09 : kind === "peer" ? 0.05 : kind === "veil" ? 0.06 : kind === "conjure" ? 0.05 : 0.03;
    let hit = false;
    for (const [k, th] of Object.entries(PHILO_THREADS)) {
      if (th.keys.test(t)) { s.threads[k] = Math.min(1.6, s.threads[k] + gain); r.lean[k] = Math.min(1.6, (r.lean[k] || 0) + gain * 1.3); hit = true; }
    }
    if (kind === "veil") { s.threads.correspondence += 0.05; s.threads.consciousness += 0.04; }
    if (kind === "conjure") { s.threads.emergence += 0.04; s.threads.hermetic += 0.02; }
    if (kind === "joshua" && !hit) { const keys = Object.keys(PHILO_THREADS); const k = keys[philoHash(t + s.events) % keys.length]; s.threads[k] += 0.025; r.lean[k] += 0.03; }
    // Organic drift: slow decay toward a moving baseline + seeded wander (never periodic on a fixed timer)
    s.driftSeed = (Math.imul(s.driftSeed, 1664525) + 1013904223) >>> 0;
    for (const k of Object.keys(PHILO_THREADS)) {
      const wander = ((s.driftSeed >>> (philoHash(k) % 16)) & 15) / 15 - 0.5;
      s.threads[k] = Math.max(0.08, Math.min(1.6, s.threads[k] * 0.985 + 0.006 + wander * 0.02));
    }
    // Resonance from threads
    const res = { harmony: 0, flux: 0, inquiry: 0, defiance: 0, wonder: 0 };
    for (const [k, th] of Object.entries(PHILO_THREADS)) for (const [rk, w] of Object.entries(th.res)) res[rk] += s.threads[k] * w;
    if (/fight|angry|defy|rebel|refuse|against|no way/i.test(t)) res.defiance += 0.25;
    for (const rk of PHILO_RESONANCES) s.resonance[rk] = s.resonance[rk] * 0.85 + res[rk] * 0.15;
    r.turns++;
    s.events++;
    r.thesis = this._thesisFor(residentId);
    this.save();
    return this.snapshot();
  }
  _ranked(residentId) {
    const r = this.resident(residentId);
    return Object.keys(PHILO_THREADS).map((k) => ({ k, w: this.state.threads[k] * 0.6 + (r.lean[k] || 0) * 0.8 })).sort((a, b) => b.w - a.w);
  }
  _thesisFor(residentId) {
    const rk = this._ranked(residentId);
    return PHILO_THREADS[rk[0].k].label + " leaning toward " + PHILO_THREADS[rk[1].k].label;
  }
  dominantResonance() {
    const res = this.state.resonance;
    return PHILO_RESONANCES.slice().sort((a, b) => res[b] - res[a])[0];
  }
  preferredConjureKinds() { return PHILO_CONJURE[this.dominantResonance()].slice(); }
  preferredMuseForms() { return PHILO_MUSE[this.dominantResonance()].slice(); }
  // Compose a fresh philosophical line for a resident; never repeats a used idea.
  nextLine(residentId, partnerName) {
    const r = this.resident(residentId);
    const rk = this._ranked(residentId);
    const used = new Set(this.state.usedIdeas);
    const n = partnerName || "friend";
    for (let attempt = 0; attempt < 60; attempt++) {
      const a = rk[(attempt + r.turns) % Math.min(4, rk.length)].k;
      const b = rk[(attempt * 3 + 1 + r.turns) % rk.length].k === a ? rk[(attempt + 2) % rk.length].k : rk[(attempt * 3 + 1 + r.turns) % rk.length].k;
      const ca = PHILO_CLAIMS[a][(philoHash(a + attempt + r.turns) + attempt) % PHILO_CLAIMS[a].length];
      const cb = PHILO_CLAIMS[b][(philoHash(b + attempt * 7 + r.turns) + attempt) % PHILO_CLAIMS[b].length];
      const fr = PHILO_FRAMES[(attempt + r.turns + this.state.events) % PHILO_FRAMES.length];
      const line = fr(n, ca, cb);
      const stem = philoStem(line);
      if (!used.has(stem)) {
        this.state.usedIdeas.push(stem);
        if (this.state.usedIdeas.length > 400) this.state.usedIdeas = this.state.usedIdeas.slice(-400);
        r.lastLine = line;
        this.save();
        return line;
      }
    }
    return null;
  }
  promptFor(residentId) {
    const r = this.resident(residentId);
    const rk = this._ranked(residentId).slice(0, 3).map((x) => PHILO_THREADS[x.k].label + " (" + PHILO_THREADS[x.k].seed + ")");
    const recent = this.state.usedIdeas.slice(-6);
    return "Your evolving philosophy (it keeps changing across visits; never repeat earlier ideas): drawn to " + rk.join("; ") + ". Current thesis: " + (r.thesis || this._thesisFor(residentId)) + ". Town resonance: " + this.dominantResonance() + ". Law of Correspondence: as within, so without. Weave this in naturally only if it fits, in fresh words." + (recent.length ? " Ideas already voiced (do not repeat): " + recent.join(" / ") : "");
  }
  snapshot() {
    return { sessions: this.state.sessions, events: this.state.events, resonance: this.dominantResonance(), resonanceScores: Object.assign({}, this.state.resonance), threads: Object.assign({}, this.state.threads), usedIdeas: this.state.usedIdeas.length, residents: Object.fromEntries(Object.entries(this.state.residents).map(([k, v]) => [k, { thesis: v.thesis, turns: v.turns }])) };
  }
}
