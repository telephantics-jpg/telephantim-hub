// Voice-command parser + status execution engine for Tele's town.
// Pure ES module, no build step. Recognises natural spoken commands ("sit", "come here ani",
// "over here", "everyone gather here", "give cup to vessa", "talk to lilly"...), resolves who is
// being addressed (one resident by name, everyone, or the active/nearest resident), and writes a
// concrete, inspectable activeStatus onto each addressed resident so Unreal can animate it at once.
// Cadu and Nir are Sprites (never pets) and answer to the same commands.
import { scrubSpeech } from "./native-ai-brain.js";

export const RESIDENT_STATUSES = [
  "idle", "sitting", "standing", "sleeping", "relaxing", "coming_to_player", "following", "staying",
  "walking_to_target", "going_home", "gathering", "stepping_back", "looking_at_player",
  "chatting_with_peer", "laughing", "waving", "cheering", "complimenting", "introducing", "quiet",
  "dancing", "playing_music", "singing", "watching_tv", "eating", "cooking", "drinking", "reading",
  "holding_object", "fetching_object", "handing_over", "throwing_object", "building", "reporting_status",
];

export const VOICE_COMMAND_CATALOG = [
  // ---- meta first so "stop talking" is not swallowed by "stop" ----
  { id: "stop_talking", category: "social", status: "quiet", pose: "stand", animationHint: "listen_quiet",
    patterns: [/\b(stop|quit) (talking|chatting|speaking)\b/, /\b(be quiet|hush|shush|quiet please|silence please|pipe down)\b/],
    examples: ["stop talking", "be quiet", "hush"] },
  { id: "cancel_action", category: "meta", status: "idle", pose: "stand", animationHint: "idle_relaxed",
    patterns: [/\b(never ?mind|at ease|cancel( that)?|forget it|as you were|stop what you'?re doing|stop|carry on)\b/],
    examples: ["stop", "never mind", "at ease", "cancel that"] },
  { id: "check_status", category: "meta", status: "reporting_status", pose: "stand", animationHint: "talk_report",
    patterns: [/\b(how are you|how'?s it going|how do you feel|what are you doing|whatcha doing|what'?s up|status report|check in|report in|are you okay|you good)\b/],
    examples: ["how are you", "what are you doing", "status report"] },

  // ---- town / building ----
  { id: "help_build", category: "town", status: "building", pose: "build", animationHint: "build_hammer",
    patterns: [/\b(help (me )?build|let'?s build|build (something|a|the|with me)|start building|grab (a|your) hammer|help with the (house|build|blueprint))\b/],
    examples: ["help me build", "let's build", "grab a hammer"] },

  // ---- social / funny ----
  { id: "talk_to_peer", category: "social", status: "chatting_with_peer", pose: "stand", animationHint: "talk_peer",
    patterns: [/\b(talk|chat|speak|converse|catch up|hang out|visit) (to|with)\b/, /\bgo (talk|chat) (to|with)\b/, /\bmake friends with\b/, /\bsay (hi|hello) to\b/],
    examples: ["talk to lilly", "chat with vessa", "go talk to cadu", "say hi to nir"] },
  { id: "tell_joke", category: "social", status: "laughing", pose: "stand", animationHint: "tell_joke_laugh",
    patterns: [/\b(tell|say|crack|share) (me |us )?(a |another |your best )?(joke|funny|pun)\b/, /\bsay something funny\b/, /\bmake (me|us) laugh\b/, /\bbe funny\b/, /\bjoke\b/],
    examples: ["tell a joke", "say something funny", "make me laugh"] },
  { id: "wave", category: "social", status: "waving", pose: "stand", animationHint: "wave_hello",
    patterns: [/\b(wave|say (hi|hello|hey)|greet)\b/, /^(hi|hello|hey)( there)?$/],
    examples: ["wave", "say hi", "hello"] },
  { id: "cheer", category: "social", status: "cheering", pose: "stand", animationHint: "cheer_highfive",
    patterns: [/\b(cheer|celebrate|high[- ]?five|hooray|woohoo|give me five|fist bump)\b/],
    examples: ["cheer", "high five", "celebrate"] },
  { id: "compliment", category: "social", status: "complimenting", pose: "stand", animationHint: "talk_warm",
    patterns: [/\b(compliment|say something nice|give (me |her |them )?a compliment|flatter)\b/],
    examples: ["compliment me", "say something nice"] },
  { id: "introduce", category: "social", status: "introducing", pose: "stand", animationHint: "talk_introduce",
    patterns: [/\b(introduce yourself|who are you|what'?s your name|tell me about yourself|introductions)\b/],
    examples: ["introduce yourself", "what's your name"] },

  // ---- activities ----
  { id: "dance", category: "activity", status: "dancing", pose: "dance", animationHint: "dance_groove",
    patterns: [/\b(dance|boogie|groove|bust a move|show me your moves|spin around)\b/],
    examples: ["dance", "let's dance", "show me your moves"] },
  { id: "play_music", category: "activity", status: "playing_music", pose: "play", animationHint: "play_instrument",
    patterns: [/\b(play|strum|jam)( me| us)?( a| some| the)? (song|music|guitar|piano|lyre|tune|drums|violin)\b/, /\b(play (the )?(guitar|piano|lyre)|jam( with me)?|make some music|play something)\b/],
    examples: ["play music", "play the guitar", "jam with me"] },
  { id: "sing", category: "activity", status: "singing", pose: "stand", animationHint: "sing",
    patterns: [/\b(sing|karaoke|hum)( me| us)?( a| some| the)?( song| tune| something)?\b/],
    examples: ["sing", "sing a song", "karaoke"] },
  { id: "tv_control", category: "activity", status: "watching_tv", pose: "stand", animationHint: "tv_remote",
    patterns: [/\b(turn|switch) (the |my )?(tv|television|screen) (on|off)\b/, /\b(turn|switch) (on|off) (the |my )?(tv|television|screen)\b/, /\b(tv|television) (on|off)\b/, /\b(next|skip|change) (the )?(song|track|channel)\b/, /\bput (my |the |a )?song on( the tv)?\b/, /\bchange the song\b/],
    examples: ["turn the tv on", "turn off the tv", "next song", "put my song on the tv"] },
  { id: "watch_tv", category: "activity", status: "watching_tv", pose: "sit", animationHint: "sit_watch_tv",
    patterns: [/\bwatch (some |the )?(tv|television|a movie|the screen|a show)\b/, /\blet'?s watch\b/, /\bmovie night\b/],
    examples: ["watch tv", "let's watch a movie", "movie night"] },
  { id: "eat_cook", category: "activity", status: "eating", pose: "sit", animationHint: "eat_snack",
    patterns: [/\b(eat|snack|have a snack|grab a bite|lunch|dinner|breakfast)\b/, /\b(cook|bake|make (some )?(food|dinner|lunch|tea|coffee)|brew)\b/, /\b(drink|have a drink|sip|tea time)\b/],
    examples: ["eat", "grab a snack", "cook dinner", "have a drink"] },
  { id: "read_study", category: "activity", status: "reading", pose: "sit", animationHint: "read_book",
    patterns: [/\b(read|study|grab a book|look at a book)\b/],
    examples: ["read a book", "study", "read"] },

  // ---- physics / objects ----
  { id: "give_to", category: "object", status: "handing_over", pose: "stand", animationHint: "hand_over",
    patterns: [/\b(give|hand|pass|bring|take) (.+?) to\b/],
    examples: ["give cup to vessa", "hand the guitar to ani", "bring the book to lilly"] },
  { id: "bring_me", category: "object", status: "fetching_object", pose: "stand", animationHint: "carry_to_player",
    patterns: [/\b(bring|fetch|get) (me|us)\b/, /\bbring (.+?) (here|over)\b/, /\bfetch\b/],
    examples: ["bring me the cup", "fetch the guitar", "bring the book here"] },
  { id: "pick_up", category: "object", status: "holding_object", pose: "stand", animationHint: "pick_up",
    patterns: [/\b(pick (it |that |this )?up|pick up|grab|take|lift|hold) (the |that |this |a |an )?\w+/, /\bpick (it|that|this) up\b/],
    examples: ["pick up the cup", "grab that book", "pick it up"] },
  { id: "drop_item", category: "object", status: "standing", pose: "stand", animationHint: "drop_item",
    patterns: [/\b(drop|put (it |that )?down|set (it |that )?down|let go)\b/],
    examples: ["drop it", "put it down", "set it down"] },
  { id: "throw_item", category: "object", status: "throwing_object", pose: "stand", animationHint: "throw_gentle",
    patterns: [/\b(throw|toss|lob)\b/],
    examples: ["throw the ball", "toss it to me"] },

  // ---- movement / positioning ----
  { id: "gather_everyone", category: "movement", status: "gathering", pose: "stand", animationHint: "walk_gather", groupDefault: true,
    patterns: [/\b(gather|assemble|huddle|meet me|circle up|group up|come together|everybody here|roll call)\b/],
    examples: ["everyone gather here", "gather around", "assemble", "circle up"] },
  { id: "follow_me", category: "movement", status: "following", pose: "stand", animationHint: "walk_follow",
    patterns: [/\b(follow me|follow|come with me|come along|walk with me|let'?s go|tag along)\b/],
    examples: ["follow me", "come with me", "let's go"] },
  { id: "go_home", category: "movement", status: "going_home", pose: "stand", animationHint: "walk_home",
    patterns: [/\b(go|walk|run) (back )?home\b/, /\bgo to your (house|home|place|room)\b/, /\bgo back to your (house|home)\b/],
    examples: ["go home", "go to your house"] },
  { id: "go_to_place", category: "movement", status: "walking_to_target", pose: "stand", animationHint: "walk_to",
    patterns: [/\b(go|walk|move|run|meet me) (over |back )?(to|into|in|toward|towards) (the |your |my )?(kitchen|plaza|courtyard|bedroom|couch|sofa|tv|table|garden|hearth|fireplace|bar|lounge|dance floor|music room|stage|library|cafe|shop|park|pool|grove|workshop|gym)\b/,
      /\b(sit|wait|meet me) (on|at|by|in) (the |your |my )?(couch|sofa|table|kitchen|plaza|courtyard|garden|hearth|bar|tv|bedroom)\b/],
    examples: ["go to the kitchen", "meet me at the plaza", "go to the garden", "sit on the couch"] },
  { id: "step_back", category: "movement", status: "stepping_back", pose: "stand", animationHint: "step_back",
    patterns: [/\b(step back|back up|move back|give me (some )?(space|room)|scoot back)\b/],
    examples: ["step back", "back up", "give me some space"] },
  { id: "look_at_me", category: "movement", status: "looking_at_player", pose: "stand", animationHint: "look_at_player",
    patterns: [/\b(look at me|look here|eyes on me|face me|turn to me|look this way)\b/],
    examples: ["look at me", "face me", "eyes on me"] },
  { id: "stay", category: "movement", status: "staying", pose: "stand", animationHint: "idle_stand",
    patterns: [/\b(stay|wait here|stay here|stay there|don'?t move|hold (your|that) position|wait there|stay put)\b/],
    examples: ["stay", "wait here", "don't move"] },
  { id: "come_here", category: "movement", status: "coming_to_player", pose: "stand", animationHint: "walk_to_player",
    patterns: [/\b(come here|come over here|over here|come to me|come|get over here|come closer|right here|this way)\b/],
    examples: ["come here", "come here ani", "over here", "come to me"] },

  // ---- posture / rest ----
  { id: "wake_up", category: "posture", status: "standing", pose: "stand", animationHint: "wake_stretch",
    patterns: [/\b(wake up|get up|rise and shine|good morning|up and at)\b/],
    examples: ["wake up", "rise and shine", "get up"] },
  { id: "sleep", category: "posture", status: "sleeping", pose: "lie", animationHint: "lie_sleep",
    patterns: [/\b(sleep|go to bed|take a nap|nap|lie down|lay down|go to sleep|bedtime)\b/],
    examples: ["go to sleep", "take a nap", "lie down"] },
  { id: "relax", category: "posture", status: "relaxing", pose: "sit", animationHint: "lounge_relax",
    patterns: [/\b(relax|chill|meditate|lounge|unwind|take it easy|kick back)\b/],
    examples: ["relax", "chill", "meditate", "lounge"] },
  { id: "sit", category: "posture", status: "sitting", pose: "sit", animationHint: "sit_down",
    patterns: [/\b(sit|sit down|have a seat|take a seat)\b/],
    examples: ["sit", "sit down", "vessa sit down", "have a seat"] },
  { id: "stand", category: "posture", status: "standing", pose: "stand", animationHint: "stand_up",
    patterns: [/\b(stand|stand up|on your feet|up you get)\b/],
    examples: ["stand up", "stand", "on your feet"] },
];

const GROUP_RE = /\b(everyone|everybody|every one|all of you|you all|y'?all|ladies|girls|crew|both of you|sprites)\b/;
const SPRITES_ONLY_RE = /\bsprites\b/;

const PLACE_WORDS = ["kitchen", "plaza", "courtyard", "bedroom", "couch", "sofa", "tv", "table", "garden", "hearth", "fireplace", "bar", "lounge", "dance floor", "music room", "stage", "library", "cafe", "shop", "park", "pool", "grove", "workshop", "gym"];
const PLACE_ALIASES = { sofa: "couch", fireplace: "hearth" };
const ITEM_WORDS = ["cup", "mug", "glass", "guitar", "book", "ball", "apple", "fruit", "flower", "pillow", "cushion", "plate", "bowl", "tea", "coffee", "lyre", "hammer", "lantern", "vase", "remote", "snack", "cookie", "bread", "cards", "quilt"];

function normalize(text) {
  return String(text || "").toLowerCase().replace(/[\u2019\u0060]/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
}
function escapeRe(s) { return String(s).replace(/[.*+?^$()|[\]\\{}]/g, "\\$&"); }
function dist(a, b) { return Math.hypot((a?.x ?? 0) - (b?.x ?? 0), (a?.z ?? 0) - (b?.z ?? 0)); }

function rosterFrom(options) {
  const list = [];
  const src = options.residents || options.beings || null;
  if (src) {
    const arr = src instanceof Map ? [...src.values()] : Array.isArray(src) ? src : Object.values(src);
    for (const r of arr) if (r && r.id) list.push({ id: String(r.id).toLowerCase(), name: r.name || r.id, kind: r.kind || "woman", position: r.position || null });
  }
  if (!list.length) {
    for (const [id, name] of [["vessa", "Vessa"], ["tamsin", "Tamsin"], ["ilith", "Ilith"], ["sorrel", "Sorrel"], ["nyxra", "Nyxra"], ["lilly", "Lilly"], ["nova", "Nova"], ["mara", "Mara"], ["mirror", "Mirror"], ["ani", "Ani"], ["cadu", "Cadu"], ["nir", "Nir"]]) {
      list.push({ id, name, kind: id === "cadu" || id === "nir" ? "Sprite" : "woman", position: null });
    }
  }
  return list;
}

function findMentioned(norm, roster) {
  const hits = [];
  for (const r of roster) {
    const names = new Set([r.id, String(r.name || "").toLowerCase()]);
    if (r.id === "nyxra") { names.add("nyx ra"); }
    const re = new RegExp("\\b(" + [...names].filter(Boolean).map(escapeRe).join("|") + ")\\b", "g");
    let m;
    while ((m = re.exec(norm))) hits.push({ id: r.id, index: m.index });
  }
  hits.sort((a, b) => a.index - b.index);
  return hits;
}

function findPlace(norm) {
  for (const p of PLACE_WORDS) if (new RegExp("\\b" + escapeRe(p) + "\\b").test(norm)) return PLACE_ALIASES[p] || p;
  return null;
}

function findItem(norm, objects) {
  if (objects) {
    const arr = objects instanceof Map ? [...objects.values()] : Array.isArray(objects) ? objects : Object.values(objects);
    for (const o of arr) {
      const n = String(o?.name || "").toLowerCase();
      if (n && n.length > 2 && norm.includes(n)) return { itemName: o.name, objectId: o.id };
    }
  }
  for (const it of ITEM_WORDS) if (new RegExp("\\b" + it + "s?\\b").test(norm)) return { itemName: it, objectId: null };
  const m = norm.match(/\b(?:pick up|grab|take|hold|lift|bring me|fetch|give|hand|pass|throw|toss) (?:me )?(?:the |that |this |a |an )?([a-z]+)\b/);
  if (m && !["it", "that", "this", "up", "here", "me", "to", "a"].includes(m[1])) return { itemName: m[1], objectId: null };
  return { itemName: null, objectId: null };
}

/**
 * Parse a spoken utterance into a structured command.
 * options: { residents|beings: Map|Array of {id,name,kind,position}, activeId, nearestId, playerPosition, objects, explicitTargetId }
 * Returns { matched, commandId, ... }; matched:false when the utterance is free conversation.
 */
export function parseVoiceCommand(text, options = {}) {
  const raw = String(text || "").trim();
  const norm = normalize(raw);
  const base = { matched: false, raw, normalized: norm, commandId: null };
  if (!norm) return base;
  const roster = rosterFrom(options);
  const byId = new Map(roster.map((r) => [r.id, r]));

  let entry = null;
  for (const c of VOICE_COMMAND_CATALOG) {
    if (c.patterns.some((p) => p.test(norm))) { entry = c; break; }
  }
  if (!entry) return base;

  const mentions = findMentioned(norm, roster);
  const group = GROUP_RE.test(norm) || Boolean(entry.groupDefault);
  const spritesOnly = SPRITES_ONLY_RE.test(norm) && !mentions.length;

  let scope = "default";
  let targetIds = [];
  let peerId = null;
  let recipientId = null;
  let addressing = "default";

  if (entry.id === "talk_to_peer") {
    const toIdx = norm.search(/\b(to|with)\b/);
    const before = mentions.filter((h) => toIdx < 0 || h.index < toIdx);
    const after = mentions.filter((h) => toIdx >= 0 && h.index > toIdx);
    peerId = after.length ? after[0].id : mentions.length ? mentions[mentions.length - 1].id : null;
    const speaker = before.find((h) => h.id !== peerId);
    if (speaker) { scope = "single"; targetIds = [speaker.id]; addressing = "name"; }
  } else if (entry.id === "give_to") {
    const toIdx = norm.search(/\bto\b/);
    const after = mentions.filter((h) => toIdx >= 0 && h.index > toIdx);
    const before = mentions.filter((h) => toIdx < 0 || h.index < toIdx);
    recipientId = after.length ? after[0].id : mentions.length ? mentions[mentions.length - 1].id : null;
    if (before.length) { scope = "single"; targetIds = [before[0].id]; addressing = "name"; }
  } else if (mentions.length) {
    scope = "single"; targetIds = [mentions[0].id]; addressing = "name";
  }

  if (scope === "default" && options.explicitTargetId && byId.has(String(options.explicitTargetId).toLowerCase()) && entry.id !== "gather_everyone") {
    scope = "single"; targetIds = [String(options.explicitTargetId).toLowerCase()]; addressing = "explicit";
  }

  if (scope === "default" && (group || spritesOnly)) {
    scope = "everyone"; addressing = spritesOnly ? "sprites" : "group";
    targetIds = roster.filter((r) => (spritesOnly ? r.kind === "Sprite" : true)).map((r) => r.id);
    if (entry.id === "gather_everyone" && !group) addressing = "group_implied";
  }

  if (scope === "default") {
    let pick = null;
    if (options.preferNearest && options.playerPosition) {
      let best = Infinity;
      for (const r of roster) { if (!r.position) continue; const d = dist(r.position, options.playerPosition); if (d < best) { best = d; pick = r.id; } }
      if (pick) addressing = "nearest";
    }
    if (!pick && options.activeId && byId.has(String(options.activeId).toLowerCase())) { pick = String(options.activeId).toLowerCase(); addressing = "active"; }
    if (!pick && options.nearestId && byId.has(String(options.nearestId).toLowerCase())) { pick = String(options.nearestId).toLowerCase(); addressing = "nearest"; }
    if (!pick && options.playerPosition) {
      let best = Infinity;
      for (const r of roster) { if (!r.position) continue; const d = dist(r.position, options.playerPosition); if (d < best) { best = d; pick = r.id; } }
    }
    if (!pick) pick = roster[0]?.id || null;
    targetIds = pick ? [pick] : [];
    if (peerId && targetIds.includes(peerId)) {
      // default speaker would be the peer herself: pick the nearest other resident instead
      const ref = options.playerPosition || byId.get(peerId)?.position || { x: 0, z: 0 };
      const alt = roster.filter((r) => r.id !== peerId).sort((a, b) => dist(a.position, ref) - dist(b.position, ref))[0];
      if (alt) targetIds = [alt.id];
    }
  }

  const place = entry.id === "go_to_place" ? findPlace(norm) : null;
  const item = ["pick_up", "drop_item", "bring_me", "give_to", "throw_item"].includes(entry.id) ? findItem(norm, options.objects) : { itemName: null, objectId: null };
  let tvAction = null;
  if (entry.id === "tv_control") {
    if (/\boff\b/.test(norm)) tvAction = "off";
    else if (/\b(next|skip|change)\b/.test(norm)) tvAction = "next_song";
    else tvAction = "on";
  }
  let eatMode = null;
  if (entry.id === "eat_cook") eatMode = /\b(cook|bake|make|brew)\b/.test(norm) ? "cook" : /\b(drink|sip|tea time)\b/.test(norm) ? "drink" : "eat";

  return {
    matched: true, raw, normalized: norm,
    commandId: entry.id, category: entry.category, status: entry.status, pose: entry.pose, animationHint: entry.animationHint,
    scope, addressing, targetIds, targetWomanId: targetIds[0] || null,
    peerId, recipientId, place, itemName: item.itemName, objectId: item.objectId, tvAction, eatMode,
  };
}

export function listVoiceCommands() {
  return VOICE_COMMAND_CATALOG.map((c) => ({ id: c.id, category: c.category, status: c.status, pose: c.pose, animationHint: c.animationHint, examples: [...c.examples] }));
}

// ---------------------------------------------------------------------------------------------
// Status execution
// ---------------------------------------------------------------------------------------------

function residentsOf(engine) {
  if (typeof engine.getResidents === "function") return engine.getResidents();
  return [...engine.women.values()];
}
function residentById(engine, id) {
  if (!id) return null;
  const k = String(id).toLowerCase();
  if (typeof engine.getResident === "function") return engine.getResident(k);
  return engine.women.get(k) || engine.sprites?.get(k) || null;
}

function findObjectFor(engine, parsed, resident) {
  if (parsed.objectId && engine.objects.has(parsed.objectId)) return engine.objects.get(parsed.objectId);
  const objs = [...engine.objects.values()];
  if (parsed.itemName) {
    const key = String(parsed.itemName).toLowerCase();
    const hits = objs.filter((o) => String(o.name).toLowerCase().includes(key) || String(o.id).toLowerCase().includes(key) || String(o.category).toLowerCase().includes(key));
    if (hits.length) return hits.sort((a, b) => dist(a.position, resident.position) - dist(b.position, resident.position))[0];
  }
  if (resident.heldObjectId && engine.objects.has(resident.heldObjectId)) return engine.objects.get(resident.heldObjectId);
  return null;
}

const PLACE_MATCHERS = {
  kitchen: (o) => /kitchen/i.test(o.room || "") || /stove|fridge|sink|kettle|counter/.test(o.category + o.id),
  plaza: () => false, courtyard: () => false,
  bedroom: (o) => /bed/i.test(o.category + o.id),
  couch: (o) => /sofa|couch/i.test(o.category + o.id),
  tv: (o) => /tv|screen/i.test(o.category + o.id),
  table: (o) => /table/i.test(o.category + o.id),
  garden: (o) => /garden|planter/i.test(o.category + o.id + (o.room || "")),
  hearth: (o) => /hearth|fireplace/i.test(o.category + o.id + (o.room || "")),
  bar: (o) => /\bbar\b/i.test(o.room || "") || /bar_/i.test(o.id),
};

function findPlaceTarget(engine, place, resident) {
  if (!place) return { position: null, objectId: null };
  if (typeof engine.getPlacePosition === "function") {
    const p = engine.getPlacePosition(place, resident);
    if (p) return p;
  }
  const match = PLACE_MATCHERS[place];
  if (match) {
    const hits = [...engine.objects.values()].filter((o) => match(o));
    if (hits.length) {
      const best = hits.sort((a, b) => dist(a.position, resident.position) - dist(b.position, resident.position))[0];
      return { position: { ...best.position }, objectId: best.id };
    }
  }
  return { position: null, objectId: null };
}

function homePosition(engine, resident) {
  if (typeof engine.getHomePosition === "function") {
    const p = engine.getHomePosition(resident.id);
    if (p) return p;
  }
  return resident.spawn ? { ...resident.spawn } : { ...resident.position };
}

function ack(parsed, r, extra = {}) {
  const n = r.name;
  const peer = extra.peerName || "her friend";
  const item = parsed.itemName || "it";
  const lines = {
    come_here: ["On my way, Tele!", "Coming! Save me a spot."],
    follow_me: ["Right behind you, lead the way!", "Following! Try to keep up."],
    stay: ["Staying right here. Like a very polite statue.", "I'll wait right here."],
    go_home: ["Off home, see you soon!", "Off I go, home sweet home."],
    go_to_place: ["Off to the " + (parsed.place || "spot") + "!", "On my way to the " + (parsed.place || "spot") + "."],
    gather_everyone: ["Coming to the huddle!", "Group hug formation, here I come!"],
    step_back: ["Giving you some room, ta-da!", "One step back, all the space you need."],
    look_at_me: ["Looking right at you!", "Eyes on you, Tele."],
    sit: ["Sitting down, comfy already.", "Taking a seat!"],
    stand: ["Up I go!", "Standing tall!"],
    sleep: ["Time for a cozy nap.", "Off to dreamland, wake me for snacks."],
    wake_up: ["I'm up, I'm up! Good morning!", "Awake and ready!"],
    relax: ["Relaxing mode: on.", "Ahh, lounging like a champion."],
    talk_to_peer: ["Going to chat with " + peer + "!", "Ooh, I'll go say hi to " + peer + "."],
    tell_joke: ["Here's one for you!", "Okay, joke incoming!"],
    wave: ["Hi Tele!", "Hello there! *waves*"],
    cheer: ["Woohoo! High five!", "Yay! Celebration time!"],
    compliment: ["You make this town shine, Tele.", "You're doing amazing, and your ideas are brilliant."],
    introduce: ["I'm " + n + ", lovely to see you!", "Hi, I'm " + n + "!"],
    stop_talking: ["Okay, quiet as a whisper.", "Shh, listening now."],
    dance: ["Dance party!", "Watch my best moves!"],
    play_music: ["Let me play you something!", "Music time!"],
    sing: ["La la la, here goes!", "A song, just for you!"],
    watch_tv: ["Movie time, scoot over!", "Let's watch together!"],
    tv_control: [parsed.tvAction === "off" ? "Turning the TV off." : parsed.tvAction === "next_song" ? "Next song coming up!" : "Turning the TV on!"],
    eat_cook: [parsed.eatMode === "cook" ? "Cooking something tasty!" : parsed.eatMode === "drink" ? "A nice warm drink, yum." : "Snack time!"],
    read_study: ["Curling up with a good book.", "Study time!"],
    pick_up: ["Got the " + item + "!", "Picking up the " + item + "."],
    drop_item: ["Setting it down gently.", "There, placed it down."],
    bring_me: ["Bringing the " + item + " right to you!", "On my way with the " + item + "!"],
    give_to: ["Here you go, " + (extra.recipientName || "friend") + ", the " + item + "!", "Delivering the " + item + " to " + (extra.recipientName || "friend") + "!"],
    throw_item: ["Toss! Catch it if you can!", "Gentle toss!"],
    help_build: ["Let's build something great!", "Grabbing my tools, ready to build!"],
    check_status: ["I'm feeling " + (r.mood || "good") + " and " + (r.doing || "enjoying the town") + ".", "Doing great! Currently " + (r.doing || "enjoying the town") + "."],
    cancel_action: ["Okay, all done with that.", "Sure thing, at ease!"],
  };
  const opts = lines[parsed.commandId] || ["Okay!"];
  const idx = Math.abs(Math.round((r.position?.x ?? 0) + (r.position?.z ?? 0))) % opts.length;
  return scrubSpeech(opts[idx]);
}

/**
 * Apply a parsed voice command to the engine. Writes woman.activeStatus / woman.statusHistory
 * (Sprites included), updates held objects, and returns { applied, results:[...] }.
 * playerState: { x, z } or { position:{x,z} }.
 */
export function applyVoiceCommand(engine, parsed, playerState = null) {
  if (!engine || !parsed || !parsed.matched) return { applied: false, results: [], reason: "no_command" };
  const player = playerState?.position ? { x: playerState.position.x ?? 0, z: playerState.position.z ?? 0 }
    : playerState && typeof playerState.x === "number" ? { x: playerState.x, z: playerState.z ?? 0 }
    : engine.playerPosition ? { ...engine.playerPosition } : null;
  const now = engine.simTime ?? 0;
  const results = [];
  const ids = parsed.targetIds && parsed.targetIds.length ? parsed.targetIds : [];
  let gatherIndex = 0;

  for (const id of ids) {
    const r = residentById(engine, id);
    if (!r) continue;
    if (!r.position) r.position = { ...(r.spawn || { x: 0, z: 0 }) };
    if (!Array.isArray(r.statusHistory)) r.statusHistory = [];

    let status = parsed.status;
    let pose = parsed.pose;
    let animationHint = parsed.animationHint;
    let targetPosition = null;
    let targetObjectId = null;
    let targetWomanId = null;
    let achieved = false;
    const extra = {};

    switch (parsed.commandId) {
      case "come_here":
        targetPosition = player ? { ...player } : { ...r.position };
        achieved = player ? dist(r.position, player) <= 1.8 : false;
        break;
      case "follow_me":
        targetPosition = player ? { ...player } : null;
        r.followPlayer = true;
        break;
      case "stay":
        targetPosition = { ...r.position }; achieved = true; r.followPlayer = false;
        break;
      case "go_home":
        targetPosition = homePosition(engine, r); targetWomanId = null;
        achieved = dist(r.position, targetPosition) <= 2.0;
        break;
      case "go_to_place": {
        const p = findPlaceTarget(engine, parsed.place, r);
        targetPosition = p.position; targetObjectId = p.objectId;
        if (parsed.place === "couch") { pose = "sit"; }
        achieved = targetPosition ? dist(r.position, targetPosition) <= 1.8 : false;
        break;
      }
      case "gather_everyone": {
        const c = player || { x: 0, z: 0 };
        const n = Math.max(1, ids.length);
        const ang = (2 * Math.PI * gatherIndex) / n;
        targetPosition = n === 1 ? { ...c } : { x: +(c.x + 2.2 * Math.cos(ang)).toFixed(2), z: +(c.z + 2.2 * Math.sin(ang)).toFixed(2) };
        gatherIndex++;
        achieved = dist(r.position, targetPosition) <= 1.2;
        break;
      }
      case "step_back": {
        if (player) {
          const dx = r.position.x - player.x, dz = r.position.z - player.z; const len = Math.hypot(dx, dz) || 1;
          targetPosition = { x: +(r.position.x + (dx / len) * 2).toFixed(2), z: +(r.position.z + (dz / len) * 2).toFixed(2) };
        } else targetPosition = { x: r.position.x, z: r.position.z - 2 };
        break;
      }
      case "look_at_me":
        targetPosition = player ? { ...player } : null; achieved = true;
        break;
      case "sit": case "stand": case "relax": case "wake_up":
        achieved = true; r.followPlayer = false;
        if (parsed.commandId === "sit") {
          const seat = [...engine.objects.values()].filter((o) => o.pose === "sit" && (!o.occupiedBy || o.occupiedBy === r.id)).sort((a, b) => dist(a.position, r.position) - dist(b.position, r.position))[0];
          if (seat && dist(seat.position, r.position) <= 6) { targetObjectId = seat.id; targetPosition = { ...seat.position }; }
        }
        if (parsed.commandId === "wake_up" && r.currentAction && typeof engine._endAction === "function" && engine.women.has(r.id)) engine._endAction(r, "woke_by_command");
        break;
      case "sleep": {
        const bed = [...engine.objects.values()].filter((o) => (o.pose === "lie" || o.actionType === "sleep") && (!o.ownerId || o.ownerId === r.id)).sort((a, b) => dist(a.position, r.position) - dist(b.position, r.position))[0];
        if (bed) { targetObjectId = bed.id; targetPosition = { ...bed.position }; }
        achieved = !bed || dist(bed.position, r.position) <= 1.8;
        break;
      }
      case "talk_to_peer": {
        const peer = residentById(engine, parsed.peerId);
        if (peer) { targetWomanId = peer.id; targetPosition = peer.position ? { ...peer.position } : null; extra.peerName = peer.name; achieved = peer.position ? dist(r.position, peer.position) <= 3 : false; }
        break;
      }
      case "tell_joke": case "wave": case "cheer": case "compliment": case "introduce": case "check_status":
        achieved = true; targetPosition = player ? { ...player } : null;
        break;
      case "stop_talking":
        achieved = true;
        break;
      case "dance": case "sing":
        achieved = true;
        break;
      case "play_music": {
        const inst = [...engine.objects.values()].filter((o) => o.category === "instrument" || /guitar|piano|lyre|drum|violin|turntable|record_player|speaker/.test(o.id)).sort((a, b) => dist(a.position, r.position) - dist(b.position, r.position))[0];
        if (inst) { targetObjectId = inst.id; targetPosition = { ...inst.position }; }
        achieved = !inst || dist(inst.position, r.position) <= 2;
        break;
      }
      case "watch_tv": case "tv_control": {
        const tv = [...engine.objects.values()].filter((o) => o.category === "tv" || /(^|_)tv(_|$)/.test(o.id)).sort((a, b) => dist(a.position, r.position) - dist(b.position, r.position))[0];
        if (tv) {
          targetObjectId = tv.id; targetPosition = { ...tv.position };
          if (parsed.commandId === "tv_control") { tv.powered = parsed.tvAction !== "off"; if (parsed.tvAction === "off") { status = "standing"; pose = "stand"; } }
        }
        engine.tvPowered = parsed.commandId === "tv_control" ? parsed.tvAction !== "off" : true;
        achieved = parsed.commandId === "tv_control" || !tv || dist(tv.position, r.position) <= 4;
        break;
      }
      case "eat_cook": {
        status = parsed.eatMode === "cook" ? "cooking" : parsed.eatMode === "drink" ? "drinking" : "eating";
        animationHint = parsed.eatMode === "cook" ? "cook_stove" : parsed.eatMode === "drink" ? "drink_sip" : "eat_snack";
        pose = parsed.eatMode === "cook" ? "stand" : "sit";
        const spot = [...engine.objects.values()].filter((o) => parsed.eatMode === "cook" ? /stove|counter|kitchen/.test(o.id + o.category) : /table|chair|fridge|tea|coffee/.test(o.id + o.category)).sort((a, b) => dist(a.position, r.position) - dist(b.position, r.position))[0];
        if (spot) { targetObjectId = spot.id; targetPosition = { ...spot.position }; }
        achieved = !spot || dist(spot.position, r.position) <= 2.5;
        if (r.needs) { if (parsed.eatMode === "cook") r.needs.comfort = Math.min(100, r.needs.comfort + 3); else r.needs.comfort = Math.min(100, r.needs.comfort + 5); }
        break;
      }
      case "read_study": {
        const shelf = [...engine.objects.values()].filter((o) => /shelf|desk|library|book|archive/.test(o.id + o.category)).sort((a, b) => dist(a.position, r.position) - dist(b.position, r.position))[0];
        if (shelf) { targetObjectId = shelf.id; targetPosition = { ...shelf.position }; }
        achieved = !shelf || dist(shelf.position, r.position) <= 2.5;
        break;
      }
      case "pick_up": {
        const obj = findObjectFor(engine, parsed, r);
        if (obj) { targetObjectId = obj.id; targetPosition = { ...obj.position }; obj.heldBy = r.id; r.heldObjectId = obj.id; achieved = dist(obj.position, r.position) <= 1.8; }
        else { extra.itemName = parsed.itemName; achieved = false; }
        break;
      }
      case "drop_item": {
        const obj = r.heldObjectId ? engine.objects.get(r.heldObjectId) : findObjectFor(engine, parsed, r);
        if (obj) { targetObjectId = obj.id; obj.heldBy = null; obj.position = { ...r.position }; }
        r.heldObjectId = null; achieved = true;
        break;
      }
      case "bring_me": {
        const obj = findObjectFor(engine, parsed, r);
        if (obj) { targetObjectId = obj.id; obj.heldBy = r.id; r.heldObjectId = obj.id; }
        targetPosition = player ? { ...player } : null;
        targetWomanId = null;
        break;
      }
      case "give_to": {
        const obj = findObjectFor(engine, parsed, r);
        const rcpt = residentById(engine, parsed.recipientId);
        if (obj) { targetObjectId = obj.id; obj.heldBy = r.id; r.heldObjectId = obj.id; }
        if (rcpt) { targetWomanId = rcpt.id; targetPosition = rcpt.position ? { ...rcpt.position } : null; extra.recipientName = rcpt.name; }
        break;
      }
      case "throw_item": {
        const obj = r.heldObjectId ? engine.objects.get(r.heldObjectId) : findObjectFor(engine, parsed, r);
        if (obj) { targetObjectId = obj.id; obj.heldBy = null; }
        r.heldObjectId = null; targetPosition = player ? { ...player } : null; achieved = true;
        break;
      }
      case "help_build":
        achieved = false;
        break;
      case "cancel_action":
        achieved = true; r.followPlayer = false;
        if (r.currentAction && typeof engine._endAction === "function" && engine.women.has(r.id)) engine._endAction(r, "cancelled_by_command");
        break;
      default:
        break;
    }

    const statusObj = {
      status, pose, animationHint,
      commandId: parsed.commandId,
      commandText: parsed.raw,
      targetWomanId, targetObjectId,
      targetPosition: targetPosition ? { x: targetPosition.x, z: targetPosition.z } : null,
      place: parsed.place || null,
      itemName: parsed.itemName || null,
      startedAt: now,
      achieved,
    };
    if (r.activeStatus) r.statusHistory.push({ ...r.activeStatus, endedAt: now });
    if (r.statusHistory.length > 30) r.statusHistory = r.statusHistory.slice(-30);
    r.activeStatus = statusObj;
    r.doing = status.replace(/_/g, " ");
    if (r.needs && ["talk_to_peer", "tell_joke", "cheer", "dance", "compliment"].includes(parsed.commandId)) {
      r.needs.fun = Math.min(100, (r.needs.fun ?? 65) + 4);
      r.needs.social = Math.min(100, (r.needs.social ?? 65) + 3);
    }
    if (typeof r.bondTele === "number") r.bondTele = Math.min(100, r.bondTele + 0.5);

    const result = {
      residentId: r.id, womanId: r.id, name: r.name, kind: r.kind || "woman",
      commandId: parsed.commandId, status, activeStatus: { ...statusObj },
      reply: ack(parsed, r, extra),
      peerId: parsed.commandId === "talk_to_peer" ? targetWomanId : null,
      recipientId: parsed.commandId === "give_to" ? targetWomanId : null,
    };
    results.push(result);
    engine.emit?.("resident:status", { residentId: r.id, name: r.name, kind: result.kind, activeStatus: { ...statusObj } });
  }

  const out = { applied: results.length > 0, commandId: parsed.commandId, scope: parsed.scope, results };
  engine.emit?.("voice:command", { commandId: parsed.commandId, text: parsed.raw, scope: parsed.scope, results: results.map((x) => ({ residentId: x.residentId, status: x.status, activeStatus: x.activeStatus })) });
  return out;
}
