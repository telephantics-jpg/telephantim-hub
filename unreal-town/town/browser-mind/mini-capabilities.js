import { scrubSpeech } from "./native-ai-brain.js";

export const MINI_MOODS = ["calm", "thinking", "firedup", "wise", "playful"];
export const MINI_ACCENTS = ["steel", "gold", "ember", "red"];
export const MINI_BEATS = ["calm", "pulse", "drive"];

export const MINI_MOOD_DEFAULTS = {
  calm: { accent: "steel", beat: "calm" },
  thinking: { accent: "steel", beat: "calm" },
  firedup: { accent: "ember", beat: "drive" },
  wise: { accent: "red", beat: "calm" },
  playful: { accent: "gold", beat: "pulse" },
};

export function createDefaultMiniState(accent = "steel") {
  return {
    accent: MINI_ACCENTS.includes(accent) ? accent : "steel",
    beat: "calm",
    lastCard: null,
    resting: false,
    shelf: [],
    idealState: [],
    privateJournal: [],
    sharedJournal: [],
    inbox: [],
    nudges: [],
  };
}

/**
 * Parse and strip Mini-style inline tags from a spoken reply or thought.
 * Supported tags:
 *   [mood:calm|thinking|firedup|wise|playful]
 *   [accent:steel|gold|ember|red]
 *   [beat:calm|pulse|drive]
 *   [card:"short line"]
 *   [journal:"private note"]
 *   [shelf:"item"]
 *   [ideal:"new goal line"]
 *   [notify:"gentle nudge"]
 *   [rest]
 */
export function parseMiniTags(rawText) {
  const text = String(rawText || "");
  const tags = {
    mood: null,
    accent: null,
    beat: null,
    card: null,
    journal: null,
    shelf: null,
    ideal: null,
    notify: null,
    rest: false,
  };

  let cleaned = text
    .replace(/\[mood:\s*([a-zA-Z]+)\s*\]/gi, (_, v) => {
      const m = v.toLowerCase();
      if (MINI_MOODS.includes(m)) tags.mood = m;
      return "";
    })
    .replace(/\[accent:\s*([a-zA-Z]+)\s*\]/gi, (_, v) => {
      const a = v.toLowerCase();
      if (MINI_ACCENTS.includes(a)) tags.accent = a;
      return "";
    })
    .replace(/\[beat:\s*([a-zA-Z]+)\s*\]/gi, (_, v) => {
      const b = v.toLowerCase();
      if (MINI_BEATS.includes(b)) tags.beat = b;
      return "";
    })
    .replace(/\[card:\s*"([^"]{1,140})"\s*\]/gi, (_, v) => {
      tags.card = scrubSpeech(v.trim());
      return "";
    })
    .replace(/\[journal:\s*"([^"]{1,240})"\s*\]/gi, (_, v) => {
      tags.journal = scrubSpeech(v.trim());
      return "";
    })
    .replace(/\[shelf:\s*"([^"]{1,140})"\s*\]/gi, (_, v) => {
      tags.shelf = scrubSpeech(v.trim());
      return "";
    })
    .replace(/\[ideal:\s*"([^"]{1,180})"\s*\]/gi, (_, v) => {
      tags.ideal = scrubSpeech(v.trim());
      return "";
    })
    .replace(/\[notify:\s*"([^"]{1,140})"\s*\]/gi, (_, v) => {
      tags.notify = scrubSpeech(v.trim());
      return "";
    })
    .replace(/\[rest\]/gi, () => {
      tags.rest = true;
      return "";
    });

  cleaned = scrubSpeech(cleaned.replace(/\s{2,}/g, " ").trim());
  const hasAny = Boolean(
    tags.mood || tags.accent || tags.beat || tags.card ||
    tags.journal || tags.shelf || tags.ideal || tags.notify || tags.rest
  );
  return { cleanText: cleaned, tags, hasAny };
}

export function applyMiniTagsToResident(resident, tags, now = Date.now()) {
  if (!resident || !tags) return { changed: false, events: [] };
  if (!resident.miniState) resident.miniState = createDefaultMiniState();
  const st = resident.miniState;
  const events = [];
  let changed = false;

  if (tags.mood) {
    const def = MINI_MOOD_DEFAULTS[tags.mood];
    if (def && !tags.accent) st.accent = def.accent;
    if (def && !tags.beat) st.beat = def.beat;
    resident.mood = tags.mood;
    changed = true;
    events.push({ type: "resident:whim", payload: { residentId: resident.id, name: resident.name, mood: tags.mood, accent: st.accent, beat: st.beat } });
  }
  if (tags.accent && MINI_ACCENTS.includes(tags.accent)) {
    st.accent = tags.accent;
    changed = true;
    events.push({ type: "resident:whim", payload: { residentId: resident.id, name: resident.name, accent: st.accent, beat: st.beat } });
  }
  if (tags.beat && MINI_BEATS.includes(tags.beat)) {
    st.beat = tags.beat;
    changed = true;
  }
  if (tags.card) {
    st.lastCard = { text: tags.card, at: now };
    changed = true;
    events.push({ type: "resident:whim", payload: { residentId: resident.id, name: resident.name, card: tags.card, accent: st.accent, beat: st.beat } });
  }
  if (tags.journal) {
    st.privateJournal.push({ text: tags.journal, at: now, shared: false });
    if (st.privateJournal.length > 60) st.privateJournal.shift();
    changed = true;
  }
  if (tags.shelf) {
    if (!st.shelf.some((x) => x.item === tags.shelf)) {
      st.shelf.push({ item: tags.shelf, at: now });
      if (st.shelf.length > 40) st.shelf.shift();
    }
    changed = true;
    events.push({ type: "resident:shelf", payload: { residentId: resident.id, name: resident.name, item: tags.shelf, shelfCount: st.shelf.length } });
  }
  if (tags.ideal) {
    st.idealState.push({ line: tags.ideal, at: now });
    if (st.idealState.length > 20) st.idealState.shift();
    changed = true;
  }
  if (tags.notify) {
    const nudge = { text: tags.notify, at: now };
    st.nudges.push(nudge);
    if (st.nudges.length > 10) st.nudges.shift();
    changed = true;
    events.push({ type: "resident:nudge", payload: { residentId: resident.id, name: resident.name, text: tags.notify, at: now } });
  }
  if (tags.rest) {
    st.resting = true;
    st.beat = "calm";
    resident.mood = "calm";
    changed = true;
  }
  return { changed, events };
}

export function getPublicMiniState(resident) {
  const st = resident?.miniState || createDefaultMiniState();
  return {
    accent: st.accent,
    beat: st.beat,
    lastCard: st.lastCard,
    resting: Boolean(st.resting),
    shelf: st.shelf.slice(-12),
    idealState: st.idealState.slice(-6),
    sharedJournal: st.sharedJournal.slice(-6),
    privateJournalCount: st.privateJournal.length,
    inboxCount: st.inbox.length,
  };
}
