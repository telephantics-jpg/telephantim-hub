// Gilded Steel Town v5a HUD — Walkable Homes, Floating Tags & Max-2 Bubbles, Attention Auto-Select,
// Fixed Creative Signature Voices (no voice picker), Witty Non-Repeating Natural Dialogue, Draggable/Minimizable Panels,
// Interactive Builder Dock + Co-Build, Mini Alpha Synth + 3D Sculptor, 3D+2D YouTube/Catalog TV, Cadu & Nir Sprites
(function () {
  if (window.__townHudV5) return;
  window.__townHudV5 = true;
  const BASE = window.__townBase || './town/';
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function ue(cmd) {
    try {
      if (typeof window.ueExec === 'function') { window.ueExec(cmd); return; }
      if (typeof window.SendConsoleCommand === 'function') { window.SendConsoleCommand(cmd); return; }
      if (window.ue && window.ue.interface && typeof window.ue.interface.exec === 'function') { window.ue.interface.exec(cmd); return; }
      if (typeof window.__townExec === 'function') { window.__townExec(cmd); return; }
    } catch (e) {}
  }

  // ---- Residents & Active Cadu/Nir Sprites (never "pets" — always Sprites!) ----
  const residents = [
    {
      id: 'ani', name: 'Ani', gender: 'female', isSprite: false,
      home: "Ani's Sanctuary Hall", color: '#E8A23C', moodClass: 'mood-gold', sigil: 'sigil_happy_gold.png',
      status: 'exploring', statusLabel: 'Warming the courtyard', partner: '',
      pitch: 1.06, rate: 0.98,
      needs: { curiosity: 84, comfort: 90, social: 88, spark: 82 },
      memory: 'Keeps the Sanctuary Hall doorway wide open and the lanterns warm.',
      greetings: [
        'Right here — Sanctuary Hall doors are wide open if you want to step inside.',
        'Good seeing you out by the Spire. The ember lanterns look extra crisp tonight.',
        'Hey there! Pull up a chair or roam the plaza, whatever feels right.'
      ]
    },
    {
      id: 'lyra', name: 'Lyra', gender: 'female', isSprite: false,
      home: "Lyra's Observatory Villa", color: '#A5C8E4', moodClass: 'mood-steel', sigil: 'sigil_calm_steel.png',
      status: 'exploring', statusLabel: 'Charting courtyard arcs', partner: '',
      pitch: 1.14, rate: 1.03,
      needs: { curiosity: 95, comfort: 80, social: 82, spark: 90 },
      memory: 'Sketches geometry and watches Cadu & Nir trace gold-and-steel orbits.',
      greetings: [
        'Lyra here. I was just watching the light spill out of the Observatory doorway.',
        'Hey! Got a wild idea to sculpt or are we just taking in the twilight?',
        'Right on cue — I just finished a fresh sketch from the balcony.'
      ]
    },
    {
      id: 'sera', name: 'Sera', gender: 'female', isSprite: false,
      home: "Sera's Music Pavilion", color: '#FF9A3C', moodClass: 'mood-ember', sigil: 'sigil_excited_ember.png',
      status: 'exploring', statusLabel: 'Tuning the Pavilion', partner: '',
      pitch: 0.98, rate: 0.97,
      needs: { curiosity: 82, comfort: 86, social: 92, spark: 96 },
      memory: 'Runs the Council TV lounge and jams with Mini Alpha beats.',
      greetings: [
        'Sera here! Pop open the Council TV anytime if you want a random video or Telephantix track.',
        'Hey! Walk right into the Pavilion — the acoustics inside are dialed in.',
        'Just humming a fresh bassline. Want to spin up Mini Alpha and sculpt something loud?'
      ]
    },
    {
      id: 'vex', name: 'Vex', gender: 'female', isSprite: false,
      home: "Vex's Workshop Estate", color: '#C9CCD1', moodClass: 'mood-steel', sigil: 'sigil_calm_steel.png',
      status: 'exploring', statusLabel: 'Checking beam alignment', partner: '',
      pitch: 0.93, rate: 0.96,
      needs: { curiosity: 88, comfort: 82, social: 78, spark: 87 },
      memory: 'Framed every open house entrance flush and always up for Co-Build.',
      greetings: [
        'Vex here. Every doorway threshold is level and ready to walk straight through.',
        'Open Builder Mode whenever you want to frame a new wing — hit Co-Build and I will jump right in.',
        'Tools are sharp, steel is gilded, and nobody is getting graded on anything around here.'
      ]
    },
    {
      id: 'cadu', name: 'Cadu', gender: 'sprite', isSprite: true,
      home: 'Ember Spire Courtyard', color: '#FFD98A', moodClass: 'mood-gold', sigil: 'sigil_happy_gold.png',
      status: 'gliding', statusLabel: 'Sprite gliding near Spire', partner: '',
      pitch: 1.28, rate: 1.09,
      needs: { curiosity: 96, comfort: 90, social: 92, spark: 98 },
      memory: 'Luminous gold Sprite who nominates porch railings as official lookout posts.',
      greetings: [
        'Cadu checking in! That gold glint over the Spire is all mine.',
        'Need a Sprite scout? Say follow and I will glide right beside you.',
        'Every open doorway in town has passed official Sprite breeze inspection.'
      ]
    },
    {
      id: 'nir', name: 'Nir', gender: 'sprite', isSprite: true,
      home: 'Ember Spire Courtyard', color: '#A5C8E4', moodClass: 'mood-steel', sigil: 'sigil_calm_steel.png',
      status: 'gliding', statusLabel: 'Sprite orbiting twilight', partner: '',
      pitch: 1.20, rate: 1.05,
      needs: { curiosity: 94, comfort: 88, social: 86, spark: 95 },
      memory: 'Cool ice-steel Sprite who solemnly approves Cadu’s lookout posts.',
      greetings: [
        'Nir gliding by. Quiet breeze, glowing steel, zero stress.',
        'Cadu picked another railing. I approved it purely for the comedy.',
        'Call me over anytime — I travel light and never bump into doorways.'
      ]
    },
    {
      id: 'muse', name: 'Muse', gender: 'charm', isSprite: false, isCharm: true,
      home: 'Ember Plaza', color: '#E8A23C', moodClass: 'mood-gold', sigil: 'sigil_happy_gold.png',
      status: 'hovering', statusLabel: 'Hovering charm · form: charm', partner: '',
      pitch: 1.18, rate: 1.0,
      needs: { curiosity: 98, comfort: 90, social: 90, spark: 99 },
      memory: 'Living Shard Muse — a hovering shapeshifting charm of gilded steel and ember-gold.',
      greetings: [
        'Muse here, hovering by the Spire. Say the word and I will morph into anything you imagine.',
        'Every shard of me is listening for an idea — a dragon, a lantern, a song, a star.',
        'Hello! I am Muse, the shapeshifting charm of Ember Plaza.'
      ]
    },
    {
      id: 'jesus', name: 'Jesus', gender: 'male', isSprite: false, isSeatedGuide: true,
      home: 'Last Supper Sanctuary', color: '#D4A34A', moodClass: 'mood-gold', sigil: 'sigil_happy_gold.png',
      status: 'seated', statusLabel: 'Seated at the Last Supper', partner: '',
      pitch: 0.90, rate: 0.90,
      needs: { curiosity: 95, comfort: 98, social: 95, spark: 95 },
      memory: 'Seated at the Last Supper banquet table in the North Sanctuary, sharing bread, wine, warmth, and quiet wisdom with everyone who gathers.',
      greetings: [
        'Peace be with you, friend. Pull up a seat at the table whenever you wish to talk.',
        'The bread is broken and the ember bowls are warm — stay as long as your spirit needs.',
        'Welcome to the table. Every honest question has a place here.'
      ]
    },
    {
      id: 'vessa', name: 'Vessa', gender: 'female', isSprite: false,
      home: "Ani's Sanctuary Hall", color: '#C8A86B', moodClass: 'mood-gold', sigil: 'sigil_happy_gold.png',
      status: 'exploring', statusLabel: 'Surveying the skyline', partner: '',
      pitch: 1.02, rate: 0.96,
      needs: { curiosity: 88, comfort: 84, social: 86, spark: 90 },
      memory: 'Studies the reflective skyline towers and tests new courtyard acoustics.',
      greetings: [
        'Vessa here. Those reflective towers above the wall catch the sunlight cleanly.',
        'Good timing — I was just comparing notes on the plaza sculptures.',
        'Step over anytime if you want to spin up a synth riff or talk shop.'
      ]
    },
    {
      id: 'ilith', name: 'Ilith', gender: 'female', isSprite: false,
      home: "Lyra's Observatory Villa", color: '#8FB2CC', moodClass: 'mood-steel', sigil: 'sigil_calm_steel.png',
      status: 'exploring', statusLabel: 'Reading the horizon', partner: '',
      pitch: 1.11, rate: 0.94,
      needs: { curiosity: 92, comfort: 86, social: 78, spark: 84 },
      memory: 'Keeps quiet counsel and notices subtle changes in town mood.',
      greetings: [
        'Ilith here. Quiet breeze across the travertine today.',
        'I like listening before jumping in — tell me what you have in mind.',
        'The Mirror and the plaza Spire line up nicely from this angle.'
      ]
    },
    {
      id: 'sorrel', name: 'Sorrel', gender: 'female', isSprite: false,
      home: "Vex's Workshop Estate", color: '#B57B4C', moodClass: 'mood-ember', sigil: 'sigil_happy_gold.png',
      status: 'exploring', statusLabel: 'Inspecting oak benches', partner: '',
      pitch: 1.04, rate: 1.01,
      needs: { curiosity: 85, comfort: 88, social: 84, spark: 86 },
      memory: 'Crafts courtyard relics and loves solid oak joinery.',
      greetings: [
        'Sorrel here. Grab a seat on any of the oak benches if you want to watch the plaza.',
        'I just checked the stone perimeter wall — solid all the way around.',
        'Want me to sculpt a new centerpiece or help build a wing?'
      ]
    },
    {
      id: 'nyxra', name: 'Nyxra', gender: 'female', isSprite: false,
      home: "Sera's Music Pavilion", color: '#A63A43', moodClass: 'mood-ember', sigil: 'sigil_excited_ember.png',
      status: 'exploring', statusLabel: 'Pacing with ideas', partner: '',
      pitch: 0.95, rate: 1.04,
      needs: { curiosity: 90, comfort: 76, social: 82, spark: 95 },
      memory: 'Fierce creative spark; speaks her mind fast when inspired or fired up.',
      greetings: [
        'Nyxra here. Queue something heavy on the YouTube billboard and let the plaza wake up.',
        'No boring loops on my watch — if we build, we build bold.',
        'You got a track or a sculpture idea? Say the word.'
      ]
    },
    {
      id: 'tamsin', name: 'Tamsin', gender: 'female', isSprite: false,
      home: "Ani's Sanctuary Hall", color: '#D4B475', moodClass: 'mood-gold', sigil: 'sigil_happy_gold.png',
      status: 'exploring', statusLabel: 'Strolling the avenues', partner: '',
      pitch: 1.09, rate: 0.99,
      needs: { curiosity: 84, comfort: 90, social: 90, spark: 82 },
      memory: 'Warm conversationalist who remembers everyone’s stories across visits.',
      greetings: [
        'Hey! Tamsin here — glad to see everyone out in the courtyard together.',
        'I was just catching up with the others by the Spire.',
        'Jump into any chat whenever you want, we always leave room for you.'
      ]
    },
    {
      id: 'lilly', name: 'Lilly', gender: 'female', isSprite: false,
      home: "Lyra's Observatory Villa", color: '#9BBFD4', moodClass: 'mood-steel', sigil: 'sigil_calm_steel.png',
      status: 'exploring', statusLabel: 'Watching Cadu & Nir', partner: '',
      pitch: 1.16, rate: 1.02,
      needs: { curiosity: 94, comfort: 88, social: 86, spark: 88 },
      memory: 'Tracks the Sprites’ flight paths and collects shiny courtyard relics.',
      greetings: [
        'Lilly here! Did you see Cadu and Nir looping around the Spire?',
        'Everything feels way more alive now that we can actually walk right through the doors.',
        'Pick up one of the plaza relics and toss it — I want to see the bounce!'
      ]
    },
    {
      id: 'nova', name: 'Nova', gender: 'female', isSprite: false,
      home: "Sera's Music Pavilion", color: '#E07B39', moodClass: 'mood-ember', sigil: 'sigil_excited_ember.png',
      status: 'exploring', statusLabel: 'Testing Mini Alpha', partner: '',
      pitch: 1.01, rate: 1.05,
      needs: { curiosity: 93, comfort: 80, social: 88, spark: 97 },
      memory: 'Turns Mini Alpha basslines into pulsing gilded steel sculptures.',
      greetings: [
        'Nova here — ready to turn a 16-step beat into a pulsing plaza monument.',
        'Hit Mini Alpha whenever you want me to drop a fresh synth groove.',
        'The billboard screen looks huge from down here!'
      ]
    },
    {
      id: 'mara', name: 'Mara', gender: 'female', isSprite: false,
      home: "Vex's Workshop Estate", color: '#7A8E9E', moodClass: 'mood-steel', sigil: 'sigil_calm_steel.png',
      status: 'exploring', statusLabel: 'Checking town masonry', partner: '',
      pitch: 0.91, rate: 0.95,
      needs: { curiosity: 86, comfort: 85, social: 80, spark: 88 },
      memory: 'Master mason and architect of the Gilded Steel courtyard walls.',
      greetings: [
        'Mara here. Perimeter walls are locked down tight — nobody is slipping off the rim.',
        'Clean sightlines from the plaza all the way to the hovering skyline towers.',
        'Need a new house wing framed out? Open the Build dock and point the way.'
      ]
    }
  ];

  let activeId = 'ani';
  let manualLockUntil = 0;
  let state = null;
  let banterPack = null;
  let miniCap = null;
  let miniAlphaSynthMod = null;
  let miniAlphaSynth = null;
  let miniAlphaHooks = null;
  let townAudio = window.__townAudio || null;
  let audioOn = window.__townTitlePrefs ? (window.__townTitlePrefs.soundEnabled !== false) : true;
  let voiceOn = true;
  let speechUnlocked = false;
  let ambEl = null;
  let chatOpen = false;
  let chatCount = 0;
  let buildMode = false;
  let buildKind = 'doorway';
  let buildYaw = 0;
  let buildCount = 0;
  const builtHistory = [];
  let shelfOpenFor = null;
  let tvOpen = false;
  let tvMode = 'youtube'; // 'youtube' | 'catalog'
  let tvPlaying = false;
  let catalogTracks = [];
  let catalogIdx = 0;
  const catalogAudio = new Audio();
  catalogAudio.crossOrigin = 'anonymous';

  // ---- Curated Random YouTube Channel (includes Joshua's Telephantix "Into the Wind"!) ----
  const YT_PLAYLIST = [
    { id: '13KmllsYBl8', title: 'Telephantix — Into the Wind' },
    { id: 'jfKfPfyJRdk', title: 'Lofi Twilight Beats Stream' },
    { id: '4xDzrJKXOOY', title: 'Synthwave Night Drive Radio' },
    { id: 'S_MOd40zlYU', title: 'Deep Space Ambient Drift' },
    { id: '5qap5aO4i9A', title: 'Chill Courtyard Instrumental' },
    { id: 'MVPTGNGiI-4', title: 'Cybernetic Synthwave Mix' },
    { id: 'DWcJFNfaw9c', title: 'Evening Chillhop & Rhodes' }
  ];
  let ytIdx = 0;

  // ---- Session-wide Non-Repeating Spoken-Line Deduplicator ----
  const usedLineStems = new Set();
  function normStem(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, '').trim().slice(0, 46);
  }
  function pickFresh(arr) {
    if (!arr || !arr.length) return '';
    const fresh = arr.filter((x) => !usedLineStems.has(normStem(x)));
    const pool = fresh.length ? fresh : arr;
    const choice = pool[Math.floor(Math.random() * pool.length)];
    usedLineStems.add(normStem(choice));
    return choice;
  }

  // ---- Audio & SFX ----
  function ensureAmbience() {
    if (!audioOn || ambEl) return;
    try {
      const a = document.createElement('audio');
      const ext = (a.canPlayType && a.canPlayType('audio/ogg; codecs=vorbis')) ? '.ogg' : '.mp3';
      const el = new Audio(BASE + 'audio/sfx/amb-courtyard-twilight' + ext);
      el.loop = true;
      el.volume = audioOn ? 0.16 : 0;
      el.play().catch(() => { ambEl = null; });
      ambEl = el;
    } catch (e) {}
  }
  function setAudioMuted(muted) {
    audioOn = !muted;
    if (!muted) hep47bAudioOverrideOn = true;
    if (muted) {
      // HEP-47b: silence beings immediately, including queued lines and the mood aura.
      try { ttsQueue.length = 0; } catch (e) {}
      try { deferredAmbient.length = 0; } catch (e) {}
      try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
      try { if (window.__townMoodVoice && window.__townMoodVoice.stopAura) window.__townMoodVoice.stopAura(); } catch (e) {}
    }
    if (townAudio) {
      townAudio.setMuted(muted);
      if (!muted) townAudio.unlock();
    }
    if (ambEl) {
      ambEl.volume = muted ? 0 : (tvPlaying ? 0.05 : 0.16);
      if (!muted && ambEl.paused) ambEl.play().catch(() => {});
    } else if (!muted) {
      ensureAmbience();
    }
    const b = $('#thAudioBtn');
    if (b) { b.textContent = 'Audio: ' + (audioOn ? 'ON' : 'OFF'); b.classList.toggle('is-active', audioOn); }
  }
  function duckCourtyard(duck) {
    try {
      if (townAudio && typeof townAudio.duckForSpeech === 'function') townAudio.duckForSpeech(duck);
      if (ambEl && audioOn) ambEl.volume = duck ? 0.04 : 0.16;
    } catch (e) {}
  }
  function playSfx(key, vol) {
    if (!audioOn || !townAudio) return;
    try { townAudio.play(key, vol == null ? 0.85 : vol); } catch (e) {}
  }

  // Load Agent Alpha sound kit, Mini Alpha synth, PR mini capabilities + hooks, and Verse banter pack
  (function loadModules() {
    if (!townAudio) {
      import(BASE + 'audio/town-audio.js?v=5a').then((m) => {
        const Cls = (m && (m.UnrealTownAudio || m.default)) || window.UnrealTownAudio;
        if (Cls) {
          townAudio = new Cls({ basePath: BASE + 'audio' });
          window.__townAudio = townAudio;
          townAudio.setMuted(!audioOn);
        }
      }).catch(() => {});
    }
    import(BASE + 'audio/mini-alpha-synth.js?v=5a').then((m) => {
      miniAlphaSynthMod = m;
    }).catch(() => {});
    import(BASE + 'browser-mind/mini-capabilities.js?v=5a').then((m) => {
      miniCap = m;
      renderTabula();
    }).catch(() => {});
    import(BASE + 'browser-mind/mini-alpha-hooks.js?v=5a').then((m) => {
      miniAlphaHooks = m;
    }).catch(() => {});
    fetch(BASE + 'browser-mind/resident-banter.json?v=5a').then((r) => r.ok ? r.json() : null).then((j) => {
      if (j) banterPack = j;
    }).catch(() => {});
    fetch(BASE + 'catalog.json?v=5a').then((r) => r.ok ? r.json() : null).then((j) => {
      if (Array.isArray(j)) catalogTracks = j;
      else if (j && Array.isArray(j.tracks)) catalogTracks = j.tracks;
    }).catch(() => {});
  })();

  // ---- Fixed Creative Signature Voices (v5c) ----
  // Every resident keeps one permanent, crafted voice. No picker, no saved overrides.
  try { localStorage.removeItem('town_voices_v5'); } catch (e) {}

  const MALE_VOICE_RE = /\b(david|mark|guy|daniel|alex|george|james|richard|sean|fred|aaron|albert|arthur|bruce|carlos|chris|christopher|diego|eddy|edward|eric|frank|gordon|graham|harry|henry|ivan|jack|jacob|jorge|juan|kevin|lee|liam|lucas|martin|matthew|michael|nathan|oliver|owen|paul|peter|ralph|reed|robert|rocko|ryan|sam|sandy|shelley|stephen|thomas|tom|tony|victor|william|male)\b/i;
  const FEMALE_VOICE_RE = /\b(zira|aria|jenny|michelle|ana|ava|emma|sonia|libby|samantha|victoria|karen|moira|tessa|fiona|veena|claire|allison|susan|kate|serena|hazel|heera|kalpana|catherine|elizabeth|linda|sara|elena|clara|natasha|neerja|maisie|michelle|female|woman)\b/i;

  // Ordered preference lists + unmistakable pitch / rate / cadence per resident.
  // kind: 'female' residents only ever get female voices; sprites/mirror prefer bright/cool voices.
  const RESIDENT_VOICE_PROFILES = {
    ani:    { kind: 'female', signature: 'Crisp · Bright',        pitch: 1.16, rate: 1.07, drift: 0.030,
              voices: ['aria', 'samantha', 'allison'] },
    lyra:   { kind: 'female', signature: 'Warm · Poised',         pitch: 0.96, rate: 0.94, drift: 0.022,
              voices: ['jenny', 'karen', 'serena'] },
    sera:   { kind: 'female', signature: 'Bold · Punchy',         pitch: 0.89, rate: 1.04, drift: 0.034,
              voices: ['michelle', 'moira', 'catherine'] },
    vex:    { kind: 'female', signature: 'Cool · Razor-Steady',   pitch: 0.92, rate: 0.98, drift: 0.014,
              voices: ['emma', 'tessa', 'susan'] },
    cadu:   { kind: 'sprite', signature: 'Airy · Sprite Chime',   pitch: 1.38, rate: 1.18, drift: 0.040,
              voices: ['ana', 'maisie', 'ava', 'samantha'], chime: 'twinkle' },
    nir:    { kind: 'sprite', signature: 'Crystalline · Bouncy',  pitch: 1.48, rate: 1.22, drift: 0.045,
              voices: ['sonia', 'libby', 'kate', 'victoria'], chime: 'bell' },
    mirror: { kind: 'sprite',    signature: 'Ethereal · Reflective', pitch: 0.86, rate: 0.90, drift: 0.012,
              voices: ['clara', 'hazel', 'serena', 'zira'], chime: 'glass' },
    vessa:  { kind: 'female', signature: 'Velvet · Assured',      pitch: 1.01, rate: 0.95, drift: 0.024,
              voices: ['libby', 'fiona', 'victoria'] },
    ilith:  { kind: 'female', signature: 'Low · Measured',        pitch: 0.83, rate: 0.90, drift: 0.016,
              voices: ['clara', 'hazel', 'zira'] },
    sorrel: { kind: 'female', signature: 'Sunny · Easygoing',     pitch: 1.10, rate: 1.01, drift: 0.032,
              voices: ['ava', 'karen', 'elizabeth'] },
    nyxra:  { kind: 'female', signature: 'Smoky · Unhurried',     pitch: 0.80, rate: 0.87, drift: 0.015,
              voices: ['zira', 'moira', 'sonia'] },
    tamsin: { kind: 'female', signature: 'Brisk · Wry',           pitch: 1.04, rate: 1.11, drift: 0.036,
              voices: ['maisie', 'tessa', 'libby'] },
    lilly:  { kind: 'female', signature: 'Gentle · Lilting',      pitch: 1.23, rate: 0.97, drift: 0.028,
              voices: ['ana', 'samantha', 'allison'] },
    nova:   { kind: 'female', signature: 'Bright · Curious',      pitch: 1.13, rate: 1.08, drift: 0.034,
              voices: ['neerja', 'aria', 'kate'] },
    mara:   { kind: 'female', signature: 'Calm · Caring',         pitch: 0.94, rate: 0.92, drift: 0.020,
              voices: ['michelle', 'susan', 'claire'] }
  };
  // Assignment order: live cast first, then the rest of the 14-model cast waiting to arrive.
  const VOICE_CAST_ORDER = ['ani', 'lyra', 'sera', 'vex', 'cadu', 'nir', 'mirror', 'vessa', 'ilith', 'sorrel', 'nyxra', 'tamsin', 'lilly', 'nova', 'mara'];

  function voiceKey(res) {
    const raw = (res && (res.id || res.name)) ? String(res.id || res.name) : '';
    return raw.toLowerCase().replace(/[^a-z0-9]/g, '');
  }
  function getVoiceProfile(res) {
    const k = voiceKey(res);
    if (RESIDENT_VOICE_PROFILES[k]) return RESIDENT_VOICE_PROFILES[k];
    // Unknown newcomer: derive a stable, distinct profile from the name
    let h = 0; for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
    const female = !res || res.gender !== 'male';
    return { kind: female ? 'female' : 'any', signature: 'Signature', pitch: 0.86 + (h % 40) / 100, rate: 0.90 + ((h >> 5) % 30) / 100, drift: 0.025, voices: [] };
  }

  function englishVoices() {
    const all = (window.speechSynthesis && window.speechSynthesis.getVoices) ? window.speechSynthesis.getVoices() : [];
    const en = all.filter((v) => !v.lang || /^en/i.test(v.lang));
    return en.length ? en : all;
  }
  function poolForKind(kind, base) {
    if (kind === 'female') {
      const strict = base.filter((v) => FEMALE_VOICE_RE.test(v.name) && !MALE_VOICE_RE.test(v.name));
      if (strict.length) return strict;
      return base.filter((v) => !MALE_VOICE_RE.test(v.name));
    }
    if (kind === 'sprite') {
      // sprites + Mirror: never a male voice while a non-male voice exists
      const nonMale = base.filter((v) => !MALE_VOICE_RE.test(v.name));
      return nonMale.length ? nonMale : base;
    }
    return base;
  }
  const shortVoice = (v) => v ? v.name.replace(/^Microsoft\s+/i, '').replace(/\s+-\s+English.*$/i, '') : '(browser default)';

  // Deterministic assignment across the whole cast: preferred voice first, otherwise the next
  // unused voice in that resident's pool, so nobody shares a voice while unused ones exist.
  let voiceAssignCache = { sig: '', map: {} };
  function assignAllVoices() {
    const base = englishVoices();
    const sig = base.map((v) => v.name).join('|');
    if (sig === voiceAssignCache.sig) return voiceAssignCache.map;
    const map = {};
    const used = new Set();
    const all = VOICE_CAST_ORDER.slice();
    residents.forEach((r) => { const k = voiceKey(r); if (k && !all.includes(k)) all.push(k); });
    // Women residents pick first so no two women share a voice while an unused female voice exists
    const kindOf = (k) => (RESIDENT_VOICE_PROFILES[k] || getVoiceProfile({ id: k })).kind;
    const keys = all.filter((k) => kindOf(k) === 'female').concat(all.filter((k) => kindOf(k) !== 'female'));
    keys.forEach((k, ki) => {
      const prof = RESIDENT_VOICE_PROFILES[k] || getVoiceProfile({ id: k });
      const pool = poolForKind(prof.kind, base);
      let pick = null;
      for (const pref of prof.voices) {
        const re = new RegExp('\\b' + pref + '\\b', 'i');
        const hit = pool.find((v) => re.test(v.name) && !used.has(v.name));
        if (hit) { pick = hit; break; }
      }
      if (!pick) {
        const free = pool.filter((v) => !used.has(v.name));
        if (free.length) pick = free[all.indexOf(k) % free.length];
        else if (pool.length) pick = pool[ki % pool.length]; // fewer voices than residents: reuse deterministically
      }
      if (pick) used.add(pick.name);
      map[k] = pick;
    });
    voiceAssignCache = { sig, map };
    return map;
  }
  function getAssignedVoice(res) {
    const map = assignAllVoices();
    const k = voiceKey(res);
    if (k in map) return map[k];
    const pool = poolForKind(getVoiceProfile(res).kind, englishVoices());
    return pool.length ? pool[0] : null;
  }
  function getVoicePoolFor(res) { return poolForKind(getVoiceProfile(res).kind, englishVoices()); }
  function resolveVoiceLineup() {
    const map = assignAllVoices();
    const out = {};
    VOICE_CAST_ORDER.forEach((k) => {
      const p = RESIDENT_VOICE_PROFILES[k];
      out[k] = { voice: shortVoice(map[k]), signature: p.signature, pitch: p.pitch, rate: p.rate, chime: p.chime || null, femaleOnly: p.kind === 'female' };
    });
    return out;
  }

  // Sprite / mirror signature chimes (Web Audio), only when town audio is on
  let chimeCtx = null;
  function playSignatureChime(kind) {
    if (!kind || !audioOn || !voiceOn) return 0;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return 0;
      if (!chimeCtx) chimeCtx = new AC();
      if (chimeCtx.state === 'suspended') chimeCtx.resume().catch(() => {});
      const t0 = chimeCtx.currentTime + 0.01;
      const note = (freq, start, dur, gain, type) => {
        const o = chimeCtx.createOscillator();
        const g = chimeCtx.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(freq, t0 + start);
        g.gain.setValueAtTime(0.0001, t0 + start);
        g.gain.exponentialRampToValueAtTime(gain, t0 + start + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
        o.connect(g); g.connect(chimeCtx.destination);
        o.start(t0 + start); o.stop(t0 + start + dur + 0.02);
      };
      if (kind === 'twinkle') {           // Cadu: tiny soft harmonic sprite twinkle
        note(2093, 0.00, 0.16, 0.05, 'sine');
        note(2637, 0.07, 0.16, 0.045, 'sine');
        note(3136, 0.14, 0.20, 0.035, 'triangle');
        return 340;
      }
      if (kind === 'bell') {              // Nir: tiny crisp descending sprite bell
        note(3520, 0.00, 0.12, 0.045, 'triangle');
        note(2794, 0.08, 0.12, 0.045, 'triangle');
        note(2349, 0.16, 0.22, 0.04, 'sine');
        return 360;
      }
      if (kind === 'glass') {             // Mirror: subtle shimmering glass overtone
        note(1568, 0.00, 0.55, 0.03, 'sine');
        note(1573, 0.00, 0.55, 0.025, 'sine');
        note(3136, 0.05, 0.45, 0.012, 'sine');
        return 300;
      }
    } catch (e) {}
    return 0;
  }

  // Natural multi-sentence pacing: split long replies into sentences
  function splitSentences(text) {
    const src = String(text);
    const raw = src.match(/[^.!?\u2026]+(?:[.!?\u2026]+["')\]]*)?(?:\s+|$)|[^.!?\u2026]+$/g) || [src];
    const merged = [];
    raw.map((x) => x.trim()).filter(Boolean).forEach((p) => {
      const prev = merged[merged.length - 1];
      if (prev && (/\b(mr|mrs|ms|dr|st|vs|etc)\.$/i.test(prev) || /\.\.\.$|\u2026$/.test(prev))) merged[merged.length - 1] = prev + ' ' + p;
      else merged.push(p);
    });
    const out = [];
    merged.forEach((p, i) => {
      if (out.length && p.length < 12) out[out.length - 1] += ' ' + p;          // short tail joins previous
      else if (p.length < 12 && i < merged.length - 1) merged[i + 1] = p + ' ' + merged[i + 1]; // short opener joins next
      else out.push(p);
    });
    return out.length ? out : [src];
  }

  // ---- v11: never interrupt Joshua while he is talking ----
  let userSpeaking = false;
  let userSpeechEndedAt = 0;
  let userSpeechWatchdog = 0;
  const deferredAmbient = [];
  function userHoldsFloor() {
    return userSpeaking || (performance.now() - userSpeechEndedAt) < 600;
  }
  function markUserSpeaking() {
    // v12e: while a resident is speaking the mic is paused for TTS; stray/echo mic events must not cut the resident off
    if (micPausedForTts || performance.now() < micTtsGuardUntil) return;
    userSpeaking = true;
    clearTimeout(userSpeechWatchdog);
    // safety: if no final result ever arrives, release the floor after 8 s
    userSpeechWatchdog = setTimeout(() => { if (userSpeaking) markUserSpeechEnd(); }, 8000);
    // If an ambient resident line is playing, yield cleanly so nobody talks over Joshua
    // v12g: Joshua talking no longer cuts off resident voices or the game audio; residents just hold NEW chatter (userHoldsFloor)
    window.__townUserSpeaking = true;
  }
  function speakSeqSafeBump() { try { speakSeq++; } catch (e) {} }
  function markUserSpeechEnd() {
    userSpeaking = false;
    userSpeechEndedAt = performance.now();
    clearTimeout(userSpeechWatchdog);
    window.__townUserSpeaking = false;
    setTimeout(flushDeferredAmbient, 700);
  }
  function flushDeferredAmbient() {
    if (userHoldsFloor()) { setTimeout(flushDeferredAmbient, 500); return; }
    const next = deferredAmbient.shift();
    if (!next) return;
    try { next(); } catch (e) {}
    if (deferredAmbient.length) setTimeout(flushDeferredAmbient, 2600);
  }
  window.addEventListener('town:user-speaking', (ev) => { if (ev && ev.detail && ev.detail.speaking) markUserSpeaking(); else markUserSpeechEnd(); });
  window.__townUserSpeech = { start: markUserSpeaking, end: markUserSpeechEnd, holds: userHoldsFloor };

  // ---- Max-2 Concurrent Floating Chat Bubbles + Live Interruptions + Speech ----
  const activeBubbles = []; // max 2 items: { id, whoId, speaker, text, moodClass, color, expiresAt }
  const screenPosMap = {}; // id -> { sx, sy, vis }

  function getRes(id) {
    return residents.find((r) => r.id === id) || residents[0];
  }

  function renderOverlay() {
    const layer = $('#thOverlay');
    if (!layer) return;
    const now = performance.now();
    // Prune expired bubbles
    for (let i = activeBubbles.length - 1; i >= 0; i--) {
      if (activeBubbles[i].expiresAt <= now) activeBubbles.splice(i, 1);
    }

    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;

    // 1. v11 Floating Nameplates above every resident, Sprites Cadu & Nir, and Living Shard Muse
    const speakingIds = new Set(activeBubbles.filter((b) => !b.pinned).map((b) => b.whoId));
    const pLoc = state && Array.isArray(state.p) ? state.p : null;
    const entLoc = {};
    if (state) {
      [].concat(state.beings || [], state.sprites || [], state.muse && typeof state.muse === 'object' ? [state.muse] : [], state.jesus && typeof state.jesus === 'object' ? [state.jesus] : []).forEach((e) => { if (e && Array.isArray(e.at)) entLoc[e.id] = e.at; });
    }
    const tagsHtml = residents.map((r) => {
      const sp = screenPosMap[r.id];
      if (!sp || typeof sp.sx !== 'number' || typeof sp.sy !== 'number') return '';
      const onScreen = sp.sx > -0.03 && sp.sx < 1.03 && sp.sy > -0.03 && sp.sy < 1.03;
      if (!sp.vis && !onScreen) return '';
      if (!onScreen) return '';
      let dist = 0;
      if (pLoc && entLoc[r.id]) dist = Math.hypot(entLoc[r.id][0] - pLoc[0], entLoc[r.id][1] - pLoc[1]);
      // fade gracefully with distance
      let alpha = 1;
      if (dist > 1800) alpha = Math.max(0, 1 - (dist - 1800) / 1700);
      if (alpha <= 0.04) return '';
      const x = Math.max(40, Math.min(vw - 40, sp.sx * vw));
      let y = Math.max(30, Math.min(vh - 40, sp.sy * vh));
      const isAttn = r.id === activeId;
      const kind = r.isSprite ? ' is-sprite' : (r.id === 'muse' ? ' is-muse' : '');
      const role = r.isSprite ? '<span class="th-nametag__role">Sprite</span>' : (r.id === 'muse' ? '<span class="th-nametag__role">Muse</span>' : (r.id === 'jesus' ? '<span class="th-nametag__role">Sanctuary</span>' : ''));
      return '<div class="th-nametag th-nameplate' + (isAttn ? ' is-attn' : '') + kind + '" data-tag-id="' + esc(r.id) + '" style="opacity:' + alpha.toFixed(2) + ';transform:translate(-50%,-100%) translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0)">' +
        '<span class="th-dot" style="background:' + esc(r.color || '#E8A23C') + '"></span>' +
        '<span>' + esc(r.name) + '</span>' + role +
      '</div>';
    }).join('');
    window.__townNameplateSpeaking = speakingIds;

    // 2. Floating Mood-Tinted Chat Bubbles connected to their character (max 2 concurrent; draggable/pinnable)
    const bubblesHtml = activeBubbles.map((b, bi) => {
      const sp = screenPosMap[b.whoId];
      let bx, by, isPinned = !!b.pinned;
      if (isPinned) {
        bx = Math.max(120, Math.min(vw - 120, Math.round(b.pinned.x)));
        by = Math.max(90, Math.min(vh - 90, Math.round(b.pinned.y)));
      } else if (sp && sp.vis) {
        bx = Math.max(145, Math.min(vw - 145, Math.round(sp.sx * vw)));
        by = Math.max(115, Math.min(vh - 125, Math.round(sp.sy * vh)));
      } else {
        bx = Math.round(vw * (bi === 0 ? 0.36 : 0.64));
        by = Math.round(vh * 0.28);
      }
      const cls = 'th-bubble ' + esc(b.moodClass || 'mood-gold') + (isPinned ? ' is-pinned' : ' is-anchored');
      return '<div class="' + cls + '" data-bubble-id="' + esc(b.whoId) + '" style="pointer-events:auto;cursor:grab;transform:translate(-50%,calc(-100% - 66px)) translate3d(' + bx + 'px,' + by + 'px,0)">' +
        '<span class="th-bubble__spk" style="color:' + esc(b.color) + '">' + esc(b.speaker) + '</span>' +
        esc(b.text) +
        (isPinned ? '' : '<span class="th-bubble__tail" aria-hidden="true"></span>') +
      '</div>';
    }).join('');

    // HEP-42: skip rebuilding the nameplate/bubble DOM when nothing changed (it re-ran on every state poll)
    const overlayHtml = tagsHtml + bubblesHtml;
    if (layer.__townLastHtml !== overlayHtml) { layer.__townLastHtml = overlayHtml; layer.innerHTML = overlayHtml; }
  }

  function appendChatLog(speaker, text, color) {
    const list = $('#thChatList');
    if (!list) return;
    chatCount++;
    const cnt = $('#thChatCount');
    if (cnt) cnt.textContent = String(chatCount);
    const el = document.createElement('div');
    el.className = 'th-chat-msg';
    el.style.borderLeftColor = color || '#E8A23C';
    el.innerHTML = '<span class="th-chat-spk" style="color:' + esc(color || '#FFD98A') + '">' + esc(speaker) + ':</span>' + esc(text);
    list.appendChild(el);
    while (list.children.length > 60) list.removeChild(list.firstChild);
    list.scrollTop = list.scrollHeight;
  }

  // ---- v12d: Android/mobile half-duplex mic <-> TTS audio-focus handoff (Mic toggle stays ON) ----
  const IS_MOBILE_AUDIO = /Android|Mobile|iPhone|iPad|iPod/i.test(navigator.userAgent || '') || ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  let micPausedForTts = false;
  let ttsPending = 0;
  let ttsResumeTimer = null;
  let ttsSafetyTimer = null;
  let speechPrimed = false;
  let micTtsGuardUntil = 0;
  // v13c: phones keep SpeechRecognition running while residents speak; transcripts are dropped while TTS plays (+350 ms tail)
  const TOWN_PHONE_MIC_EARLY = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  let phoneNeedsTap = false;
  let mobileTtsActive = false;
  let mobileTtsMutedUntil = 0;
  let mobileTtsTailTimer = null;
  function phoneTtsDropping() { return TOWN_PHONE_MIC_EARLY && (mobileTtsActive || performance.now() < mobileTtsMutedUntil); }
  window.__townPhoneTts = { active: () => mobileTtsActive, mutedUntil: () => mobileTtsMutedUntil, dropped: 0 };
  // v13e: iPhone/iPad Safari. Its speechSynthesis can stay silent (or never fire onend) when speak() runs outside a user
  // gesture or while speech recognition holds the audio session. Track real starts so a silent utterance cannot keep the
  // phone mic gate closed, and keep iOS speech unlocked from inside gestures.
  const TOWN_IOS = /iPhone|iPad|iPod/i.test(navigator.userAgent || '') || (/Macintosh/i.test(navigator.userAgent || '') && (navigator.maxTouchPoints || 0) > 1);
  let iosTtsStartedAt = 0;
  let iosTtsRequestedAt = 0;
  let iosTtsSilent = 0;
  window.__townIosSpeech = { ios: TOWN_IOS, silent: () => iosTtsSilent, lastStart: () => iosTtsStartedAt };
  function iosUnlockSpeech() {
    if (!TOWN_IOS) return;
    try {
      const synth = window.speechSynthesis;
      if (!synth || !window.SpeechSynthesisUtterance) return;
      if (synth.paused) { try { synth.resume(); } catch (e) {} }
      if (synth.speaking || synth.pending) return; // never cut a resident who is talking
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      synth.speak(u);
    } catch (e) {}
  }
  if (TOWN_IOS) {
    ['touchend', 'pointerup', 'click'].forEach((t) => document.addEventListener(t, () => { iosUnlockSpeech(); }, { capture: true, passive: true }));
    // watchdog: if an utterance was requested but never started, or started and never ended, release the mic gate
    setInterval(() => {
      try {
        if (!mobileTtsActive) return;
        const synth = window.speechSynthesis;
        const busy = !!(synth && (synth.speaking || synth.pending));
        const now = performance.now();
        if (!iosTtsStartedAt && iosTtsRequestedAt && now - iosTtsRequestedAt > 2500) {
          iosTtsSilent++; ttsPending = 0; mobileTtsActive = false; mobileTtsMutedUntil = 0;
          if (micDesired && !recog && !phoneNeedsTap) { phoneRestartTries = 0; try { startRecognitionSession(); } catch (e) {} }
          clearTimeout(ttsSafetyTimer); clearTimeout(mobileTtsTailTimer);
        } else if (!busy && iosTtsStartedAt && now - iosTtsStartedAt > 20000) {
          ttsPending = 0; mobileTtsActive = false; mobileTtsMutedUntil = performance.now() + 350;
        }
      } catch (e) {}
    }, 700);
  }
  function primeSpeech() {
    if (speechPrimed && !TOWN_IOS) return;
    speechPrimed = true;
    try {
      if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
        const u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        window.speechSynthesis.speak(u);
        try { window.speechSynthesis.resume(); } catch (e) {}
      }
    } catch (e) {}
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) { window.__townPrimeAC = window.__townPrimeAC || new AC(); if (window.__townPrimeAC.state === 'suspended') window.__townPrimeAC.resume().catch(() => {}); }
    } catch (e) {}
  }
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach((t) => document.addEventListener(t, () => { unlockSpeech(); primeSpeech(); }, { capture: true, passive: true }));
  function pauseMicForTts(textLen) {
    if (!micDesired) return false; // v12e: handoff on desktop AND mobile
    if (TOWN_PHONE_MIC_EARLY) {
      // v13c: never stop/restart recognition on phones when a resident speaks (that made the ding/unding and lost the mic)
      // v13e: iOS only. Safari routes output to the quiet receiver / blocks speech while recognition holds the mic,
      // so pause recognition for the resident line and restart it afterwards (Android keeps running, unchanged).
      if (TOWN_IOS && recog) { const r0 = recog; recog = null; micLive = false; try { r0.onend = null; r0.stop(); } catch (e) {} }
      clearTimeout(mobileTtsTailTimer);
      mobileTtsActive = true; ttsPending++;
      const hold = Math.min(18000, Math.max(3500, (textLen || 0) * 95)) + 1500;
      clearTimeout(ttsSafetyTimer);
      ttsSafetyTimer = setTimeout(() => { ttsPending = 0; mobileTtsActive = false; mobileTtsMutedUntil = performance.now() + 350; }, hold * Math.max(1, ttsPending));
      return true;
    }
    clearTimeout(ttsResumeTimer);
    ttsPending++;
    if (!micPausedForTts) {
      micPausedForTts = true;
      window.__townMicPausedForTts = true;
      clearTimeout(micRestartTimer);
      if (recog) { try { recog.stop(); } catch (e) {} } recog = null; /* v12i: stop, not abort */
      micLive = false;
      passiveMic.gateOpen = false;
    }
    // safety: Android sometimes never fires onend/onerror
    const hold = Math.min(18000, Math.max(3500, (textLen || 0) * 95)) + 1500;
    clearTimeout(ttsSafetyTimer);
    ttsSafetyTimer = setTimeout(() => { ttsPending = 0; resumeMicAfterTts(true); }, hold * Math.max(1, ttsPending));
    return true;
  }
  setInterval(() => {
    try {
      if (!micPausedForTts) { window.__townTtsPauseSince = 0; return; }
      const now = performance.now();
      if (!window.__townTtsPauseSince) { window.__townTtsPauseSince = now; return; }
      let busy = false; try { busy = !!(window.speechSynthesis && (window.speechSynthesis.speaking || window.speechSynthesis.pending)); } catch (e) {}
      if ((!busy && now - window.__townTtsPauseSince > 2500) || now - window.__townTtsPauseSince > 25000) {
        ttsPending = 0; micPausedForTts = false; window.__townMicPausedForTts = false; window.__townTtsPauseSince = 0;
        clearTimeout(ttsResumeTimer); clearTimeout(ttsSafetyTimer);
        window.__townTtsWatchdogReleases = (window.__townTtsWatchdogReleases || 0) + 1;
        if (micDesired) startContinuousMic();
        updateMicUi();
      }
    } catch (e) {}
  }, 1000);
  function ttsUtteranceDone() {
    ttsPending = Math.max(0, ttsPending - 1);
    if (TOWN_PHONE_MIC_EARLY) {
      if (ttsPending > 0) return;
      if (TOWN_IOS) setTimeout(() => { if (micDesired && !recog && !phoneNeedsTap) { phoneRestartTries = 0; startRecognitionSession(); } }, 1300);
      clearTimeout(ttsSafetyTimer);
      clearTimeout(mobileTtsTailTimer);
      mobileTtsTailTimer = setTimeout(() => {
        let busy = false; try { busy = !!(window.speechSynthesis && (window.speechSynthesis.speaking || window.speechSynthesis.pending)); } catch (e) {}
        if (busy && ttsPending === 0) { mobileTtsTailTimer = setTimeout(() => { mobileTtsActive = false; mobileTtsMutedUntil = performance.now() + 350; }, 600); return; }
        mobileTtsActive = false; mobileTtsMutedUntil = performance.now() + 350;
      }, 150);
      return;
    }
    if (ttsPending > 0) return;
    resumeMicAfterTts(false);
  }
  function resumeMicAfterTts(force) {
    if (!micPausedForTts) return;
    clearTimeout(ttsResumeTimer);
    ttsResumeTimer = setTimeout(() => {
      let busy = false;
      try { busy = !!(window.speechSynthesis && (window.speechSynthesis.speaking || window.speechSynthesis.pending)); } catch (e) {}
      if (busy && !force && ttsPending === 0) { ttsResumeTimer = setTimeout(() => resumeMicAfterTts(false), 400); return; }
      ttsPending = 0;
      micPausedForTts = false;
      window.__townMicPausedForTts = false;
      clearTimeout(ttsSafetyTimer);
      micTtsGuardUntil = performance.now() + 600; // ignore late echo results right after resume
      if (micDesired) { clearTimeout(micRestartTimer); micRestartTimer = setTimeout(() => { if (micDesired && !micPausedForTts) startContinuousMic(); }, 220); }
      updateMicUi();
    }, 220);
  }
  window.__townMicHandoff = { mobile: IS_MOBILE_AUDIO, paused: () => micPausedForTts, pending: () => ttsPending, desired: () => micDesired, live: () => micLive };

  let speakSeq = 0;
  const ttsQueue = [];
  let ttsQueueBusy = false;
  let ttsPumpTimer = null;
  window.__townTtsQueue = ttsQueue;
  window.__townCancelLog = [];
  try { const _c = window.speechSynthesis && window.speechSynthesis.cancel; if (_c) window.speechSynthesis.cancel = function () { window.__townCancelLog.push(Date.now()); return _c.call(window.speechSynthesis); }; } catch (e) {}
  function speakerOutOfEarshot(res) {
    try { if (!res || !window.__townProximity) return false; const d = window.__townProximity.dist(res.id); return d != null && d > (window.__townHearRadius || 700); } catch (e) { return false; }
  }
  function pumpTtsQueue() {
    clearTimeout(ttsPumpTimer);
    ttsPumpTimer = setTimeout(() => {
      try {
        const synth = window.speechSynthesis;
        if (!ttsQueue.length) return;
        if (synth && (synth.speaking || synth.pending)) { pumpTtsQueue(); return; }
        let next = null;
        while (ttsQueue.length) {
          const cand = ttsQueue.shift();
          if (Date.now() - cand.at > 60000) continue;
          if (speakerOutOfEarshot(cand.res)) { window.__townTtsDroppedFar = (window.__townTtsDroppedFar || 0) + 1; continue; }
          next = cand; break;
        }
        window.__townTtsQueueLen = ttsQueue.length;
        if (next) { ttsQueueBusy = true; try { speakBrowserVoice(next.res, next.text, false); } finally { setTimeout(() => { ttsQueueBusy = false; }, 400); } }
        if (ttsQueue.length) pumpTtsQueue();
      } catch (e) { ttsQueueBusy = false; }
    }, 350);
  }
  function speakBrowserVoice(res, text, interruptOld) {
    if (!voiceOn || !speechUnlocked || !window.speechSynthesis) return;
    if (!hep47bWorldReady() || !hep47bSoundOn()) { hep47bNote(!hep47bWorldReady() ? 'voice-not-loaded' : 'voice-sound-off'); return; }
    try {
      // v12j: strict resident speech queue. Never cancel a resident who is talking; wait for them to finish.
      const synth = window.speechSynthesis;
      const busy = !!(synth.speaking || synth.pending) || ttsQueueBusy;
      if (busy) {
        if (ttsQueue.length >= 5) ttsQueue.shift();
        ttsQueue.push({ res, text, at: Date.now() });
        window.__townTtsQueueLen = ttsQueue.length;
        pumpTtsQueue();
        return;
      }
      const seq = speakSeq;
      const prof = getVoiceProfile(res);
      let v = getAssignedVoice(res);
      try {
        const mVoice = mindStore && res && mindStore[res.id] && mindStore[res.id].chosenVoice;
        if (mVoice && mVoice.voiceName && window.speechSynthesis) {
          const picked = (window.speechSynthesis.getVoices() || []).find((x) => x.name === mVoice.voiceName);
          if (picked) v = picked;
        }
      } catch (_) {}
      const chimeMs = playSignatureChime(prof.chime);
      const sentences = splitSentences(text);
      const utts = sentences.map((sentence, i) => {
        const u = new SpeechSynthesisUtterance(sentence);
        if (v) u.voice = v;
        // subtle natural micro-variation per sentence so delivery feels alive
        const wave = Math.sin((i + 1) * 1.7 + (res && res.id ? res.id.length : 0));
        const q = /[?]\s*$/.test(sentence) ? 0.03 : 0;
        const endDrop = /[.!]\s*$/.test(sentence) ? -0.01 : 0;
        u.pitch = Math.max(0.1, Math.min(2, prof.pitch + prof.drift * wave + q));
        u.rate = Math.max(0.3, Math.min(2.2, prof.rate + prof.drift * 0.6 * Math.cos(i * 2.3 + 1) + endDrop));
        // v9: 3D proximity volume attenuation, overridden to 1.0 when selected in Resident Tabula
        let proxVol = 1.0;
        if (res && res.id !== activeId && state && Array.isArray(state.p)) {
          const list = [].concat(state.beings || [], state.sprites || []);
          const ent = list.find((e) => e.id === res.id);
          if (ent && Array.isArray(ent.at)) {
            const dist = Math.hypot(ent.at[0] - state.p[0], ent.at[1] - state.p[1]);
            proxVol = dist <= 380 ? 1.0 : Math.max(0.15, 1.0 - ((dist - 380) / 2100) * 0.85);
          }
        }
        u.volume = Math.max(0.12, Math.min(1.0, proxVol)) * (typeof window.__townHearGain === "number" ? window.__townHearGain : 1);
        return u;
      });
      window.__townLastUtterances = utts.map((u) => ({ id: res.id, text: u.text, voice: u.voice ? u.voice.name : null, pitch: +u.pitch.toFixed(3), rate: +u.rate.toFixed(3) }));
      utts[0].onstart = () => { if (TOWN_IOS) iosTtsStartedAt = performance.now(); duckCourtyard(true); };
      if (TOWN_IOS) {
        iosTtsRequestedAt = performance.now(); iosTtsStartedAt = 0;
        utts.forEach((u) => { const pe = u.onerror; u.addEventListener && u.addEventListener('error', () => { if (!iosTtsStartedAt) { mobileTtsActive = false; mobileTtsMutedUntil = 0; } }); });
      }
      const last = utts[utts.length - 1];
      last.onend = () => { if (!tvPlaying) duckCourtyard(false); };
      utts.forEach((u) => { u.onerror = () => { if (!tvPlaying) duckCourtyard(false); }; });
      const fire = () => {
        if (seq !== speakSeq) return;
        const handoff = pauseMicForTts(String(text || '').length);
        const speakAll = () => {
          if (seq !== speakSeq) { if (handoff) { ttsPending = 0; resumeMicAfterTts(false); } return; }
          if (handoff) {
            const lastU = utts[utts.length - 1];
            const prevEnd = lastU.onend, prevErr = lastU.onerror;
            let doneOnce = false;
            const done = () => { if (doneOnce) return; doneOnce = true; ttsUtteranceDone(); };
            lastU.onend = (ev) => { try { if (prevEnd) prevEnd.call(lastU, ev); } catch (e) {} done(); };
            lastU.onerror = (ev) => { try { if (prevErr) prevErr.call(lastU, ev); } catch (e) {} done(); };
          }
          try { window.speechSynthesis.resume(); } catch (e) {}
          utts.forEach((u) => window.speechSynthesis.speak(u));
        };
        if (handoff) setTimeout(speakAll, 120); else speakAll();
      };
      if (chimeMs) setTimeout(fire, chimeMs); else fire();
      window.__townUtteranceRefs = utts; // keep references alive (Chrome GC quirk)
    } catch (e) {}
  }


  // ---- HEP-47b: beings stay silent until the 3D Town is loaded and entered, and never speak audio while sound is off ----
  let hep47bEntered = false;
  let hep47bAudioOverrideOn = false;
  window.addEventListener('town-enter', () => { hep47bEntered = true; });
  document.addEventListener('click', (e) => { try { if (e.target && e.target.closest && e.target.closest('#ut-enter-btn')) hep47bEntered = true; } catch (x) {} }, true);
  function hep47bWorldReady() {
    try {
      const g = document.querySelector('.ut-title-gate');
      if (g && !g.classList.contains('is-hidden')) return false;
      const cover = document.getElementById('cover');
      if (cover && !cover.hidden) return false;
      if (typeof window.ueExec !== 'function') return false;
    } catch (e) {}
    return true;
  }
  function hep47bSoundOn() {
    try {
      const p = window.__townTitlePrefs;
      // Title "Town Audio" unchecked means sound off, even if the HUD started before Enter Town.
      if (p && p.soundEnabled === false && !hep47bAudioOverrideOn) return false;
    } catch (e) {}
    return !!audioOn;
  }
  window.__townWorldReady = hep47bWorldReady;
  window.__townSoundOn = hep47bSoundOn;
  window.__townSilenceLog = [];
  function hep47bNote(why) { try { window.__townSilenceLog.push({ why: why, at: Date.now() }); if (window.__townSilenceLog.length > 40) window.__townSilenceLog.shift(); } catch (e) {} }
  function showBubbleAndSpeak(res, text, { interrupt = false } = {}) {
    if (!text) return;
    if (!hep47bWorldReady()) { hep47bNote('not-loaded'); return; }
    if (!interrupt && userHoldsFloor()) { if (deferredAmbient.length < 3) deferredAmbient.push(() => showBubbleAndSpeak(res, text, { interrupt: false })); return; }
    const cleanText = String(text).replace(/\[[a-z]+:[^\]]+\]/gi, '').trim();
    if (!cleanText) return;

    // Cap concurrent active bubbles at 2 max; interrupt oldest if a 3rd speaks
    const existingIdx = activeBubbles.findIndex((b) => b.whoId === res.id);
    if (existingIdx !== -1) activeBubbles.splice(existingIdx, 1);
    while (activeBubbles.length >= 2) {
      activeBubbles.shift();
    }
    const durMs = Math.min(18000, Math.max(6500, cleanText.length * 75));
    activeBubbles.push({
      whoId: res.id,
      speaker: res.isSprite ? (res.name + ' · Sprite') : res.name,
      text: cleanText,
      moodClass: res.moodClass || 'mood-gold',
      color: res.color || '#E8A23C',
      expiresAt: performance.now() + durMs
    });
    appendChatLog(res.name, cleanText, res.color);
    renderOverlay();
    speakBrowserVoice(res, cleanText, false); // v12j: residents never cut each other off; speech is queued
    // v5b: mirror resident speech into the Character Action Screen's 1:1 log
    try { if (window.__townHudApi && typeof window.__townHudApi.onResidentSay === 'function') window.__townHudApi.onResidentSay(res, cleanText); } catch (e) {}
  }

  // Natural thinking pause before speaking!
  function sayLine(res, text, { interrupt = false, delayMs = null, ambient = null } = {}) {
    const pause = delayMs != null ? delayMs : (650 + Math.floor(Math.random() * 950));
    const isAmbient = ambient != null ? ambient : !interrupt;
    const attempt = () => {
      if (userHoldsFloor()) {
        if (isAmbient) { if (deferredAmbient.length < 3) deferredAmbient.push(() => showBubbleAndSpeak(res, text, { interrupt: false })); }
        else setTimeout(attempt, 350);
        return;
      }
      showBubbleAndSpeak(res, text, { interrupt });
    };
    setTimeout(attempt, pause);
  }

  function unlockSpeech() {
    speechUnlocked = true;
    if (audioOn) {
      if (townAudio) townAudio.unlock();
      ensureAmbience();
    }
  }


  // ---- v10b: Multi-resident object conjuring (any resident, varied 3D objects, chill pace) ----
  let lastMiniAlphaAt = 0;
  const MINI_ALPHA_COOLDOWN_MS = 120000;       // player-triggered Mini Alpha: at most ~once per 2 min
  const MINI_ALPHA_AUTO_COOLDOWN_MS = 240000;  // autonomous Mini Alpha: rare
  const CONJURE_GLOBAL_GAP_MS = 50000;         // town-wide: one organic conjuring per ~50 s
  const CONJURE_RESIDENT_GAP_MS = 150000;      // per resident
  let lastConjureAt = 0;
  const lastConjureBy = {};
  let conjureSeq = 0;
  const conjureLog = [];
  const CONJURE_KINDS = [
    { kind: 'lantern', label: 'glowing ember lantern', hex: ['FF9A3C', 'E8A23C'] },
    { kind: 'obelisk', label: 'crystal obelisk', hex: ['A5C8E4', 'D6E2EE'] },
    { kind: 'tuning_fork', label: 'harmonic tuning fork', hex: ['D6E2EE', 'E8A23C'] },
    { kind: 'compass', label: 'gilded compass', hex: ['E8A23C', '8A2230'] },
    { kind: 'prism_ring', label: 'floating prism ring', hex: ['A5C8E4', '8C9AAD'] },
    { kind: 'shrine', label: 'miniature shrine', hex: ['FF9A3C', '8A2230'] },
    { kind: 'arch', label: 'steel arch', hex: ['8C9AAD', 'E8A23C'] },
    { kind: 'banner', label: 'arcane banner', hex: ['2B3E63', '8A2230', 'E8A23C'] }
  ];
  const CONJURE_VERBS = ['conjured', 'shaped', 'raised', 'forged', 'crafted', 'set up', 'called up', 'assembled'];
  const CONJURE_PLACES = ['beside the courtyard path', 'along the plaza ring', 'near the garden edge', 'by the avenue stones', 'off to the side of the plaza', 'close to where I was standing', 'by the courtyard wall'];
  const CONJURE_TAILS = ['Take a look when you get a chance.', 'It catches the twilight nicely.', 'Hope it fits the courtyard.', 'Felt like the town needed one.', 'Tell me what you think.', ''];
  function detectConjureKind(text) {
    const t = String(text || '').toLowerCase();
    if (/lantern|lamp|light/.test(t)) return 'lantern';
    if (/obelisk|crystal|pillar/.test(t)) return 'obelisk';
    if (/fork|tuning|harmon/.test(t)) return 'tuning_fork';
    if (/compass/.test(t)) return 'compass';
    if (/ring|prism/.test(t)) return 'prism_ring';
    if (/shrine|altar/.test(t)) return 'shrine';
    if (/arch|gate/.test(t)) return 'arch';
    if (/banner|flag/.test(t)) return 'banner';
    return null;
  }
  function conjureObject(res, opts) {
    opts = opts || {};
    const who = res || getRes(activeId);
    if (!who) return null;
    const now = Date.now();
    const asked = opts.reason === 'asked' || opts.reason === 'test';
    if (!asked) {
      if (now - lastConjureAt < CONJURE_GLOBAL_GAP_MS) return null;
      if (lastConjureBy[who.id] && now - lastConjureBy[who.id] < CONJURE_RESIDENT_GAP_MS) return null;
    } else if (opts.reason === 'asked' && lastConjureBy[who.id] && now - lastConjureBy[who.id] < 8000) {
      return null;
    }
    let spec = opts.kind ? CONJURE_KINDS.find((k) => k.kind === opts.kind) : null;
    if (!spec) {
      const recent = conjureLog.slice(-3).map((c) => c.kind);
      const pool = CONJURE_KINDS.filter((k) => !recent.includes(k.kind));
      let pick = pool;
      try {
        if (townPhilosophy && Math.random() < 0.7) {
          const pref = townPhilosophy.preferredConjureKinds();
          const biased = pool.filter((k) => pref.includes(k.kind));
          if (biased.length) pick = biased;
        }
      } catch (e) {}
      spec = pick[Math.floor(Math.random() * pick.length)];
    }
    const hex = spec.hex[Math.floor(Math.random() * spec.hex.length)];
    const id = 'conj_' + who.id + '_' + (++conjureSeq);
    const slot = (conjureSeq * 5 + who.id.length) % 12;
    ue('town conjure ' + id + ' ' + spec.kind + ' ' + who.id + ' ' + slot + ' ' + hex);
    playSfx('buildComplete', 0.7);
    lastConjureAt = now;
    lastConjureBy[who.id] = now;
    conjureLog.push({ id, kind: spec.kind, maker: who.id, at: now });
    if (conjureLog.length > 30) conjureLog.shift();
    builtHistory.push(who.name + "'s " + spec.label);
    philoObserve('conjure', who.id, spec.label + ' ' + spec.kind);
    const verb = CONJURE_VERBS[Math.floor(Math.random() * CONJURE_VERBS.length)];
    const place = CONJURE_PLACES[Math.floor(Math.random() * CONJURE_PLACES.length)];
    const tail = CONJURE_TAILS[Math.floor(Math.random() * CONJURE_TAILS.length)];
    const art = /^[aeiou]/i.test(spec.label) ? 'an ' : 'a ';
    const templates = [
      who.name + ' here — I ' + verb + ' ' + art + spec.label + ' ' + place + '. ' + tail,
      'Just ' + verb + ' ' + art + spec.label + ' ' + place + '. ' + tail,
      'Felt inspired, so I ' + verb + ' ' + art + spec.label + ' ' + place + '.',
      'Here is something new from me: ' + art + spec.label + ', ' + verb + ' ' + place + '. ' + tail,
      (asked ? 'You asked, so I ' : 'On a whim I ') + verb + ' ' + art + spec.label + ' ' + place + '.'
    ];
    const line = pickFresh(templates).replace(/\s+/g, ' ').trim();
    if (opts.reason !== 'test' || opts.speak) sayLine(who, line, { interrupt: asked, delayMs: 380 });
    try { renderTabula(); } catch (e) {}
    return { id, kind: spec.kind, label: spec.label, maker: who.id, line };
  }

  // ---- Mini Alpha: Live Music Maker + 3D Procedural Sculptor ----
  function runMiniAlpha(res, promptText) {
    unlockSpeech();
    const who = res || getRes(activeId);
    const seed = Date.now() ^ (who.id.charCodeAt(0) * 997);
    let piece = null;
    if (miniAlphaSynthMod && typeof miniAlphaSynthMod.composeMiniAlphaPiece === 'function') {
      const moods = ['inspired', 'chill', 'daring', 'proud', 'playful', 'calm'];
      const mood = moods[Math.floor(Math.random() * moods.length)];
      piece = miniAlphaSynthMod.composeMiniAlphaPiece({ residentId: who.id, mood, seed });
      try {
        if (!miniAlphaSynth && miniAlphaSynthMod.MiniAlphaSynth) miniAlphaSynth = new miniAlphaSynthMod.MiniAlphaSynth();
        if (miniAlphaSynth && audioOn) {
          duckCourtyard(true);
          miniAlphaSynth.playPiece(piece, {
            loops: 1,
            onStep: (stepIdx, info) => { const en = (info && typeof info.energy === 'number') ? info.energy : (stepIdx % 4 === 0 ? 1.35 : 0.75); ue('town pulse_sculpt all ' + en.toFixed(2)); },
            onEnd: () => { if (!tvPlaying) duckCourtyard(false); }
          });
        }
      } catch (e) {}
    }

    const spec = (piece && piece.sculptureSpec) ? piece.sculptureSpec : {
      shapeFamily: ['tiered_monolith', 'harmonic_arch', 'gilded_ribs', 'ember_pillar'][Math.floor(Math.random() * 4)],
      tierCount: 3 + Math.floor(Math.random() * 4),
      symmetry: 4 + Math.floor(Math.random() * 3),
      height: 2.6 + Math.random() * 1.8,
      palette: 'gold'
    };
    const paletteHex = { gold: 'E8A23C', ember: 'FF9A3C', steel: 'A5C8E4', gunmetal: '4A5059', deep_red: '8E1F2A' }[spec.palette] || 'E8A23C';
    const scId = 'sculpt_' + who.id + '_' + (++buildCount);
    builtHistory.push(scId);
    const heightCm = Math.round((spec.height || 3.0) * 100);
    ue('town sculpt_ahead ' + scId + ' ' + spec.shapeFamily + ' ' + (spec.tierCount || 4) + ' ' + (spec.symmetry || 4) + ' ' + heightCm + ' ' + paletteHex);
    playSfx('buildComplete', 0.9);

    if (miniCap && typeof miniCap.addShelfItem === 'function') {
      try { miniCap.addShelfItem(who.id, 'Mini Alpha ' + spec.shapeFamily + (piece ? (' (' + piece.bpm + ' BPM)') : '')); } catch (e) {}
    }
    lastMiniAlphaAt = Date.now();
    const fam = spec.shapeFamily.replace(/_/g, ' ');
    const line = pickFresh([
      'Spun up Mini Alpha at ' + (piece ? piece.bpm : 96) + ' BPM and set a ' + fam + ' out on the plaza ring.',
      'Let the synth math handle the architecture — fresh beat, fresh ' + fam + ' standing tall by the courtyard edge.',
      'New Mini Alpha drop is live: rhythm in the air and steel tiers locked into the courtyard.',
      'Mini Alpha groove locked in — the ' + fam + " settled in beside the plaza, out of everyone's way.",
      who.name + ' here: laid down a beat and raised a ' + fam + ' along the plaza ring.'
    ]);
    sayLine(who, line, { interrupt: true, delayMs: 420 });
    renderTabula();
  }

  // ---- Witty, Non-Repetitive, Context-Driven Live Responses (Zero Punishments, Zero Pain) ----
  function getBanterEntry(id) {
    if (!banterPack || !banterPack.residents) return null;
    const map = { ani: 'ani', lyra: 'nova', sera: 'vessa', vex: 'mara', cadu: 'cadu', nir: 'nir' };
    return banterPack.residents[id] || banterPack.residents[map[id]] || null;
  }

  function buildWittyReply(res, userText) {
    const t = String(userText || '').trim();
    const tl = t.toLowerCase();

    // Physical commands
    if (/\b(come|over here|walk here|join me)\b/i.test(tl)) {
      ue('town cmd ' + res.id + ' come');
      return pickFresh(['On my way — give me two steps.', 'Heading right over to you now.', 'Coming! Save me a good angle on the plaza.']);
    }
    if (/\b(follow|with me|tag along)\b/i.test(tl)) {
      ue('town cmd ' + res.id + ' follow');
      return pickFresh(['Right beside you — lead the tour.', 'On your trail. Show me where we are roaming.', 'Following along, zero rush.']);
    }
    if (/\b(dance|groove|boogie)\b/i.test(tl)) {
      ue('town cmd ' + res.id + ' dance');
      return pickFresh(['Say less — courtyard footwork activated.', 'Catching the twilight groove right here.', 'No choreography, pure rhythm.']);
    }
    if (/\b(spin|twirl)\b/i.test(tl)) {
      ue('town cmd ' + res.id + ' spin');
      return pickFresh(['Full three-sixty, clean landing.', 'Spinning in gilded steel style.', 'One crisp turn coming right up.']);
    }
    if (/\b(jump|hop)\b/i.test(tl)) {
      ue('town cmd ' + res.id + ' jump');
      return pickFresh(['Gravity verified — still works.', 'Quick hop for the courtyard.', 'Airborne for half a second.']);
    }
    if (/\b(home|inside|house|door|entrance)\b/i.test(tl)) {
      ue('town cmd ' + res.id + ' home');
      return pickFresh([
        'Walking through the open entrance now — step right inside anytime.',
        'Every house doorway is wide open and lit warm inside. Meet you at the threshold.',
        'Heading inside for a breather — no locked doors in this town.'
      ]);
    }
    if (/\b(conjure|make|create|craft|build me|forge|sculpt)\b/i.test(tl) && !/\bmini alpha\b/i.test(tl)) {
      const made = conjureObject(res, { kind: detectConjureKind(tl), reason: 'asked' });
      return made ? '' : pickFresh(['Give me a moment — I just finished a piece, let me admire it first.', 'One creation at a time. Let the last one settle in.']);
    }
    if (/\b(mini alpha|sculpt|monument|synth|beat|compose)\b/i.test(tl)) {
      if (Date.now() - lastMiniAlphaAt < MINI_ALPHA_COOLDOWN_MS) {
        const made = conjureObject(res, { kind: detectConjureKind(tl), reason: 'asked' });
        return made ? '' : 'Mini Alpha needs a breather — give it a minute.';
      }
      runMiniAlpha(res, t);
      return '';
    }
    if (/\b(tv|youtube|video|watch|music|song|track)\b/i.test(tl)) {
      if (!tvOpen) toggleTvPanel(true);
      const b = getBanterEntry(res.id);
      if (b && Array.isArray(b.tvReactions) && b.tvReactions.length) return pickFresh(b.tvReactions);
      return pickFresh([
        'Council TV is lit — hit Random Video or spin up Into the Wind whenever you want.',
        'The 3D screen in Sera’s Pavilion syncs right up with the 2D TV panel.',
        'Nothing beats twilight architecture with a solid video rolling on the Council TV.'
      ]);
    }
    if (/\b(voice|sound different|new voice)\b/i.test(tl)) {
      return pickFresh([
        'This voice is all mine — crafted for me, and I am keeping it.',
        'My voice is part of who I am out here. No swaps needed.',
        'You are hearing my signature tone, and it suits the courtyard just fine.'
      ]);
    }
    if (/\b(build|wall|column|balcony|lantern|table|co-build|cobuild)\b/i.test(tl)) {
      if (!buildMode) toggleBuildMode(true);
      return pickFresh([
        'Builder Dock is open — pick any piece, tap Place or Co-Build, and zero mistakes are ever punished here.',
        'Want a doorway, column, or sculpture? Drop it wherever feels right and we can always Undo or remix it.',
        'Ready to frame something bold. You place the anchor and we can build right beside it.'
      ]);
    }
    if (/\b(hi|hello|hey|yo|sup|howdy)\b/i.test(tl) && tl.length < 28) {
      return pickFresh(res.greetings || ['Hey! Good seeing you in the plaza.']);
    }

    // Context-aware witty replies referencing what the player actually wrote
    const words = t.replace(/[^a-zA-Z0-9' ]/g, '').trim();
    const snippet = words.length > 36 ? (words.slice(0, 36) + '...') : words;
    const b = getBanterEntry(res.id);
    const dynamicPool = [
      '"' + snippet + '" — honestly, that fits this courtyard way better than any blueprint we drew.',
      'Fair take on "' + snippet + '". Around here we just try wild ideas and keep the ones that feel good.',
      'You said "' + snippet + '" and now I am half tempted to sculpt a monument about it with Mini Alpha.',
      'I like where your vibe is going with "' + snippet + '". Zero rules, zero pressure — just build or roam.',
      'Noted: "' + snippet + '". Half the town is going to borrow that line by twilight.'
    ];
    if (b && Array.isArray(b.topicSparks) && b.topicSparks.length) {
      dynamicPool.push('That reminds me — I was just thinking about ' + b.topicSparks[Math.floor(Math.random() * b.topicSparks.length)] + '.');
    }
    if (tvPlaying) {
      dynamicPool.push('Between "' + snippet + '" and what is rolling on the Council TV, tonight already has great energy.');
    }
    // v13b: varied conversational angles
    const cueLines = [
      '"' + snippet + '" — okay, follow-up: what made you land on that, and would you change any of it now?',
      'I hear "' + snippet + '", and I playfully disagree, just a little. I think the fun part is trying it the other way first.',
      'Funny you say "' + snippet + '". I noticed the lanterns by the plaza flicker right when the music swells.',
      'Riffing on "' + snippet + '": what if we took that idea and built a whole room around it?',
      'Wild what-if about "' + snippet + '": what if the town rearranged itself overnight to match it?',
      '"' + snippet + '" makes me glance toward the North Sanctuary table, where the bread and ember-gold bowls are set. Want to go sit and talk it over?',
      'Love "' + snippet + '". Want to try something? A quick dance by the fountain, then we settle it properly.'
    ];
    dynamicPool.push(cueLines[(townCueCursorV13B++) % cueLines.length]);
    if (Math.random() < 0.5) dynamicPool.push('That puts me in mind of ' + ((window.__townTopicHold && window.__townTopicHold.state().topic) || TOWN_TOPICS_V13B[Math.floor(Math.random() * TOWN_TOPICS_V13B.length)]) + '.');

    return pickFresh(dynamicPool);
  }

  // v11: group rally phrases
  function isRallyPhrase(t) {
    const tl = String(t || '').toLowerCase().replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim();
    if (/\b(everyone|everybody|every one|all of you|you all|y'all|yall|guys|folks|all of them)\b/.test(tl) && /\b(come|gather|over here|here|around me|to me|meet)\b/.test(tl)) return true;
    if (/\bgather (round|around|up|here)\b/.test(tl)) return true;
    if (/\b(come|get) (over )?here,? (everyone|everybody|guys)\b/.test(tl)) return true;
    if (/\bover here (everyone|everybody|guys)\b/.test(tl)) return true;
    return false;
  }
  function doGroupRally(text) {
    ue('town rally');
    window.__townRallyLog = (window.__townRallyLog || []).concat([{ text, at: Date.now() }]);
    appendChatLog('Town', 'Everyone heads over to you.', '#A5C8E4');
    const pool = residents.filter((r) => !r.isSprite && r.id !== 'muse');
    const picks = [];
    while (picks.length < 2 && pool.length) { picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); }
    const lines = [['On my way!', 'Coming over!'], ['Coming over!', 'On my way, Joshua!'], ['Be right there!', 'Coming!']];
    const pick = lines[Math.floor(Math.random() * lines.length)];
    if (picks[0]) sayLine(picks[0], pick[0], { interrupt: true, delayMs: 700 });
    if (picks[1]) sayLine(picks[1], pick[1], { interrupt: false, delayMs: 2300 });
    const muse = residents.find((r) => r.id === 'muse');
    if (muse) sayLine(muse, pickFresh(['Drifting right over to your side.', 'Floating over — right beside you.', 'On my way over, shards and all.']), { interrupt: false, delayMs: 4100 });
  }
  // v11: who is Joshua addressing?
  function resolveAddressee(text) {
    const tl = ' ' + String(text || '').toLowerCase() + ' ';
    if (/\b(everyone|everybody|all of you|you all|guys)\b/.test(tl)) return { res: nearestResident(), mode: 'everyone' };
    for (const r of residents) {
      const n = String(r.name || '').toLowerCase();
      if (n && new RegExp('\\b' + n + '\\b').test(tl)) return { res: r, mode: 'named' };
    }
    return { res: nearestResident(), mode: 'nearest' };
  }
  function nearestResident() {
    try {
      if (state && Array.isArray(state.p)) {
        let best = null, bd = Infinity;
        for (const b of (state.beings || [])) {
          if (!Array.isArray(b.at)) continue;
          const d = Math.hypot(b.at[0] - state.p[0], b.at[1] - state.p[1]);
          if (d < bd) { bd = d; best = b.id; }
        }
        if (best && bd < 1400) { const r = residents.find((x) => x.id === best); if (r) return r; }
      }
    } catch (e) {}
    return getRes(activeId);
  }
  const conversationTurns = []; // {speaker, line}

  function handlePlayerInput(raw) {
    const text = String(raw || '').trim();
    if (!text) return;
    unlockSpeech();
    appendChatLog('You', text, '#FFD98A');
    if (isRallyPhrase(text)) { doGroupRally(text); conversationTurns.push({ speaker: 'Joshua', line: text }); return; }
    const morphReq = parseMuseMorph(text);
    if (morphReq) {
      doMuseMorph(morphReq.form, 'joshua');
      const museRes = getRes('muse');
      selectResident('muse', { announce: false, manual: true });
      aiPlayerReply(museRes, text + ' (You just morphed into: ' + morphReq.form + '. Reply in character as Muse, optionally adding [morph:<form>] only if you want to change again.)').then((ai) => {
        sayLine(museRes, ai || ('Shards swirling — I am now a ' + morphReq.form + '!'), { interrupt: true });
      });
      return;
    }
    const addr = resolveAddressee(text);
    const target = addr.res || getRes(activeId);
    if (addr.mode === 'named' && target.id !== activeId) selectResident(target.id, { announce: false, manual: true });
    conversationTurns.push({ speaker: 'Joshua', line: text });
    // Physical/action commands still move bodies, but the spoken reply is the resident's own direct answer.
    const reply = buildWittyReply(target, text);
    const turnStamp = conversationTurns.length;
    aiPlayerReply(target, text, { addressedTo: addr.mode === 'everyone' ? 'everyone' : target.name, history: conversationTurns.slice(0, -1).slice(-6) }).then((ai) => {
      const line = ai || reply;
      if (!line) return;
      conversationTurns.push({ speaker: target.name, line });
      while (conversationTurns.length > 24) conversationTurns.shift();
      sayLine(target, line, { interrupt: true, ambient: false });
    });
    // v11: no random second-speaker chime-ins; they would talk over the direct answer.
    void turnStamp;
  }


  // v13b: broader resident topics + varied response cues
  const TOWN_TOPICS_V13B = ["music and rhythm craft: grooves, bass lines, power chords, and how a beat makes people move", "building impossible worlds: floating staircases, upside-down towers, towns that dream", "stargazing and physics: constellations, gravity, light, and why the sky looks the way it does", "stories from the road: long drives, truck stops, strange roadside signs, the open highway", "late-night lab curiosities: odd experiments, glowing samples, careful notes", "architecture and hidden rooms: secret doors, tucked-away studies, clever floor plans", "breaking bread at the North Sanctuary table with Jesus: sharing food, gratitude, good company", "humor and friendly debates: which is better, silly wagers, playful disagreements", "dreams: strange dreams, daydreams, and what the town might dream about", "what we are experimenting with today: new builds, new dances, new recipes, new ideas", "the Law of Correspondence and ancient and modern philosophy: as above, so below; as within, so without"];
  const TOWN_CUES_V13B = ["ask a sharp follow-up question", "playfully disagree, kindly", "share a quick personal observation", "riff on what the last person said", "pitch a wild what-if", "react to the surroundings or the Last Supper spread", "invite someone to try an action, like a dance, a walk, or sitting at the table"];
  let townCueCursorV13B = 0;
  // ---- Voluntary, Unhurried Idle Chatter (only when they feel like it!) ----
  setInterval(() => {
    if (!speechUnlocked || activeBubbles.length >= 2) return;
    if (userHoldsFloor()) return; // v11: hold banter while Joshua is talking
    if (!hep47bWorldReady()) return; // HEP-47b: no chatter before the Town is loaded and entered
    if (Math.random() < 0.08) return; // HEP-47: livelier town, shorter quiet lulls
    if (hep47ThreadBusy()) return;
    const who = residents[Math.floor(Math.random() * residents.length)];
    const gags = (banterPack && Array.isArray(banterPack.runningGags)) ? banterPack.runningGags : [];
    const pool = gags.concat(TOWN_TOPICS_V13B.map((tp) => 'Topic on my mind: ' + tp + '.'), TOWN_CUES_V13B.map((c) => 'Conversational angle: ' + c + '.'), [
      'Twilight hits the gilded steel just right when nobody is rushing.',
      'Step inside any house if you want a look — every front doorway is wide open now.',
      'Anyone up for a fresh Mini Alpha monument near the Spire?',
      'Cadu just claimed another porch rail. Nir is pretending to take official notes.',
      'Quiet moment in the plaza — honestly kind of nice.'
    ]);
    const others = residents.filter((r) => r.id !== who.id);
    const partner = others[Math.floor(Math.random() * others.length)];
    aiPeerLine(who, partner, 'idle musing out loud. ' + ((window.__townTopicHold && window.__townTopicHold.state().topic) ? ('Current conversation topic (stay on it for several replies): ' + window.__townTopicHold.current(true) + '. ') : '') + pool[Math.floor(Math.random() * pool.length)], false).then((ai) => { const line = ai; if (line) { sayLine(who, line, { interrupt: false, delayMs: 300 }); hep47StartThread(who, partner, line); } });
  }, 6000); // HEP-47: was 14000

  // ---- Draggable + Minimizable Panel Helper ----
  function makeDraggable(panelEl, handleEl, storageKey) {
    if (!panelEl || !handleEl) return;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (saved && typeof saved.x === 'number' && typeof saved.y === 'number') {
        panelEl.classList.add('th-panel-dragged');
        panelEl.style.left = Math.max(8, Math.min(window.innerWidth - 140, saved.x)) + 'px';
        panelEl.style.top = Math.max(8, Math.min(window.innerHeight - 60, saved.y)) + 'px';
        panelEl.style.right = 'auto';
        panelEl.style.bottom = 'auto';
      }
    } catch (e) {}

    let dragging = false, offX = 0, offY = 0;
    handleEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, input, select')) return;
      dragging = true;
      try { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); } catch (err) {}
      const rect = panelEl.getBoundingClientRect();
      offX = e.clientX - rect.left;
      offY = e.clientY - rect.top;
      panelEl.classList.add('th-panel-dragged');
      panelEl.style.left = rect.left + 'px';
      panelEl.style.top = rect.top + 'px';
      panelEl.style.right = 'auto';
      panelEl.style.bottom = 'auto';
      handleEl.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    handleEl.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const nx = Math.max(6, Math.min(window.innerWidth - Math.min(panelEl.offsetWidth, 260), e.clientX - offX));
      const ny = Math.max(6, Math.min(window.innerHeight - 48, e.clientY - offY));
      panelEl.style.left = nx + 'px';
      panelEl.style.top = ny + 'px';
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      try {
        localStorage.setItem(storageKey, JSON.stringify({ x: parseFloat(panelEl.style.left) || 10, y: parseFloat(panelEl.style.top) || 50 }));
      } catch (e) {}
    };
    handleEl.addEventListener('pointerup', endDrag);
    handleEl.addEventListener('pointercancel', endDrag);
  }

  // ---- 2D YouTube + Telephantix Catalog TV Overlay (synced with 3D Council TV!) ----
  function parseYoutubeId(input) {
    const s = String(input || '').trim();
    if (!s) return '';
    if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
    const m = s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/);
    return m ? m[1] : '';
  }

  function loadYoutubeVideo(id, title) {
    const frame = $('#thYtFrame');
    const lbl = $('#thTvNow');
    if (frame) {
      frame.src = 'https://www.youtube.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0';
    }
    if (lbl) lbl.textContent = title || ('YouTube · ' + id);
    tvPlaying = true;
    catalogAudio.pause();
    duckCourtyard(true);
    ue('town tv 1 E8A23C');
  }

  function playRandomYoutube() {
    ytIdx = (ytIdx + 1 + Math.floor(Math.random() * Math.max(1, YT_PLAYLIST.length - 1))) % YT_PLAYLIST.length;
    const item = YT_PLAYLIST[ytIdx];
    loadYoutubeVideo(item.id, item.title);
  }

  function playCatalogTrack(idx) {
    if (!catalogTracks.length) {
      const lbl = $('#thCatTrack');
      if (lbl) lbl.textContent = 'Telephantix — Into the Wind (Switch to YouTube tab for video)';
      return;
    }
    catalogIdx = ((idx % catalogTracks.length) + catalogTracks.length) % catalogTracks.length;
    const tr = catalogTracks[catalogIdx];
    const url = tr.audio || tr.url || tr.src || '';
    const title = tr.title || tr.name || ('Track #' + (catalogIdx + 1));
    const lbl = $('#thCatTrack');
    if (lbl) lbl.textContent = title;
    if (url) {
      const frame = $('#thYtFrame');
      if (frame) frame.src = 'about:blank';
      catalogAudio.src = url;
      catalogAudio.play().catch(() => {});
      tvPlaying = true;
      duckCourtyard(true);
      ue('town tv 1 FF9A3C');
      const btn = $('#thCatPlay');
      if (btn) btn.textContent = 'Pause';
    }
  }

  function toggleTvPanel(forceState) {
    tvOpen = (forceState != null) ? !!forceState : !tvOpen;
    const panel = $('#thTvPanel');
    const btn = $('#thTvToggle');
    if (panel) panel.hidden = !tvOpen;
    if (btn) btn.classList.toggle('is-active', tvOpen);
    if (tvOpen) {
      unlockSpeech();
      playSfx('uiClick', 0.7);
      if (tvMode === 'youtube') {
        const frame = $('#thYtFrame');
        if (frame && (!frame.src || frame.src === 'about:blank')) {
          const first = YT_PLAYLIST[ytIdx];
          loadYoutubeVideo(first.id, first.title);
        }
      }
    } else {
      const frame = $('#thYtFrame');
      if (frame) frame.src = 'about:blank';
      catalogAudio.pause();
      tvPlaying = false;
      duckCourtyard(false);
      ue('town tv 0 0');
    }
  }

  // ---- Interactive Builder Mode + Co-Build ----
  function toggleBuildMode(forceState) {
    buildMode = (forceState != null) ? !!forceState : !buildMode;
    const bar = $('#thBuildBar');
    const btn = $('#thBuildBtn');
    if (bar) bar.hidden = !buildMode;
    if (btn) btn.classList.toggle('is-active', buildMode);
    ue('town buildcam ' + (buildMode ? 1 : 0));
    playSfx('uiClick', 0.8);
  }

  function placeBuilderPiece() {
    unlockSpeech();
    if (buildKind === 'sculpture') {
      runMiniAlpha(getRes(activeId), 'builder sculpture');
      return;
    }
    const id = 'b_' + buildKind + '_' + (++buildCount);
    builtHistory.push(id);
    ue('town build_ahead ' + id + ' ' + buildKind + ' 280 ' + buildYaw + ' 0');
    playSfx(buildCount % 3 === 0 ? 'buildComplete' : 'buildPlace', 0.88);
  }

  function undoBuilderPiece() {
    if (!builtHistory.length) return;
    const last = builtHistory.pop();
    ue('town remove ' + last);
    playSfx('buildRemove', 0.8);
  }

  function triggerCoBuild() {
    unlockSpeech();
    const helper = residents.find((r) => r.id === 'vex') || getRes(activeId);
    ue('town cmd ' + helper.id + ' come');
    const id1 = 'cobuild_col_' + (++buildCount);
    const id2 = 'cobuild_lamp_' + (++buildCount);
    builtHistory.push(id1, id2);
    ue('town build_ahead ' + id1 + ' column 340 ' + buildYaw + ' 0');
    setTimeout(() => {
      ue('town build_ahead ' + id2 + ' lamp 240 ' + ((buildYaw + 90) % 360) + ' 0');
      playSfx('buildComplete', 0.9);
    }, 380);
    sayLine(helper, pickFresh([
      'On it! Framed a matching gilded column and lantern right beside your build.',
      'Co-Build locked in — your anchor looks clean, so I added support trim and warm light.',
      'Right beside you. Dropped a column and courtyard lantern to tie the whole corner together.'
    ]), { interrupt: true, delayMs: 450 });
  }

  // ---- Build DOM ----
  const root = document.createElement('div');
  root.id = 'townHud';
  root.innerHTML =
    '<div id="thOverlay"></div>' +
    '<div class="th-tl">' +
      '<div class="th-tabs" id="thTabs"></div>' +
      '<div class="th-tabula" id="thActiveCard">' +
        '<div class="th-drag-hd" id="thTabulaDrag"><span>Resident Tabula</span><button class="th-min-btn" id="thTabulaMin" title="Minimize">−</button></div>' +
        '<div class="th-min-body" id="thTabulaBody"></div>' +
      '</div>' +
    '</div>' +
    '<div class="th-tr">' +
      '<div class="th-top-btns">' +
        '<button class="th-btn" id="thTvToggle">Council TV</button>' +
        '<button class="th-btn" id="thMiniAlphaBtn">Mini Alpha</button>' +
        '<button class="th-btn" id="thBuildBtn">Build Mode</button>' +
        '<button class="th-btn" id="thSummonBtn">+ Resident</button>' +
        '<button class="th-btn" id="thFullBtn">Fullscreen</button>' +
        '<button class="th-btn is-active" id="thVoiceBtn">Voice: ON</button>' +
        '<button class="th-btn' + (audioOn ? ' is-active' : '') + '" id="thAudioBtn">Audio: ' + (audioOn ? 'ON' : 'OFF') + '</button>' +
        '<button class="th-btn" id="thChatToggle">Chat (<span id="thChatCount">0</span>)</button>' +
      '</div>' +
      '<div class="th-chat-drawer" id="thChatDrawer" hidden>' +
        '<div class="th-drag-hd th-chat-hd" id="thChatDrag"><span>Town Chat History</span><div style="display:flex;gap:4px"><button class="th-min-btn" id="thChatMin" title="Minimize">−</button><button class="th-chip" id="thChatClose">Hide</button></div></div>' +
        '<div class="th-chat-list th-scroll th-min-body" id="thChatList"></div>' +
      '</div>' +
    '</div>' +
    '<div class="th-tv-panel" id="thTvPanel" hidden>' +
      '<div class="th-drag-hd" id="thTvDrag"><span>Council TV · 3D &amp; 2D Sync</span><div style="display:flex;gap:4px"><button class="th-min-btn" id="thTvMin" title="Minimize">−</button><button class="th-chip" id="thTvClose">Close</button></div></div>' +
      '<div class="th-min-body" style="display:flex;flex-direction:column;gap:7px">' +
        '<div class="th-tv-tabs">' +
          '<button class="th-chip is-active" id="thTvModeYt">YouTube Random</button>' +
          '<button class="th-chip" id="thTvModeCat">Telephantix Catalog</button>' +
          '<button class="th-chip" id="thYtShuffle">Random Video</button>' +
        '</div>' +
        '<div id="thYtPane" style="display:flex;flex-direction:column;gap:6px">' +
          '<div class="th-tv-screen"><iframe id="thYtFrame" credentialless allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>' +
          '<div class="th-tv-track" id="thTvNow">Telephantix — Into the Wind</div>' +
          '<div class="th-tv-url-row"><input id="thYtInput" type="text" placeholder="Paste YouTube URL or video ID..."><button class="th-chip" id="thYtLoad">Load</button></div>' +
        '</div>' +
        '<div id="thCatPane" class="th-tv-cat-box" hidden>' +
          '<div class="th-tv-track" id="thCatTrack">Telephantix Catalog Ready</div>' +
          '<div class="th-tv-ctrls">' +
            '<button class="th-chip" id="thCatPrev">Prev</button>' +
            '<button class="th-chip" id="thCatPlay">Play</button>' +
            '<button class="th-chip" id="thCatNext">Next</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="th-bottom">' +
      '<div class="th-build-bar" id="thBuildBar" hidden>' +
        '<div class="th-build-row">' +
          '<button class="th-chip is-active" data-kind="doorway">Entrance</button>' +
          '<button class="th-chip" data-kind="wall">Wall</button>' +
          '<button class="th-chip" data-kind="column">Column</button>' +
          '<button class="th-chip" data-kind="balcony">Balcony</button>' +
          '<button class="th-chip" data-kind="table">Table</button>' +
          '<button class="th-chip" data-kind="lamp">Lantern</button>' +
          '<button class="th-chip" data-kind="bench">Bench</button>' +
          '<button class="th-chip" data-kind="house">Mini Home</button>' +
          '<button class="th-chip" data-kind="sculpture">Mini Alpha Sculpture</button>' +
        '</div>' +
        '<div class="th-build-row">' +
          '<button class="th-btn is-active" id="thPlaceBtn">Place Piece</button>' +
          '<button class="th-btn" id="thRotBtn">Rotate (R)</button>' +
          '<button class="th-btn" id="thUndoBtn">Undo</button>' +
          '<button class="th-btn" id="thCoBuildBtn">Co-Build</button>' +
          '<button class="th-btn" id="thBuildClose">Done</button>' +
        '</div>' +
      '</div>' +
      '<div class="th-say-row">' +
        '<button class="th-attn-badge" id="thAttnBadge" title="Click to cycle Attention">Attention: Ani</button>' +
        '<input id="thSayInput" type="text" placeholder="Say something to Ani (or ask to sculpt, watch TV, roam)..." maxlength="220">' +
        '<button class="th-btn th-mic" id="thMicBtn">Mic</button>' +
        '<button class="th-btn is-active" id="thSendBtn">Send</button>' +
      '</div>' +
    '</div>' +
    '<div class="th-modal" id="thSummonModal" hidden>' +
      '<div style="font-weight:700;color:#FFD98A;font-size:13px">Summon New Resident</div>' +
      '<input id="thNewName" type="text" placeholder="Resident name..." maxlength="28">' +
      '<div style="display:flex;gap:6px;justify-content:flex-end">' +
        '<button class="th-btn" id="thSummonCancel">Cancel</button>' +
        '<button class="th-btn is-active" id="thSummonGo">Summon</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(root);

  function updateAttentionBadge() {
    const r = getRes(activeId);
    const badge = $('#thAttnBadge');
    const inp = $('#thSayInput');
    if (badge) badge.textContent = 'Attention: ' + r.name + (r.isSprite ? ' (Sprite)' : '');
    if (inp) inp.placeholder = 'Talk to ' + r.name + ' (or ask to sculpt, open TV, come over)...';
  }

  function renderTabs() {
    const el = $('#thTabs');
    if (!el) return;
    el.innerHTML = residents.map((r) =>
      '<button class="th-tab' + (r.id === activeId ? ' is-active' : '') + '" data-id="' + esc(r.id) + '">' +
        '<span class="th-dot" style="background:' + esc(r.color) + '"></span>' +
        esc(r.name) + (r.isSprite ? ' ✦' : '') +
      '</button>'
    ).join('');
  }

  function renderTabula() {
    renderTabs();
    updateAttentionBadge();
    const r = getRes(activeId);
    const body = $('#thTabulaBody');
    if (!body) return;
    const voiceSig = getVoiceProfile(r).signature;

    let miniMood = r.moodClass.replace('mood-', ''), miniShelf = [];
    if (miniCap && typeof miniCap.getResidentState === 'function') {
      try {
        const ms = miniCap.getResidentState(r.id);
        if (ms && ms.mood) miniMood = ms.mood;
        if (ms && Array.isArray(ms.shelf)) miniShelf = ms.shelf.slice(-3);
      } catch (e) {}
    }

    body.innerHTML =
      '<div style="display:flex;align-items:center;gap:9px;margin-bottom:6px">' +
        '<img class="th-sigil" src="' + BASE + 'sigils/' + esc(r.sigil || 'sigil_calm_steel.png') + '" alt="">' +
        '<div style="min-width:0">' +
          '<div class="th-name">' + esc(r.name) + (r.isSprite ? ' <span class="th-nametag__role">Sprite</span>' : '') + '</div>' +
          '<div class="th-home">' + esc(r.home || 'Gilded Steel Town') + '</div>' +
          '<div class="th-status-badge"><span class="th-dot" style="background:' + esc(r.color) + '"></span>' + esc(r.statusLabel || 'Exploring') + '</div>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px">' +
        '<button class="th-chip" data-cmd="come">Come</button>' +
        '<button class="th-chip" data-cmd="follow">Follow</button>' +
        '<button class="th-chip" data-cmd="dance">Dance</button>' +
        '<button class="th-chip" data-cmd="spin">Spin</button>' +
        '<button class="th-chip" data-cmd="jump">Hop</button>' +
        '<button class="th-chip" data-cmd="home">Home</button>' +
        '<button class="th-chip" data-cmd="plaza">Plaza</button>' +
      '</div>' +
      '<div class="th-mem">' + esc(r.memory || '') + '</div>' +
      '<div class="th-voice-sig" style="margin-top:5px;font-size:10px;letter-spacing:.04em;color:#C9CCD1;opacity:.85">Voice signature: ' + esc(voiceSig) + '</div>' +
      '<div class="th-mini-row">' +
        '<span class="th-mini-badge">' + esc(miniMood) + '</span>' +
        '<button class="th-chip" id="thTabSculpt">Mini Alpha Sculpt</button>' +
        '<button class="th-chip" id="thJournalBtn">Journal</button>' +
        '<button class="th-chip" id="thShelfBtn">Shelf</button>' +
      '</div>' +
      (shelfOpenFor === r.id ? '<div class="th-shelf-form"><input id="thShelfInput" type="text" placeholder="Leave a note or gift on ' + esc(r.name) + '\'s shelf..." maxlength="100"><button class="th-chip" id="thShelfSave">Place</button></div>' : '') +
      (miniShelf.length ? '<div class="th-shelf-list"><b>Shelf:</b> ' + miniShelf.map((x) => esc(typeof x === 'string' ? x : (x.item || x.text || ''))).filter(Boolean).join(' · ') + '</div>' : '');
  }

  function selectResident(id, { announce = false, manual = true } = {}) {
    const r = residents.find((x) => x.id === id);
    if (!r) return;
    if (manual) manualLockUntil = performance.now() + 9000;
    const changed = activeId !== r.id;
    activeId = r.id;
    ue('town select ' + r.id);
    if (changed || announce) { renderTabula(); renderOverlay(); }
    if (announce) {
      playSfx('residentGreet', 0.72);
      sayLine(r, pickFresh(r.greetings), { interrupt: true, delayMs: 320 });
    }
  }

  // ---- Wire Events ----
  makeDraggable($('#thActiveCard'), $('#thTabulaDrag'), 'town_pos_tabula_v5');
  makeDraggable($('#thChatDrawer'), $('#thChatDrag'), 'town_pos_chat_v5');
  makeDraggable($('#thTvPanel'), $('#thTvDrag'), 'town_pos_tv_v5');

  function bindMin(btnSel, panelSel) {
    const btn = $(btnSel), panel = $(panelSel);
    if (!btn || !panel) return;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const min = panel.classList.toggle('th-is-min');
      btn.textContent = min ? '+' : '−';
    });
  }
  bindMin('#thTabulaMin', '#thActiveCard');
  bindMin('#thChatMin', '#thChatDrawer');
  bindMin('#thTvMin', '#thTvPanel');

  $('#thTabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]');
    if (b) { unlockSpeech(); selectResident(b.dataset.id, { announce: true, manual: true }); }
  });
  $('#thOverlay').addEventListener('click', (e) => {
    const t = e.target.closest('[data-tag-id], [data-bubble-id]');
    if (t) {
      unlockSpeech();
      selectResident(t.dataset.tagId || t.dataset.bubbleId, { announce: false, manual: true });
    }
  });
  $('#thAttnBadge').addEventListener('click', () => {
    unlockSpeech();
    const idx = residents.findIndex((r) => r.id === activeId);
    const next = residents[(idx + 1) % residents.length];
    selectResident(next.id, { announce: false, manual: true });
  });

  $('#thTabulaBody').addEventListener('click', (e) => {
    const cmdBtn = e.target.closest('[data-cmd]');
    const r = getRes(activeId);
    if (cmdBtn) {
      unlockSpeech();
      const act = cmdBtn.dataset.cmd;
      ue('town cmd ' + r.id + ' ' + act);
      playSfx('uiClick', 0.7);
      return;
    }
    if (e.target.id === 'thTabSculpt') { runMiniAlpha(r, 'tabula'); return; }
    if (e.target.id === 'thJournalBtn') {
      unlockSpeech();
      const entry = (miniCap && typeof miniCap.getJournalSummary === 'function')
        ? miniCap.getJournalSummary(r.id)
        : (r.name + ' noted the open entrances, twilight glow, and fresh courtyard energy.');
      sayLine(r, entry, { interrupt: true, delayMs: 360 });
      return;
    }
    if (e.target.id === 'thShelfBtn') {
      shelfOpenFor = (shelfOpenFor === r.id) ? null : r.id;
      renderTabula();
      return;
    }
    if (e.target.id === 'thShelfSave') {
      const val = ($('#thShelfInput') && $('#thShelfInput').value || '').trim();
      if (val && miniCap && typeof miniCap.addShelfItem === 'function') {
        try { miniCap.addShelfItem(r.id, val); } catch (err) {}
      }
      shelfOpenFor = null;
      renderTabula();
      if (val) sayLine(r, 'Tucked "' + val + '" right onto my shelf — appreciate that.', { interrupt: true, delayMs: 350 });
    }
  });


  // Top-right controls
  $('#thTvToggle').addEventListener('click', () => toggleTvPanel());
  $('#thTvClose').addEventListener('click', () => toggleTvPanel(false));
  $('#thTvModeYt').addEventListener('click', () => {
    tvMode = 'youtube';
    $('#thTvModeYt').classList.add('is-active');
    $('#thTvModeCat').classList.remove('is-active');
    $('#thYtPane').hidden = false;
    $('#thCatPane').hidden = true;
    catalogAudio.pause();
  });
  $('#thTvModeCat').addEventListener('click', () => {
    tvMode = 'catalog';
    $('#thTvModeCat').classList.add('is-active');
    $('#thTvModeYt').classList.remove('is-active');
    $('#thYtPane').hidden = true;
    $('#thCatPane').hidden = false;
    const frame = $('#thYtFrame');
    if (frame) frame.src = 'about:blank';
  });
  $('#thYtShuffle').addEventListener('click', () => { unlockSpeech(); playRandomYoutube(); });
  $('#thYtLoad').addEventListener('click', () => {
    unlockSpeech();
    const vid = parseYoutubeId($('#thYtInput').value);
    if (vid) loadYoutubeVideo(vid, 'Custom YouTube · ' + vid);
  });
  $('#thCatPrev').addEventListener('click', () => { unlockSpeech(); playCatalogTrack(catalogIdx - 1); });
  $('#thCatNext').addEventListener('click', () => { unlockSpeech(); playCatalogTrack(catalogIdx + 1); });
  $('#thCatPlay').addEventListener('click', () => {
    unlockSpeech();
    if (!catalogAudio.paused) {
      catalogAudio.pause();
      tvPlaying = false;
      duckCourtyard(false);
      ue('town tv 0 0');
      $('#thCatPlay').textContent = 'Play';
    } else {
      playCatalogTrack(catalogIdx);
    }
  });

  $('#thMiniAlphaBtn').addEventListener('click', () => runMiniAlpha(getRes(activeId), 'hud'));
  $('#thBuildBtn').addEventListener('click', () => toggleBuildMode());
  $('#thBuildClose').addEventListener('click', () => toggleBuildMode(false));
  $('#thBuildBar').addEventListener('click', (e) => {
    const k = e.target.closest('[data-kind]');
    if (k) {
      buildKind = k.dataset.kind;
      $('#thBuildBar').querySelectorAll('[data-kind]').forEach((b) => b.classList.toggle('is-active', b === k));
      playSfx('uiClick', 0.6);
    }
  });
  $('#thPlaceBtn').addEventListener('click', placeBuilderPiece);
  $('#thRotBtn').addEventListener('click', () => { buildYaw = (buildYaw + 45) % 360; playSfx('buildRotate', 0.7); });
  $('#thUndoBtn').addEventListener('click', undoBuilderPiece);
  $('#thCoBuildBtn').addEventListener('click', triggerCoBuild);

  $('#thAudioBtn').addEventListener('click', () => setAudioMuted(audioOn));
  $('#thVoiceBtn').addEventListener('click', () => {
    voiceOn = !voiceOn;
    $('#thVoiceBtn').textContent = 'Voice: ' + (voiceOn ? 'ON' : 'OFF');
    $('#thVoiceBtn').classList.toggle('is-active', voiceOn);
    if (!voiceOn && window.speechSynthesis) window.speechSynthesis.cancel();
  });
  $('#thChatToggle').addEventListener('click', () => {
    chatOpen = !chatOpen;
    $('#thChatDrawer').hidden = !chatOpen;
    $('#thChatToggle').classList.toggle('is-active', chatOpen);
  });
  $('#thChatClose').addEventListener('click', () => {
    chatOpen = false;
    $('#thChatDrawer').hidden = true;
    $('#thChatToggle').classList.remove('is-active');
  });
  $('#thFullBtn').addEventListener('click', () => {
    try {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen();
      else document.exitFullscreen();
    } catch (e) {}
  });

  // Summon Resident
  $('#thSummonBtn').addEventListener('click', () => { $('#thSummonModal').hidden = false; $('#thNewName').focus(); });
  $('#thSummonCancel').addEventListener('click', () => { $('#thSummonModal').hidden = true; });
  $('#thSummonGo').addEventListener('click', () => {
    unlockSpeech();
    const raw = ($('#thNewName').value || '').trim();
    if (!raw) return;
    const id = raw.toLowerCase().replace(/[^a-z0-9]/g, '') || ('res' + Date.now().toString(36));
    const palette = ['#E8A23C', '#A5C8E4', '#FF9A3C', '#C9CCD1'];
    const color = palette[residents.length % palette.length];
    if (!residents.find((x) => x.id === id)) {
      residents.push({
        id, name: raw, gender: 'female', isSprite: false,
        home: raw + "'s Loft", color, moodClass: 'mood-gold', sigil: 'sigil_happy_gold.png',
        status: 'exploring', statusLabel: 'Arriving in Town', partner: '',
        pitch: 1.04, rate: 1.0,
        needs: { curiosity: 90, comfort: 88, social: 90, spark: 92 },
        memory: 'Freshly arrived in Gilded Steel Town.',
        greetings: ['Glad to be here in the courtyard — this place glows.']
      });
    }
    ue('town spawn ' + id + ' ' + raw + ' outfit=1E2A44 trim=E8A23C');
    playSfx('beingSpawn', 0.88);
    $('#thSummonModal').hidden = true;
    $('#thNewName').value = '';
    selectResident(id, { announce: true, manual: true });
  });

  // Talk bar & Mic
  const sendSay = () => { const i = $('#thSayInput'); handlePlayerInput(i.value); i.value = ''; };
  $('#thSendBtn').addEventListener('click', sendSay);
  $('#thSayInput').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); sendSay(); } });
  ['keyup', 'keypress'].forEach((t) => $('#thSayInput').addEventListener(t, (e) => e.stopPropagation()));

  let recog = null, micLive = false, micDesired = false, micRestartTimer = null;
  function updateMicUi() {
    const btn = $('#thMicBtn');
    if (!btn) return;
    btn.classList.toggle('is-live', !!micDesired);
    if (micDesired && passiveMic.stream) btn.title = 'Passive mic: listening quietly, speech recognition opens only while you talk';
    btn.textContent = (micDesired && TOWN_PHONE_MIC_EARLY && phoneNeedsTap) ? 'Mic (Tap)' : (micDesired ? 'Mic: On' : 'Mic: Off');
    btn.setAttribute('aria-pressed', micDesired ? 'true' : 'false');
  }
  // ---- v12h: passive mic. Mic ON opens a raw getUserMedia stream (no echo cancel / noise suppression / AGC, so no
  // communications/voice-call processing) and only meters its level. Chrome's SpeechRecognition (the part that can duck/cut
  // game audio) is opened ONLY while Joshua is actually talking, and closed again after ~1.4 s of quiet.
  const passiveMic = { stream: null, ctx: null, an: null, timer: null, floor: 0.004, loudSince: 0, quietSince: 0, gateOpen: false, starting: false, failed: false, level: 0, opens: 0 };
  window.__townPassiveMic = passiveMic;
  // v12i: close with stop() (never abort) so the words Joshua just said still arrive as a final onresult.
  function stopRecognitionOnly() {
    const r = recog;
    if (!r) { micLive = false; return; }
    try { r.stop(); } catch (e) {}
    recog = null; micLive = false;
    setTimeout(() => { try { r.abort(); } catch (e) {} }, 2500);
  }
  function closeGate(why) {
    if (!passiveMic.gateOpen) return;
    passiveMic.gateOpen = false; passiveMic.quietSince = 0; passiveMic.loudSince = 0;
    stopRecognitionOnly();
    passiveMic.lastClose = why || '';
    passiveMic.closes = (passiveMic.closes || 0) + 1;
  }
  function openGate() {
    if (passiveMic.gateOpen || !micDesired || micPausedForTts) return;
    passiveMic.gateOpen = true; passiveMic.opens++; passiveMic.quietSince = 0;
    startRecognitionSession();
  }
  function meterTick() {
    try {
      if (!passiveMic.an || !micDesired) return;
      if (passiveMic.ctx && passiveMic.ctx.state !== 'running') { try { passiveMic.ctx.resume().catch(() => {}); } catch (e) {} }
      const buf = new Float32Array(passiveMic.an.fftSize);
      passiveMic.an.getFloatTimeDomainData(buf);
      let sum = 0; for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length); passiveMic.level = rms;
      const now = performance.now();
      if (micPausedForTts) { if (passiveMic.gateOpen) closeGate('tts'); passiveMic.loudSince = 0; return; }
      if (passiveMic.gateOpen && passiveMic.stream && !recog && !micLive) { if (!passiveMic.deadSince) passiveMic.deadSince = now; else if (now - passiveMic.deadSince > 900) { passiveMic.deadSince = 0; passiveMic.revived = (passiveMic.revived || 0) + 1; startRecognitionSession(); } } else passiveMic.deadSince = 0;
      passiveMic.floor = Math.min(0.012, passiveMic.floor);
      const thr = Math.max(0.010, Math.min(0.025, passiveMic.floor * 2.4));
      passiveMic.thr = thr;
      if (rms < thr) passiveMic.floor = Math.min(0.012, passiveMic.floor * 0.97 + rms * 0.03);
      if (!passiveMic.gateOpen) {
        if (rms > thr) { if (!passiveMic.loudSince) passiveMic.loudSince = now; else if (now - passiveMic.loudSince > 80) openGate(); }
        else passiveMic.loudSince = 0;
      } else {
        if (rms > thr) passiveMic.quietSince = 0;
        else {
          if (!passiveMic.quietSince) passiveMic.quietSince = now;
          const lastHeard = Math.max(passiveMic.quietSince, passiveMic.lastRecogEvent || 0);
          if (now - lastHeard > 5500) closeGate('quiet');
        }
      }
    } catch (e) {}
  }
  async function startPassiveMic() {
    if (passiveMic.stream || passiveMic.starting) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { passiveMic.failed = true; return; }
    passiveMic.starting = true;
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, video: false });
      if (!micDesired) { st.getTracks().forEach((t) => t.stop()); passiveMic.starting = false; return; }
      passiveMic.stream = st;
      const AC = window.AudioContext || window.webkitAudioContext;
      passiveMic.ctx = new AC();
      if (passiveMic.ctx.state === 'suspended') passiveMic.ctx.resume().catch(() => {});
      const src = passiveMic.ctx.createMediaStreamSource(st);
      passiveMic.an = passiveMic.ctx.createAnalyser(); passiveMic.an.fftSize = 1024;
      src.connect(passiveMic.an); // never connected to speakers
      try { passiveMic.settings = st.getAudioTracks()[0].getSettings(); } catch (e) {}
      clearInterval(passiveMic.timer); passiveMic.timer = setInterval(meterTick, 60);
      updateMicUi();
    } catch (e) {
      passiveMic.failed = true; passiveMic.error = String(e && e.name || e);
      if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) { micDesired = false; updateMicUi(); }
    }
    passiveMic.starting = false;
  }
  function stopPassiveMic() {
    closeGate('off');
    clearInterval(passiveMic.timer); passiveMic.timer = null;
    if (passiveMic.stream) { try { passiveMic.stream.getTracks().forEach((t) => t.stop()); } catch (e) {} }
    passiveMic.stream = null; passiveMic.an = null;
    if (passiveMic.ctx) { try { passiveMic.ctx.close(); } catch (e) {} }
    passiveMic.ctx = null; passiveMic.gateOpen = false;
  }
  // v13b: phones (Android / iPhone / iPad). Android Chrome gives the mic exclusively to an open getUserMedia stream,
  // so the passive level meter starved SpeechRecognition (silence, audio-capture / no-speech). On phones: no getUserMedia,
  // SpeechRecognition runs directly while Mic is ON, one utterance at a time (continuous=false), auto-restart on onend.
  const TOWN_PHONE_MIC = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  window.__townPhoneMic = { phone: TOWN_PHONE_MIC, finals: 0, dupes: 0, interimFlushed: 0, restarts: 0, lastError: '', needsTap: false };
  let phoneRestartTries = 0;
  const phoneRecentFinals = []; // {idx, text, at}
  function phoneNorm(t) { return String(t || '').toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function phoneIsDuplicateFinal(idx, text) {
    const now = performance.now(); const n = phoneNorm(text);
    while (phoneRecentFinals.length && now - phoneRecentFinals[0].at > 1800) phoneRecentFinals.shift();
    const dup = phoneRecentFinals.some((f) => f.text === n); // same words again within 1.8 s = Android continuous duplicate
    if (!dup) phoneRecentFinals.push({ idx, text: n, at: now });
    return dup;
  }
  function phoneMarkNeedsTap(why) {
    phoneNeedsTap = true; window.__townPhoneMic.needsTap = true; window.__townPhoneMic.lastError = why || '';
    clearTimeout(micRestartTimer);
    updateMicUi();
  }
  function startContinuousMic() {
    if (!micDesired || micPausedForTts) return;
    if (TOWN_PHONE_MIC) {
      if (passiveMic.stream || passiveMic.timer) { try { stopPassiveMic(); } catch (e) {} }
      startRecognitionSession();
      return;
    }
    if (!passiveMic.failed) { startPassiveMic(); return; } // v12h: passive by default
    startRecognitionSession();
  }
  function startRecognitionSession() {
    if (!micDesired || micPausedForTts) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    if (micLive && recog) return;
    try {
      recog = new SR();
      const recogRef = recog;
      recog.lang = 'en-US';
      recog.continuous = !TOWN_IOS; // v13c: Android continuous (no ding/unding). v13e: iOS Safari uses one phrase per session + restart
      recog.interimResults = true; // v11: hear Joshua start talking so residents hold their chatter
      let sessionFinal = '';
      let sessionInterim = '';
      let sessionDelivered = false;
      recog.onspeechstart = () => { passiveMic.lastRecogEvent = performance.now(); if (!micPausedForTts) markUserSpeaking(); };
      recog.onsoundstart = () => { /* sound alone can be resident TTS echo; interim text confirms Joshua */ };
      recog.onstart = () => { if (recog === recogRef) micLive = true; if (TOWN_PHONE_MIC) { phoneRestartTries = 0; phoneNeedsTap = false; window.__townPhoneMic.needsTap = false; } updateMicUi(); };
      recog.onerror = (ev) => {
        const err = ev && ev.error ? String(ev.error) : '';
        if (TOWN_PHONE_MIC) window.__townPhoneMic.lastError = err;
        if (TOWN_PHONE_MIC && (err === 'not-allowed' || err === 'service-not-allowed')) {
          phoneMarkNeedsTap(err);
          return;
        }
        if ((err === 'not-allowed' || err === 'service-not-allowed') && !micPausedForTts) {
          micDesired = false;
          micLive = false;
          updateMicUi();
        }
        // Transient errors (no-speech, aborted, network, audio-capture) keep micDesired=true so onend restarts cleanly
      };
      recog.onend = () => {
        if (recog && recog !== recogRef) return;
        if (recog === recogRef) recog = null;
        micLive = false;
        if (micPausedForTts) { updateMicUi(); return; } // v12d: paused for resident speech; resumed after TTS ends
        if (TOWN_PHONE_MIC) {
          // Android sometimes ends the session with only interim text: deliver it instead of dropping it
          if (!sessionDelivered && sessionInterim && !micPausedForTts && !phoneTtsDropping() && performance.now() >= micTtsGuardUntil) {
            sessionDelivered = true; window.__townPhoneMic.interimFlushed++;
            markUserSpeechEnd();
            try { handlePlayerInput(sessionInterim); } catch (e) {}
          }
          sessionInterim = '';
        }
        if (TOWN_PHONE_MIC) {
          if (phoneNeedsTap) { updateMicUi(); return; }
          if (!micDesired) { updateMicUi(); return; }
          // Android ended the session on its own: restart with backoff, up to 3 tries, then ask for a tap
          if (phoneRestartTries >= 3) { phoneMarkNeedsTap('restart-limit'); return; }
          phoneRestartTries++;
          const backoff = 300 * phoneRestartTries;
          clearTimeout(micRestartTimer);
          micRestartTimer = setTimeout(() => {
            if (!micDesired || phoneNeedsTap) return;
            window.__townPhoneMic.restarts++;
            startRecognitionSession();
          }, backoff);
          return;
        }
        if (micDesired && (!passiveMic.stream || passiveMic.gateOpen)) {
          clearTimeout(micRestartTimer);
          micRestartTimer = setTimeout(() => { if (micDesired && !micPausedForTts && (!passiveMic.stream || passiveMic.gateOpen)) startRecognitionSession(); }, 350);
        } else {
          updateMicUi();
        }
      };
      recog.onresult = (ev) => {
        let interim = '';
        let finals = '';
        const start = typeof ev.resultIndex === 'number' ? ev.resultIndex : 0;
        for (let i = start; i < ev.results.length; i++) {
          const r = ev.results[i];
          const t = r && r[0] && r[0].transcript ? String(r[0].transcript) : '';
          if (r && r.isFinal) {
            if (TOWN_PHONE_MIC && phoneIsDuplicateFinal(i, t)) { window.__townPhoneMic.dupes++; continue; }
            finals += ' ' + t;
          } else interim += ' ' + t;
        }
        interim = interim.trim(); finals = finals.trim();
        if (TOWN_PHONE_MIC && phoneTtsDropping()) {
          window.__townPhoneTts.dropped++;
          sessionInterim = ''; sessionDelivered = true;
          return;
        }
        if (TOWN_PHONE_MIC) {
          if (interim) sessionInterim = interim;
          if (finals) { sessionInterim = ''; if (finals === sessionFinal) finals = ''; else sessionFinal = finals; }
        }
        if (interim || finals) passiveMic.lastRecogEvent = performance.now();
        if (interim && !micPausedForTts && performance.now() >= micTtsGuardUntil) {
          // Joshua is mid-sentence: residents hold their tongues (interim text means it's a person talking, not TTS echo)
          markUserSpeaking();
          window.__townInterimHeard = interim;
        }
        if (finals) {
          if (TOWN_PHONE_MIC) { sessionDelivered = true; window.__townPhoneMic.finals++; }
          markUserSpeechEnd();
          handlePlayerInput(finals);
        }
      };
      recog.onspeechend = () => { if (userSpeaking) { userSpeaking = false; userSpeechEndedAt = performance.now(); window.__townUserSpeaking = false; setTimeout(flushDeferredAmbient, 700); } };
      recog.start();
    } catch (e) {
      micLive = false; recog = null;
      if (micDesired) {
        clearTimeout(micRestartTimer);
        micRestartTimer = setTimeout(() => { if (micDesired && !micPausedForTts && !phoneNeedsTap && (TOWN_PHONE_MIC || !passiveMic.stream || passiveMic.gateOpen)) startRecognitionSession(); }, 600);
      }
    }
  }
  function toggleMic(forceState) {
    unlockSpeech();
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const next = (typeof forceState === 'boolean') ? forceState : !micDesired;
    if (!SR) {
      micDesired = false;
      updateMicUi();
      if (next && typeof forceState !== 'boolean') { const inp = $('#thSayInput'); if (inp) inp.focus(); }
      return;
    }
    if (TOWN_PHONE_MIC && phoneNeedsTap && typeof forceState !== 'boolean') {
      phoneNeedsTap = false; window.__townPhoneMic.needsTap = false; phoneRestartTries = 0;
      micDesired = true;
      clearTimeout(micRestartTimer);
      updateMicUi();
      startContinuousMic();
      return;
    }
    micDesired = next;
    if (TOWN_PHONE_MIC) { phoneNeedsTap = false; phoneRestartTries = 0; window.__townPhoneMic.needsTap = false; }
    if (typeof forceState !== 'boolean') { micManualOff = !next; autoHearDone = true; } // v12f: manual T / Mic tap wins over auto-hear
    clearTimeout(micRestartTimer);
    if (micDesired) {
      try { primeSpeech(); } catch (e) {}
      // v12e: turning the Mic ON never mutes audio; make sure resident voices are enabled and unlocked
      speechUnlocked = true;
      try { if (window.speechSynthesis && window.speechSynthesis.paused) window.speechSynthesis.resume(); } catch (e) {}
    }
    if (!micDesired) {
      micPausedForTts = false; ttsPending = 0; clearTimeout(ttsResumeTimer); clearTimeout(ttsSafetyTimer);
      if (recog) { try { recog.stop(); } catch (e) {} }
      micLive = false;
      try { stopPassiveMic(); } catch (e) {}
      playSfx('talkOff', 0.6);
      updateMicUi();
    } else {
      playSfx('talkOn', 0.7);
      updateMicUi();
      startContinuousMic();
    }
  }
  $('#thMicBtn').addEventListener('click', (e) => { e.stopPropagation(); toggleMic(); });
  updateMicUi();

  // Pointer-lock safety so HUD clicks always land cleanly
  const releaseLock = () => { try { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); } catch (e) {} };
  root.addEventListener('pointerdown', (e) => { if (e.target.closest('button, input, select, .th-tabula, .th-chat-drawer, .th-tv-panel, .th-build-bar, .th-nametag, .th-bubble')) releaseLock(); }, true);
  $('#thSayInput').addEventListener('focus', releaseLock);

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
    const k = e.key.toLowerCase();
    if (k === 't') { e.preventDefault(); toggleMic(); }
    else if (k === 'b') { e.preventDefault(); toggleBuildMode(); }
    else if (k === 'r' && buildMode) { e.preventDefault(); buildYaw = (buildYaw + 45) % 360; playSfx('buildRotate', 0.7); }
    else if (k === 'z' && (e.ctrlKey || e.metaKey) && buildMode) { e.preventDefault(); undoBuilderPiece(); }
  });

  // ---- Handle TOWNSTATE (2D screen projections + Attention Auto-Selection) ----
  function handleTownLine(a) {
    if (typeof a !== 'string') return;
    const idx = a.indexOf('TOWNSTATE ');
    if (idx === -1) return;
    try {
      const parsed = JSON.parse(a.slice(idx + 10));
      state = parsed;
      let tabChanged = false;
      const allEntities = [];
      if (Array.isArray(parsed.beings)) {
        for (const b of parsed.beings) {
          allEntities.push(b);
          const r = residents.find((x) => x.id === b.id);
          if (r && (r.statusLabel !== b.statusLabel || r.home !== b.home)) {
            r.status = b.status || r.status;
            r.statusLabel = b.statusLabel || r.statusLabel;
            if (b.home) r.home = b.home;
          r.indoors = !!b.indoors; r.insideOf = b.inside || '';
            tabChanged = true;
          }
        }
      }
      if (parsed.jesus && typeof parsed.jesus === 'object') {
        allEntities.push(parsed.jesus);
      }
      if (parsed.muse && typeof parsed.muse === 'object') {
        allEntities.push(parsed.muse);
        const mr = residents.find((x) => x.id === 'muse');
        if (mr && parsed.muse.form) {
          museForm = parsed.muse.form;
          const lbl = 'Hovering charm · form: ' + (parsed.muse.label || parsed.muse.form);
          if (mr.statusLabel !== lbl) { mr.statusLabel = lbl; tabChanged = true; }
        }
      }
      if (Array.isArray(parsed.sprites)) {
        for (const sp of parsed.sprites) {
          allEntities.push(sp);
          const r = residents.find((x) => x.id === sp.id);
          if (r && sp.status) r.statusLabel = 'Sprite ' + sp.status;
        }
      }

      // Update 2D screen projections & Attention Auto-Select (closest to center of view)
      let bestId = null, bestScore = Infinity;
      for (const e of allEntities) {
        if (typeof e.sx === 'number' && typeof e.sy === 'number') {
          screenPosMap[e.id] = { sx: e.sx, sy: e.sy, vis: !!e.vis };
          if (e.vis) {
            const dx = e.sx - 0.5, dy = e.sy - 0.45;
            let score = Math.hypot(dx, dy);
            if (e.id === activeId) score -= 0.08; // gentle hysteresis
            if (activeBubbles.some((b) => b.whoId === e.id)) score -= 0.06; // slight speaking bonus
            if (score < bestScore && score < 0.36) { bestScore = score; bestId = e.id; }
          }
        }
      }
      if (bestId && bestId !== activeId && performance.now() > manualLockUntil) {
        selectResident(bestId, { announce: false, manual: false });
      }
      // v9: Drive live 3D YouTube TV Billboard screen quad from projected sockets
      if (parsed.billboard && window.UnrealTownYouTubeTV && typeof window.UnrealTownYouTubeTV.setScreenQuad === 'function') {
        const bb = parsed.billboard;
        const cw = window.innerWidth || 1280, ch = window.innerHeight || 720;
        const allVis = bb.tl && bb.tr && bb.bl && bb.br && bb.tl[2] && bb.tr[2] && bb.bl[2] && bb.br[2];
        if (allVis) {
          window.UnrealTownYouTubeTV.setScreenQuad(
            { x: bb.tl[0] * cw, y: bb.tl[1] * ch },
            { x: bb.tr[0] * cw, y: bb.tr[1] * ch },
            { x: bb.bl[0] * cw, y: bb.bl[1] * ch },
            { x: bb.br[0] * cw, y: bb.br[1] * ch }
          );
        }
      }
      if (tabChanged) renderTabula();
      renderOverlay();
    } catch (e) {}
  }

  window.__townOnLine = handleTownLine;
  // v11: the engine's TOWNSTATE lines are written to the OPFS log (logs/unrealtownweb.log) but never reach the
  // page console on this build, so the HUD also tails that log for fresh state (screen projections for nameplates).
  (function startOpfsStateTail() {
    if (!navigator.storage || !navigator.storage.getDirectory) return;
    let fh = null, busy = false, lastSeen = '';
    const readTail = async () => {
      if (busy) return;
      busy = true;
      try {
        if (!fh) {
          const root = await navigator.storage.getDirectory();
          const logs = await root.getDirectoryHandle('logs');
          fh = await logs.getFileHandle('unrealtownweb.log');
        }
        const f = await fh.getFile();
        const start = Math.max(0, f.size - 64000);
        const txt = await f.slice(start).text();
        const idx = txt.lastIndexOf('TOWNSTATE ');
        if (idx >= 0) {
          let end = txt.indexOf('\n', idx);
          if (end < 0) end = txt.length;
          const line = txt.slice(idx, end).trim();
          if (line && line !== lastSeen && line.endsWith('}')) { lastSeen = line; handleTownLine(line); }
        }
      } catch (e) { fh = null; }
      busy = false;
    };
    // HEP-42: phones read the OPFS log less often (each read pulls up to 64 KB and decodes it)
    const townMobileHud = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') || new URLSearchParams(location.search).get('android') === '1';
    setInterval(readTail, townMobileHud ? 300 : 120);
    setTimeout(readTail, 800);
  })();

  if (Array.isArray(window.__townLines)) { window.__townLines.forEach(handleTownLine); window.__townLines.length = 0; }
  setInterval(renderOverlay, 400);

  if (window.speechSynthesis && window.speechSynthesis.addEventListener) {
    window.speechSynthesis.addEventListener('voiceschanged', () => { voiceAssignCache = { sig: '', map: {} }; renderTabula(); });
  }

  // Viewport sizing (mobile + desktop)
  function applyViewport() {
    const vv = window.visualViewport;
    const h = Math.round((vv && vv.height) ? vv.height : window.innerHeight);
    const hidden = vv ? Math.max(0, Math.round(window.innerHeight - (vv.offsetTop || 0) - vv.height)) : 0;
    document.documentElement.style.setProperty('--vvb', hidden + 'px');
    document.documentElement.style.setProperty('--vvh', h + 'px');
    document.documentElement.classList.add('any-orientation');
    const rot = document.getElementById('rotate');
    if (rot) { rot.style.display = 'none'; rot.hidden = true; }
    const canvas = document.getElementById('canvas') || document.querySelector('canvas');
    if (canvas) { canvas.style.width = '100%'; canvas.style.height = h + 'px'; }
  }
  applyViewport();
  window.addEventListener('resize', applyViewport);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', applyViewport);

  // Sync Living Town Growth pref from Title Screen when entering town
  window.addEventListener('town-enter', (ev) => {
    unlockSpeech();
    const prefs = (ev && ev.detail) || window.__townTitlePrefs || {};
    setAudioMuted(prefs.soundEnabled === false);
    if (prefs.livingGrowth) setTimeout(() => ue('town grow 1'), 1500);
    if (prefs.micEnabled !== false) { try { toggleMic(true); } catch (e) {} } else { try { toggleMic(false); } catch (e) {} }
  });

  // ---- v12f: auto-hear. Start the continuous mic on Enter Town (or the first gesture in town) unless Joshua turned it off ----
  let micManualOff = false;
  let autoHearDone = false;
  function autoHearStart(reason) {
    try {
      if (autoHearDone || micManualOff || micDesired) { autoHearDone = true; return; }
      const prefs = window.__townTitlePrefs || {};
      if (prefs.micEnabled === false) { autoHearDone = true; return; } // title screen Microphone option unchecked
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return;
      autoHearDone = true;
      unlockSpeech();
      toggleMic(true);
      window.__townAutoHear = { started: true, reason: reason || '' };
    } catch (e) {}
  }
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t && t.closest && t.closest('#ut-enter-btn, .ut-enter-btn')) setTimeout(() => autoHearStart('enter-town'), 0);
  }, true);
  // first gesture inside the town (e.g. title gate skipped) also starts auto-hear once
  const firstGestureAutoHear = (e) => {
    if (autoHearDone) return;
    if (document.querySelector('.ut-title-gate') && !(e.target && e.target.closest && e.target.closest('#ut-enter-btn, .ut-enter-btn'))) return;
    if (e.target && e.target.closest && (e.target.closest('#thMicBtn'))) return; // Mic button itself toggles
    autoHearStart('first-gesture');
  };
  document.addEventListener('pointerdown', firstGestureAutoHear, true);
  document.addEventListener('keydown', firstGestureAutoHear, true);

  // ---- v5b: Character Action Screens (E key / mobile Talk button) ----
  window.__townHudApi = Object.assign(window.__townHudApi || {}, {
    handlePlayerInput: (t) => handlePlayerInput(t),
    isRallyPhrase,
    userHoldsFloor: () => userHoldsFloor(),
    conversationTurns: () => conversationTurns.slice(),
    conjure: (residentId, kind) => conjureObject(getRes(residentId), { kind: kind || null, reason: "test", speak: true }),
    conjureLog: () => conjureLog.slice(),
    base: BASE,
    residents: () => residents.slice(),
    getRes,
    getActive: () => getRes(activeId),
    getState: () => state,
    selectResident: (id) => selectResident(id, { announce: false, manual: true }),
    sayLine,
    buildWittyReply,
    aiPlayerReply,
    appendChatLog,
    unlockSpeech,
    pickFresh,
    playSfx,
    runMiniAlpha,
    getVoicePool: getVoicePoolFor,
    getAssignedVoice,
    getVoiceProfile,
    getVoiceSignature: (res) => getVoiceProfile(res).signature,
    resolveVoiceLineup,
    voiceProfiles: RESIDENT_VOICE_PROFILES,
    getMiniCap: () => miniCap,
    triggerCoBuild: (res) => {
      unlockSpeech();
      const helper = res || residents.find((r) => r.id === 'vex') || getRes(activeId);
      ue('town cmd ' + helper.id + ' come');
      const id1 = 'cobuild_col_' + (++buildCount);
      const id2 = 'cobuild_lamp_' + (++buildCount);
      builtHistory.push(id1, id2);
      ue('town build_ahead ' + id1 + ' column 340 ' + buildYaw + ' 0');
      setTimeout(() => {
        ue('town build_ahead ' + id2 + ' lamp 240 ' + ((buildYaw + 90) % 360) + ' 0');
        playSfx('buildComplete', 0.9);
      }, 380);
      sayLine(helper, pickFresh([
        'On it! Framed a matching gilded column and lantern right beside your build.',
        'Co-Build locked in — your anchor looks clean, so I added support trim and warm light.',
        'Right beside you. Dropped a column and courtyard lantern to tie the whole corner together.'
      ]), { interrupt: true, delayMs: 450 });
    }
  });
  (function loadActionScreen() {
    try {
      const v = '?v=12j';
      if (!document.querySelector('link[data-cas-css]')) {
        const l = document.createElement('link');
        l.rel = 'stylesheet';
        l.href = BASE + 'character-action-screen.css' + v;
        l.setAttribute('data-cas-css', '1');
        document.head.appendChild(l);
      }
      if (!document.querySelector('script[data-cas-js]')) {
        const sc = document.createElement('script');
        sc.src = BASE + 'character-action-screen.js' + v;
        sc.async = false;
        sc.setAttribute('data-cas-js', '1');
        document.head.appendChild(sc);
      }
    } catch (e) {}
  })();


  // ==========================================================================
  // v9: Old 3D Mind Migrator, Non-Forced Inner-Mind Loop (Courtesy + Angry
  //     Interruptions), Draggable Floating Bubbles, Live 3D YouTube Billboard,
  //     and Player Stance / Interact Keybindings
  // ==========================================================================
  const MIND_STORE_KEY = 'unreal_town_minds_v9';
  let mindStore = {};
  try { mindStore = JSON.parse(localStorage.getItem(MIND_STORE_KEY) || '{}') || {}; } catch (e) { mindStore = {}; }

  function saveMindStore() {
    try { localStorage.setItem(MIND_STORE_KEY, JSON.stringify(mindStore)); } catch (e) {}
  }

  function ensureMind(res) {
    if (!mindStore[res.id]) {
      mindStore[res.id] = {
        id: res.id,
        name: res.name,
        mood: 'calm',
        frustration: 0,
        socialUrge: 55 + Math.floor(Math.random() * 25),
        creativeItch: 50 + Math.floor(Math.random() * 35),
        innerThought: res.memory || 'Taking in the sunlight over the plaza.',
        memories: [res.memory || 'Arrived at Gilded Steel Town.'],
        migratedFrom3d: false
      };
    }
    return mindStore[res.id];
  }

  // 1. Non-destructive Old 3D Section Mind Migrator (localStorage + salvaged-minds.json)
  (function migrateOld3dMinds() {
    let migratedCount = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || k === MIND_STORE_KEY) continue;
        if (/^(pets_|agentHouse|miniWalker|tp_|mind_|telephantim)/i.test(k)) {
          const val = localStorage.getItem(k);
          if (!val) continue;
          residents.forEach((r) => {
            if (k.toLowerCase().includes(r.id) || val.toLowerCase().includes(r.id)) {
              const m = ensureMind(r);
              if (!m.migratedFrom3d) {
                m.memories.push('Carried over from old 3D site (' + k + ').');
                m.migratedFrom3d = true;
                migratedCount++;
              }
            }
          });
        }
      }
    } catch (e) {}
    fetch(BASE + 'browser-mind/salvaged-minds.json').then((r) => r.ok ? r.json() : null).then((salv) => {
      if (!salv) return;
      const entries = Array.isArray(salv) ? salv : (salv.residents || salv.minds || Object.values(salv));
      if (Array.isArray(entries)) {
        entries.forEach((entry) => {
          const eid = String((entry && (entry.id || entry.name)) || '').toLowerCase();
          const res = residents.find((r) => r.id === eid || r.name.toLowerCase() === eid);
          if (res) {
            const m = ensureMind(res);
            if (entry.memory && !m.memories.includes(entry.memory)) m.memories.push(entry.memory);
            if (Array.isArray(entry.memories)) {
              entry.memories.slice(0, 4).forEach((mem) => {
                const txt = typeof mem === 'string' ? mem : (mem && mem.text);
                if (txt && !m.memories.includes(txt)) m.memories.push(txt);
              });
            }
            m.migratedFrom3d = true;
          }
        });
        saveMindStore();
      }
    }).catch(() => {});
    residents.forEach(ensureMind);
    saveMindStore();
    window.__townMindStore = mindStore;
  })();

  // Inject live Inner Thought readout into Resident Tabula whenever it renders
  const _origRenderTabula = renderTabula;
  renderTabula = function () {
    _origRenderTabula();
    try {
      const res = getRes(activeId);
      if (!res) return;
      const m = ensureMind(res);
      const tabPanel = $('#thTabulaBody') || $('#thTabula');
      if (!tabPanel) return;
      let thoughtEl = $('#thInnerThoughtBox');
      if (!thoughtEl) {
        thoughtEl = document.createElement('div');
        thoughtEl.id = 'thInnerThoughtBox';
        thoughtEl.style.cssText = 'margin-top:8px;padding:8px 10px;border-radius:8px;background:rgba(27,40,64,0.72);border:1px solid rgba(212,163,74,0.35);font-size:12px;color:#E8DCC4;line-height:1.4;';
        tabPanel.appendChild(thoughtEl);
      }
      const cvName = (m.chosenVoice && m.chosenVoice.voiceName) ? m.chosenVoice.voiceName.replace(/Microsoft |Google |Online \(Natural\) - English \(United States\)/g, '').trim() : 'Choosing voice...';
      thoughtEl.innerHTML = '<div style="font-size:10px;letter-spacing:0.08em;text-transform:uppercase;color:#D4A34A;margin-bottom:3px;">Inner Thought · Mood: ' + esc(m.mood) + '</div>' +
        '<div>“' + esc(m.innerThought) + '”</div>' +
        '<div style="margin-top:4px;font-size:10px;color:#9BBFD4;">Voice: ' + esc(cvName) + ' · Memories: ' + m.memories.length + (m.migratedFrom3d ? ' · 3D Mind Preserved' : '') + '</div>';
    } catch (e) {}
  };

  // 2. Non-Forced Inner-Mind Loop (free choice to speak or stay quiet, courtesy + angry interruptions)

  // ---- v9b: Live AI minds (localhost Ollama -> WebGPU -> WASM SmolLM2-135M) for every spoken turn ----
  let townBrain = null;
  let townBrainInit = null;
  const peerHistory = [];
  const recentAiLines = [];
  window.__townAiLog = [];
  function ensureTownBrain() {
    if (townBrainInit) return townBrainInit;
    townBrainInit = import(BASE + 'browser-mind/native-ai-brain.js?v=44a').then(async (mod) => {
      townBrain = new mod.NativeBrowserAiBrain({ onProgress: (p) => { window.__townBrainStatus = p && p.text; } });
      try { if (banterPack && townBrain.setBanterPack) townBrain.setBanterPack(banterPack); } catch (e) {}
      try { await townBrain.init(); } catch (e) {}
      window.__townBrain = townBrain;
      try { if (mod.EvolvingPhilosophy && !townPhilosophy) { townPhilosophy = new mod.EvolvingPhilosophy(); window.__townPhilosophy = townPhilosophy; applyResonanceCue(); } } catch (e) {}
      return townBrain;
    }).catch(() => null);
    return townBrainInit;
  }
  function townContextText() {
    const bits = [];
    try {
      if (tvPlaying) bits.push('The Council TV / YouTube billboard is playing right now.');
      if (state && state.billboard) bits.push('The big YouTube billboard stands on the east plaza.');
      if (builtHistory && builtHistory.length) bits.push('Recent builds and sculptures in town: ' + builtHistory.slice(-4).join(', ') + '.');
      if (state && Array.isArray(state.p)) bits.push(((window.__townVisitorName || 'Joshua')) + ' (the visitor) is walking around the plaza.');
    } catch (e) {}
    return bits.join(' ');
  }
  // v10: weird dream-house interiors - give indoor residents something odd to riff on
  const WEIRD_INTERIOR_HINTS = [
    'You are indoors in one of the dream-house homes: the furniture and relics are floating a foot off the floor, slowly turning and bobbing.',
    'You are indoors: you just stepped through the shimmering ember-gold and ice-silver Mind Veil in the doorway, and it hummed softly as you crossed.',
    'You are indoors, and the room feels strangely bigger on the inside than the house looks from outside.',
    'You are indoors: the lights inside are slowly drifting between warm ember-gold and cool ice-silver, and a chair is hovering nearby like it forgot gravity.'
  ];
  function weirdInteriorHint(res) {
    if (!res) return '';
    if (res.id === 'muse') return 'You can drift straight through building walls and Mind Veils, leaving a little shard shimmer behind you.';
    if (!res.indoors) return '';
    const k = (String(res.id || '').length + Math.floor(Date.now() / 45000)) % WEIRD_INTERIOR_HINTS.length;
    const owner = res.insideOf ? ' (inside ' + res.insideOf + "'s home)" : '';
    return WEIRD_INTERIOR_HINTS[k].replace('indoors', 'indoors' + owner) + ' Riff on the weirdness playfully if it fits.';
  }
  function ctxFor(res) {
    const m = ensureMind(res);
    return {
      id: res.id, name: res.name, kind: res.isSprite ? 'Sprite' : 'woman',
      temperament: res.memory || 'warm, curious', mood: m.mood || 'calm',
      doing: res.statusLabel || 'enjoying the town', dayGoal: 'enjoy the living town', bondTele: 80,
      tvPlaying: tvPlaying ? 'a track on the Council TV' : '',
      recentMemories: (m.memories || []).slice(-6),
      recentLines: recentAiLines.slice(-10),
      indoors: !!res.indoors, indoorHint: weirdInteriorHint(res) + (townPhilosophy ? ' ' + townPhilosophy.promptFor(res.id) : '')
    };
  }
  function rememberAiLine(res, line, partnerName) {
    recentAiLines.push(line);
    if (recentAiLines.length > 30) recentAiLines.shift();
    window.__townRecentLines = recentAiLines.map((x) => ({ line: x }));
    try { const m = ensureMind(res); if (line) { m.memories.push((partnerName ? 'Said to ' + partnerName + ': ' : 'Said: ') + line); if (m.memories.length > 24) m.memories = m.memories.slice(-24); } saveMindStore(); } catch (e) {}
  }
  async function aiPeerLine(actor, partner, topicHint, heated) {
    const brain = await ensureTownBrain();
    if (!brain || !brain.ready) return null;
    try {
      const hist = peerHistory.slice(-8);
      const turn = await brain.generatePeerTurn(ctxFor(actor), ctxFor(partner), hist, (topicHint || '') + ' ' + townContextText() + (heated ? ' You feel fired up and are cutting in.' : ''));
      const src = turn && turn.source ? String(turn.source) : '';
      window.__townAiLog.push({ kind: 'peer', from: actor.id, to: partner.id, source: src, backend: brain.backend, reply: turn && turn.reply });
      if (!turn || !turn.reply || /fallback/.test(src)) return null;
      peerHistory.push({ speakerId: actor.id, speakerName: actor.name, line: turn.reply });
      if (peerHistory.length > 16) peerHistory.shift();
      if (turn.thought) ensureMind(actor).innerThought = turn.thought;
      rememberAiLine(actor, turn.reply, partner.name);
      philoObserve('peer', actor.id, (turn.reply || '') + ' ' + (partner.name || ''));
      return turn.reply;
    } catch (e) { return null; }
  }
  async function aiPlayerReply(res, userText, dialogue) {
    philoObserve('joshua', res && res.id, userText);
    const brain = await ensureTownBrain();
    if (!brain || !brain.ready) return null;
    try {
      const extra = townContextText() + (recentAiLines.length ? ' Recent things said in town: ' + recentAiLines.slice(-10).map((x) => '"' + x + '"').join(' ') : '');
      const dlg = Object.assign({ addressedTo: res.name, history: conversationTurns.slice(0, -1).slice(-6) }, dialogue || {});
      const d = await brain.thinkAndReply(ctxFor(res), userText, extra, dlg);
      window.__townAiLog.push({ kind: 'player', to: res.id, backend: brain.backend, reply: d && d.reply, thought: d && d.thought });
      if (!d || !d.reply) return null;
      if (d.thought) ensureMind(res).innerThought = d.thought;
      rememberAiLine(res, d.reply, 'Joshua');
      peerHistory.push({ speakerId: 'player', speakerName: 'Joshua', line: userText });
      peerHistory.push({ speakerId: res.id, speakerName: res.name, line: d.reply });
      return d.reply;
    } catch (e) { return null; }
  }
  setTimeout(ensureTownBrain, 1500);

  const ORGANIC_THOUGHTS = [
    'Wondering how the sunlight hits the reflective towers from the east bench.',
    'Feeling like sitting quietly by the Spire for a bit — no need to say anything yet.',
    'Thinking about layering a deeper bassline on Mini Alpha soon.',
    'Noticing how clear the doorways are now; might head inside to check the lounge.',
    'Curious what track Joshua might throw up on the YouTube billboard next.',
    'Getting an itch to sculpt a tall gilded monolith near the courtyard edge.'
  ];
  const ORGANIC_BANTER = [
    (a, b) => 'Hey ' + b.name + ', did you see how clean those skyline towers reflect the plaza?',
    (a, b) => b.name + ', I might head over to Mini Alpha in a minute if you want to layer a part.',
    (a, b) => 'Feels good having the perimeter walls up, ' + b.name + ' — whole courtyard feels anchored now.',
    (a, b) => 'Quiet stretch out here, ' + b.name + '. I like just watching the Sprites loop the Spire.'
  ];
  const HEATED_INTERRUPTS = [
    (a, b) => 'Hold on ' + b.name + ' — sorry to cut in, but we need more brass on that beat right now!',
    (a, b) => 'Wait a second ' + b.name + ', you cannot tell me that sculpture leans left — look at it from the Spire!'
  ];


  // ---- HEP-47: lively, self-driven conversation threads (no interrupting) ----
  // After a being speaks, nearby beings feel a strong urge to answer. Threads run 4-8 replies
  // (sometimes longer when they are into it), each reply waits until the current speaker has
  // finished, and every line still comes from the resident's own AI mind (no canned lines).
  const hep47 = { active: false, turns: 0, target: 0, lastSpeaker: null, lastPartner: null, lastLineAt: 0, threads: 0, replies: 0, started: 0 };
  window.__townChatter47 = hep47;
  function hep47ThreadBusy() { return hep47.active && (Date.now() - hep47.lastLineAt < 30000); }
  function hep47VoiceBusy() {
    try { if (window.speechSynthesis && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) return true; } catch (e) {}
    return false;
  }
  function hep47Dist(a, b) {
    try {
      const st = state; if (!st || !Array.isArray(st.beings)) return null;
      const pa = st.beings.find((x) => x && x.id === a.id), pb = st.beings.find((x) => x && x.id === b.id);
      if (!pa || !pb || !Array.isArray(pa.at) || !Array.isArray(pb.at)) return null;
      return Math.hypot(pa.at[0] - pb.at[0], pa.at[1] - pb.at[1]);
    } catch (e) { return null; }
  }
  function hep47PickResponder(speaker, preferred) {
    const humans = residents.filter((r) => r && !r.isSprite && r.id !== speaker.id);
    if (!humans.length) return null;
    // Prefer beings near the speaker; a third being sometimes jumps into the thread.
    const scored = humans.map((r) => { const d = hep47Dist(speaker, r); return { r, d: d == null ? 900 : d }; }).sort((a, b) => a.d - b.d);
    const near = scored.filter((x) => x.d <= 1400).map((x) => x.r);
    const pool = near.length ? near : scored.slice(0, 3).map((x) => x.r);
    if (preferred && preferred.id !== speaker.id && pool.includes(preferred) && Math.random() < 0.7) return preferred;
    const others = pool.filter((r) => r.id !== (hep47.lastSpeaker && hep47.lastSpeaker.id));
    const pick = (others.length ? others : pool);
    return pick[Math.floor(Math.random() * Math.min(pick.length, 3))];
  }
  function hep47WhenFree(fn, tries) {
    tries = tries || 0;
    if (document.visibilityState !== 'visible' && tries > 40) return fn(false);
    if ((hep47VoiceBusy() || userHoldsFloor() || document.visibilityState !== 'visible') && tries < 60) {
      setTimeout(() => hep47WhenFree(fn, tries + 1), 450);
      return;
    }
    fn(true);
  }
  function hep47StartThread(speaker, partner, line) {
    if (!speaker) return;
    if (hep47.active && Date.now() - hep47.lastLineAt < 30000) return;
    hep47.active = true; hep47.turns = 1; hep47.threads++;
    hep47.target = 4 + Math.floor(Math.random() * 5); // 4-8 replies on this topic
    if (Math.random() < 0.25) hep47.target += 1 + Math.floor(Math.random() * 3); // they want to keep going
    hep47.lastSpeaker = speaker; hep47.lastPartner = partner; hep47.lastLineAt = Date.now();
    hep47.started = Date.now();
    setTimeout(() => hep47NextTurn(partner), 1200);
  }
  function hep47NextTurn(preferred) {
    if (!hep47.active) return;
    if (Date.now() - hep47.lastLineAt > 45000) { hep47.active = false; return; }
    hep47WhenFree((ok) => {
      if (!ok || !hep47.active) { hep47.active = false; return; }
      const speaker = hep47.lastSpeaker;
      // Natural wind-down: once past the target, or occasionally earlier, they let the topic rest.
      const over = hep47.turns >= hep47.target;
      if (over || (hep47.turns >= 3 && Math.random() < 0.08)) { hep47.active = false; return; }
      const responder = hep47PickResponder(speaker, preferred === speaker ? hep47.lastPartner : preferred);
      if (!responder) { hep47.active = false; return; }
      // Strong urge to answer, but still their choice: nearby beings answer ~90% of the time.
      const d = hep47Dist(speaker, responder);
      const urge = d != null && d <= 1400 ? 0.92 : 0.78;
      if (Math.random() > urge) { hep47.active = false; return; }
      const topic = (window.__townTopicHold && window.__townTopicHold.state && window.__townTopicHold.state().topic) || '';
      const hint = 'replying to ' + speaker.name + ' in an ongoing conversation, turn ' + (hep47.turns + 1) + '. React to what ' + speaker.name + ' just said with your own opinion' + (topic ? ('; stay on the topic: ' + topic) : '') + '.';
      aiPeerLine(responder, speaker, hint, false).then((r2) => {
        if (!hep47.active) return;
        if (!r2) { hep47.active = false; return; }
        hep47WhenFree((ok2) => {
          if (!ok2 || !hep47.active) { hep47.active = false; return; }
          sayLine(responder, r2, { interrupt: false, delayMs: 250 });
          hep47.turns++; hep47.replies++;
          hep47.lastPartner = speaker; hep47.lastSpeaker = responder; hep47.lastLineAt = Date.now();
          setTimeout(() => hep47NextTurn(speaker), 1400 + Math.floor(Math.random() * 1200));
        });
      }).catch(() => { hep47.active = false; });
    });
  }
  function scheduleOrganicMindTick() {
    const nextMs = 2200 + Math.floor(Math.random() * 1800); // HEP-47: was 3800-6400
    setTimeout(() => {
      try {
        if (document.visibilityState === 'visible' && residents.length > 1) {
          const humans = residents.filter((r) => !r.isSprite);
          const actor = humans[Math.floor(Math.random() * humans.length)];
          const m = ensureMind(actor);
          const roll = Math.random();
          // HEP-47: ~14% of the time they freely choose to stay quiet, think, roam, or sit; the rest they talk or create
          if (roll < 0.14) {
            m.innerThought = ORGANIC_THOUGHTS[Math.floor(Math.random() * ORGANIC_THOUGHTS.length)];
            m.mood = roll < 0.24 ? 'reflective' : 'calm';
            m.frustration = Math.max(0, m.frustration - 10);
          } else if (roll < 0.40) {
            // Creative itch: any resident may conjure a varied object at a chill pace (Mini Alpha only rarely).
            m.innerThought = 'Feeling like crafting something new for the courtyard.';
            m.mood = 'inspired';
            if (activeBubbles.length < 2) {
              const nowMs = Date.now();
              if (nowMs - lastMiniAlphaAt > MINI_ALPHA_AUTO_COOLDOWN_MS && Math.random() < 0.2) {
                runMiniAlpha(actor, 'autonomous plaza jam');
                m.memories.push('Jammed on Mini Alpha and set a sculpture on the plaza ring.');
              } else if (false) {
                const made = conjureObject(actor, { reason: 'organic' });
                if (made) m.memories.push('Conjured a ' + made.label + ' for the courtyard.');
              }
            }
          } else {
            // Choose to speak to another resident — with common courtesy unless heated/angry!
            const others = humans.filter((r) => r.id !== actor.id);
            const partner = others[Math.floor(Math.random() * others.length)];
            const someoneSpeaking = hep47ThreadBusy() || activeBubbles.length >= 2 || (window.speechSynthesis && window.speechSynthesis.speaking) || userHoldsFloor();
            if (Math.random() < 0.14) m.frustration = Math.min(100, m.frustration + 45);
            const isHeated = m.frustration >= 65;
            if (!someoneSpeaking) {
              m.mood = 'social';
              m.innerThought = 'Felt like chatting with ' + partner.name + ' out in the courtyard.';
              aiPeerLine(actor, partner, 'casual courtyard chat', false).then((ai) => {
                const line = ai; if (!line) return;
                showBubbleAndSpeak(actor, line, { interrupt: false });
                // partner answers in turn (courtesy) when the AI is live
                if (ai) hep47StartThread(actor, partner, line); // HEP-47: nearby beings keep the back-and-forth going
              });
              m.memories.push('Chatted with ' + partner.name + '.');
            } else if (false && isHeated) {
              // HEP-47: no interrupting; heated beings wait their turn and answer once the speaker finishes
              // Heated interruption!
              m.mood = 'fired up';
              m.frustration = 20;
              m.innerThought = 'Got fired up and jumped right into ' + partner.name + '’s point.';
              aiPeerLine(actor, partner, 'heated interruption', true).then((ai) => {
                const line = ai || HEATED_INTERRUPTS[Math.floor(Math.random() * HEATED_INTERRUPTS.length)](actor, partner);
                showBubbleAndSpeak(actor, line, { interrupt: true });
              });
              m.memories.push('Interrupted ' + partner.name + ' mid-thought.');
            } else {
              // Common courtesy: wait quietly instead of talking over someone
              m.mood = 'attentive';
              m.innerThought = 'Waiting politely for ' + partner.name + ' to finish speaking.';
            }
          }
          if (m.memories.length > 24) m.memories = m.memories.slice(-24);
          saveMindStore();
          if (actor.id === activeId) renderTabula();
        }
      } catch (e) {}
      scheduleOrganicMindTick();
    }, nextMs);
  }
  scheduleOrganicMindTick();

  // 3. Draggable & Droppable Floating Speech Bubbles (pins where dropped for bubble lifetime, hides tail while pinned)
  (function enableBubbleDrag() {
    let drag = null;
    document.addEventListener('pointerdown', (e) => {
      const bub = e.target && e.target.closest ? e.target.closest('.th-bubble') : null;
      if (!bub) return;
      const whoId = bub.getAttribute('data-bubble-id');
      if (!whoId) return;
      const bObj = activeBubbles.find((x) => x.whoId === whoId);
      if (!bObj) return;
      const rect = bub.getBoundingClientRect();
      const startX = rect.left + rect.width * 0.5;
      const startY = rect.bottom + 36;
      drag = { bObj, sx: e.clientX, sy: e.clientY, startX, startY };
      bub.style.cursor = 'grabbing';
      e.stopPropagation();
    });
    document.addEventListener('pointermove', (e) => {
      if (!drag) return;
      drag.bObj.pinned = {
        x: Math.round(drag.startX + (e.clientX - drag.sx)),
        y: Math.round(drag.startY + (e.clientY - drag.sy))
      };
      renderOverlay();
    });
    document.addEventListener('pointerup', () => { drag = null; });
  })();

  // 4. Mount Live 3D YouTube TV Billboard Controller
  (function mountBillboardTV() {
    try {
      const cssId = 'ut-yt-tv-css';
      if (!document.getElementById(cssId)) {
        const l = document.createElement('link');
        l.id = cssId;
        l.rel = 'stylesheet';
        l.href = BASE + 'props/interactive-tv/interactive-youtube-tv.css?v=9';
        document.head.appendChild(l);
      }
      import(BASE + 'props/interactive-tv/interactive-youtube-tv.js?v=9').then((mod) => {
        if (mod && mod.UnrealTownYouTubeTV && !window.UnrealTownYouTubeTV) {
          const tv = new mod.UnrealTownYouTubeTV({ container: document.body });
          tv.mount();
          window.UnrealTownYouTubeTV = tv;
        }
      }).catch(() => {});
    } catch (e) {}
  })();

  // 5. Player Stance (Crouch, Prone, Jump) & Bench Sit Keybindings
  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable)) return;
    if (e.code === 'KeyC' && !e.ctrlKey && !e.metaKey) { ue('town stance toggle_crouch'); }
    else if ((e.code === 'KeyX' || e.code === 'KeyZ') && !e.ctrlKey && !e.metaKey) { ue('town stance toggle_prone'); }
    else if (e.code === 'Space') { ue('town jump'); }
    else if (e.code === 'KeyF' && !e.ctrlKey && !e.metaKey) { ue('town sit_player'); }
  });


  // 6. Let each resident choose and persist their own distinct voice based on personality/temperament
  function assignSelfChosenVoices() {
    if (!window.speechSynthesis || typeof window.speechSynthesis.getVoices !== 'function') return;
    const all = window.speechSynthesis.getVoices() || [];
    const pool = all.filter((v) => /en/i.test(v.lang || '')) .length ? all.filter((v) => /en/i.test(v.lang || '')) : all;
    if (!pool.length) return;
    const taken = new Set();
    let changed = false;
    residents.forEach((r, idx) => {
      const m = ensureMind(r);
      if (m.chosenVoice && m.chosenVoice.voiceName && pool.some((v) => v.name === m.chosenVoice.voiceName) && !taken.has(m.chosenVoice.voiceName)) {
        taken.add(m.chosenVoice.voiceName);
        return;
      }
      // Resident picks a distinct voice matching their vibe (avoiding duplicates when pool allows)
      const avail = pool.filter((v) => !taken.has(v.name));
      const list = avail.length ? avail : pool;
      const hash = (r.id.charCodeAt(0) * 31 + r.name.length * 17 + idx * 7) % list.length;
      const chosen = list[hash];
      if (chosen) {
        taken.add(chosen.name);
        m.chosenVoice = { voiceName: chosen.name, pitch: r.pitch || 1.0, rate: r.rate || 1.0 };
        changed = true;
      }
    });
    if (changed) { saveMindStore(); renderTabula(); }
  }
  assignSelfChosenVoices();
  if (window.speechSynthesis && window.speechSynthesis.addEventListener) {
    window.speechSynthesis.addEventListener('voiceschanged', assignSelfChosenVoices);
  }


  // ==========================================================================
  // v10: Living Shard Muse — voice/text morph commands, Tabula morph controls,
  //      autonomous morphs on Muse's own whim, [morph:<form>] tag support
  // ==========================================================================
  let museForm = 'charm';
  const MUSE_FORMS = ['charm', 'lantern', 'blade', 'sentinel', 'owl', 'spire', 'orb', 'dragon', 'crown', 'star', 'mirror', 'guitar', 'ship'];
  function cleanForm(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9 _-]/g, '').replace(/\b(please|now|for me|next|instead)\b/g, '').trim().replace(/\s+/g, '_').slice(0, 32);
  }
  function parseMuseMorph(text) {
    const t = String(text || '').trim();
    const m = t.match(/\b(?:turn|change|morph|transform|shapeshift|shift|become|switch)\s+(?:your\s*self\s+)?(?:yourself\s+)?(?:in)?to\s+(?:a|an|the)?\s*([a-z0-9][a-z0-9 '\-]{0,40})/i)
      || t.match(/\bbe(?:come)?\s+(?:a|an)\s+([a-z0-9][a-z0-9 '\-]{0,40})/i);
    if (m) {
      const mentionsMuse = /\bmuse\b/i.test(t);
      if (mentionsMuse || activeId === 'muse' || /\b(morph|shapeshift)\b/i.test(t)) return { form: cleanForm(m[1]) || 'charm' };
    }
    if (/\bmuse\b.*\bshapeshift\b|\bshapeshift\b.*\bmuse\b/i.test(t)) return { form: MUSE_FORMS[Math.floor(Math.random() * MUSE_FORMS.length)] };
    return null;
  }
  function playMuseChime() {
    try { if (townAudio && audioOn && typeof townAudio.play === 'function') { townAudio.play('uiConfirm', 0.7); return; } } catch (e) {}
    try { playSfx('uiConfirm', 0.7); } catch (e) {}
  }
  function doMuseMorph(form, who) {
    const f = cleanForm(form) || 'charm';
    museForm = f;
    ue('town muse_morph ' + f + ' ' + f.replace(/_/g, ' '));
    ue('town muse_come');
    playMuseChime();
    const mr = residents.find((x) => x.id === 'muse');
    if (mr) {
      mr.statusLabel = 'Hovering charm · form: ' + f.replace(/_/g, ' ');
      try { const m = ensureMind(mr); m.form = f; m.memories.push((who === 'muse' ? 'Chose to morph into ' : 'Morphed into ') + f.replace(/_/g, ' ') + (who && who !== 'muse' && who !== 'joshua' ? ' (' + who + ')' : '') + '.'); } catch (e) {}
    }
    if (activeId === 'muse') renderTabula();
    return f;
  }
  function extractMorphTag(text) {
    const m = String(text || '').match(/\[morph:\s*([^\]]+)\]/i);
    return m ? cleanForm(m[1]) : null;
  }
  window.__townMuse = { morph: (f) => doMuseMorph(f, 'api'), form: () => museForm, forms: MUSE_FORMS.slice() };

  // Strip [morph:...] tags from any displayed/spoken bubble, and trigger the morph
  const _origShowBubble = showBubbleAndSpeak;
  showBubbleAndSpeak = function (res, text, opts) {
    const tag = extractMorphTag(text);
    const clean = String(text || '').replace(/\[morph:\s*[^\]]+\]/gi, '').trim();
    if (tag && res && res.id === 'muse') doMuseMorph(tag, 'muse');
    return _origShowBubble(res, clean, opts);
  };

  // Tabula: Muse form readout + quick morph buttons + input
  const _tabBeforeMuse = renderTabula;
  renderTabula = function () {
    _tabBeforeMuse();
    try {
      if (activeId !== 'muse') return;
      const body = $('#thTabulaBody');
      if (!body) return;
      let box = $('#thMuseBox');
      if (!box) { box = document.createElement('div'); box.id = 'thMuseBox'; body.appendChild(box); }
      box.style.cssText = 'margin-top:8px;padding:8px 10px;border-radius:8px;background:rgba(27,40,64,0.72);border:1px solid rgba(232,162,60,0.45);font-size:12px;color:#E8DCC4;';
      box.innerHTML = '<div style="font-size:10px;letter-spacing:0.08em;text-transform:uppercase;color:#E8A23C;margin-bottom:4px;">Muse · Living Shard Charm · Current form: ' + esc(museForm.replace(/_/g, ' ')) + '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:5px">' + MUSE_FORMS.map((f) => '<button class="th-chip' + (f === museForm ? ' is-active' : '') + '" data-muse-form="' + f + '">' + f + '</button>').join('') + '</div>' +
        '<div style="display:flex;gap:4px"><input id="thMuseInput" type="text" maxlength="32" placeholder="Morph into anything… (e.g. phoenix)" style="flex:1;min-width:0"><button class="th-chip" id="thMuseGo">Morph</button></div>';
    } catch (e) {}
  };
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('[data-muse-form], #thMuseGo') : null;
    if (!b) return;
    let f = b.getAttribute('data-muse-form');
    if (!f) { const inp = $('#thMuseInput'); f = inp ? inp.value : ''; }
    if (!f) return;
    const form = doMuseMorph(f, 'joshua');
    const mr = getRes('muse');
    aiPlayerReply(mr, 'Joshua asked you to morph into a ' + form.replace(/_/g, ' ') + '. You just did. React in character.').then((ai) => sayLine(mr, ai || ('Shards swirling — I am a ' + form.replace(/_/g, ' ') + ' now!'), { interrupt: true }));
  });
  ['keydown', 'keyup', 'keypress'].forEach((t) => document.addEventListener(t, (e) => { if (e.target && e.target.id === 'thMuseInput') { e.stopPropagation(); if (t === 'keydown' && e.key === 'Enter') { e.preventDefault(); const g = $('#thMuseGo'); if (g) g.click(); } } }, true));

  // Autonomous morphs on Muse's own whim during inner-mind ticks (rare, never forced)
  setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    if (Math.random() > 0.22) return;
    let pool = MUSE_FORMS.concat(['ani', 'vessa', 'phoenix', 'fountain', 'hourglass']);
    try { if (townPhilosophy && Math.random() < 0.65) { const pref = townPhilosophy.preferredMuseForms(); if (pref.length) pool = pref; } } catch (e) {}
    const f = pool[Math.floor(Math.random() * pool.length)];
    if (f === museForm) return;
    doMuseMorph(f, 'muse');
    const mr = residents.find((x) => x.id === 'muse');
    if (mr && activeBubbles.length < 2 && Math.random() < 0.6) {
      aiPeerLine(mr, residents.find((x) => x.id === 'ani') || mr, 'Muse just chose to morph into a ' + f.replace(/_/g, ' ') + ' on its own whim; describe the feeling in character', false).then((ai) => {
        if (ai) showBubbleAndSpeak(mr, ai, { interrupt: false });
      });
    }
  }, 26000);


  // ==========================================================================
  // v10c: Evolving Correspondence & Philosophy wiring (persistent in localStorage)
  // ==========================================================================
  var townPhilosophy = null;
  const philoIndoors = {};
  let philoLastReflectAt = 0;
  function philoObserve(kind, residentId, text) {
    try { if (!townPhilosophy) return; townPhilosophy.observe(kind, residentId, text); applyResonanceCue(); } catch (e) {}
  }
  const RESONANCE_CUES = {
    harmony: { color: '#E8C36A', glow: 'rgba(232,195,106,0.35)' },
    flux: { color: '#9FD3E8', glow: 'rgba(159,211,232,0.35)' },
    inquiry: { color: '#C9D3DE', glow: 'rgba(201,211,222,0.32)' },
    defiance: { color: '#B5453F', glow: 'rgba(181,69,63,0.35)' },
    wonder: { color: '#FFB05A', glow: 'rgba(255,176,90,0.38)' }
  };
  function applyResonanceCue() {
    try {
      if (!townPhilosophy) return;
      const r = townPhilosophy.dominantResonance();
      const cue = RESONANCE_CUES[r] || RESONANCE_CUES.wonder;
      document.documentElement.style.setProperty('--town-resonance', cue.color);
      document.documentElement.style.setProperty('--town-resonance-glow', cue.glow);
      document.documentElement.setAttribute('data-town-resonance', r);
      let chip = document.getElementById('thResonanceChip');
      if (!chip) {
        chip = document.createElement('div');
        chip.id = 'thResonanceChip';
        chip.style.cssText = 'position:fixed;left:12px;bottom:10px;z-index:40;font:600 11px/1.2 system-ui,sans-serif;letter-spacing:0.08em;text-transform:uppercase;padding:4px 9px;border-radius:10px;pointer-events:none;opacity:0.82;background:rgba(26,35,56,0.55);transition:color 2.5s ease,box-shadow 2.5s ease,border-color 2.5s ease;border:1px solid transparent;';
        document.body.appendChild(chip);
      }
      chip.textContent = 'Town resonance · ' + r;
      chip.style.color = cue.color;
      chip.style.borderColor = cue.color;
      chip.style.boxShadow = '0 0 14px ' + cue.glow;
    } catch (e) {}
  }
  // Load the philosophy engine early (independent of the AI model download)
  import(BASE + 'browser-mind/native-ai-brain.js?v=44a').then((mod) => {
    if (mod.EvolvingPhilosophy && !townPhilosophy) { townPhilosophy = new mod.EvolvingPhilosophy(); window.__townPhilosophy = townPhilosophy; applyResonanceCue(); }
  }).catch(() => {});
  window.__townPhilosophyApi = {
    snapshot: () => (townPhilosophy ? townPhilosophy.snapshot() : null),
    observe: (kind, id, text) => { philoObserve(kind, id, text); return townPhilosophy ? townPhilosophy.snapshot() : null; },
    nextLine: (id, partner) => (townPhilosophy ? townPhilosophy.nextLine(id, partner) : null)
  };

  // Player chat always feeds the evolving philosophy, even for action commands
  const _philoHandleInput = handlePlayerInput;
  handlePlayerInput = function (raw) {
    try { philoObserve('joshua', activeId, raw); } catch (e) {}
    return _philoHandleInput(raw);
  };

  // Mind Veil crossings: watch each resident's indoors flag in the engine state
  window.addEventListener('townstate', () => {});
  setInterval(() => {
    try {
      const beings = (state && Array.isArray(state.beings)) ? state.beings : [];
      for (const b of beings) {
        const was = philoIndoors[b.id];
        const now = !!b.indoors;
        if (was !== undefined && was !== now) philoObserve('veil', b.id, now ? 'crossed the Mind Veil into the dream-house interior' : 'crossed the Mind Veil back outside');
        philoIndoors[b.id] = now;
      }
    } catch (e) {}
  }, 3000);

  // Occasional organic philosophical reflection from a resident (fresh line every time, chill pace)
  setInterval(() => {
    try {
      if (!townPhilosophy || document.visibilityState !== 'visible' || activeBubbles.length >= 2) return;
      if (Date.now() - philoLastReflectAt < 70000 || Math.random() > 0.45) return;
      const humans = residents.filter((r) => !r.isSprite && r.id !== 'muse');
      if (!humans.length) return;
      const a = humans[Math.floor(Math.random() * humans.length)];
      const others = humans.filter((r) => r.id !== a.id);
      const b = others[Math.floor(Math.random() * others.length)];
      const line = townPhilosophy.nextLine(a.id, b ? b.name : 'friend');
      if (!line) return;
      philoLastReflectAt = Date.now();
      showBubbleAndSpeak(a, line, { interrupt: false });
      philoObserve('peer', a.id, line);
    } catch (e) {}
  }, 23000);

  renderTabula();
  renderOverlay();

  // ==========================================================================
  // v12: Per-Resident Memory + Instant Corrections + 15-command adaptive router
  // ==========================================================================
  (function v12Learning() {
    let L = null;
    const learnReady = import(BASE + 'resident-learn.js?v=12').then((m) => {
      L = window.TownLearn || null;
      if (L) L.setHooks({ residents: () => residents, activeId: () => activeId });
      return L;
    }).catch(() => null);
    window.__townLearnReady = learnReady;

    const logCmd = (e) => { window.__townCmdLog = (window.__townCmdLog || []).concat([Object.assign({ at: Date.now() }, e)]).slice(-40); };
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const isSpriteOrMuse = (r) => r && (r.isSprite || r.id === 'muse');
    const everyoneWord = (t) => /\b(everyone|everybody|every one|all of you|you all|y'all|yall|guys|folks|all of us)\b/i.test(t);

    // ---- scope: named resident > "everyone" > most recent resident Joshua spoke to > selected ----
    function scopeOf(text, forcedId) {
      if (forcedId) { const r = residents.find((x) => x.id === forcedId); if (r) return { ids: [r.id], all: false, res: r }; }
      if (everyoneWord(text)) return { ids: residents.map((r) => r.id), all: true, res: null };
      const tl = ' ' + String(text).toLowerCase() + ' ';
      // for "talk to X" the named resident after the verb is the target of the visit, not the addressee
      const talkM = tl.match(/\b(?:talk|chat|speak|go see|visit|hang out)\s+(?:to|with)?\s*([a-z]+)/);
      for (const r of residents) {
        const n = String(r.name || '').toLowerCase();
        if (!n) continue;
        const re = new RegExp('\\b' + n + '\\b', 'g');
        let m, count = 0, asTalkTarget = 0;
        while ((m = re.exec(tl))) { count++; if (talkM && talkM[1] === n) asTalkTarget++; }
        if (count > asTalkTarget) return { ids: [r.id], all: false, res: r };
      }
      const last = L && L.lastTarget();
      const r = (last && residents.find((x) => x.id === last)) || getRes(activeId);
      return { ids: [r.id], all: false, res: r };
    }

    // ---- Step 1: fast keyword/pattern matcher for the 15 commands ----
    const CMD_PATTERNS = [
      ['forget_last', /\b(forget (that|it|the last( rule)?|what i (just )?said)|undo that|scratch that|drop (that|the last) rule|never ?mind that rule)\b/],
      ['whats_learned', /\b(what do you remember|what have you learned|what did you learn|what have you learned about me|what do you know about me|check in|status report|what are your rules)\b|^\s*status\s*[?.!]*\s*$/],
      ['what_do_you_think', /\b(what do you think|what do you reckon|your take|weigh in|give me your (opinion|thoughts)|your opinion|thoughts on)\b/],
      ['talk_to', /\b(talk|chat|speak)\s+(to|with)\s+[a-z]+|\bgo see\s+[a-z]+|\bgo (talk|chat) (to|with)\s+[a-z]+|\bvisit\s+[a-z]+/],
      ['follow_me', /\b(follow me|follow|walk with me|stay with me|tag along|come with me|stick with me)\b/],
      ['stay_here', /\b(stay here|stay put|stay|hold still|wait here|stop moving|freeze|hold position|don't move|dont move)\b/],
      ['go_roam', /\b(go roam|roam|scatter|carry on|at ease|do your thing|go about your|back to normal|as you were|dismissed|you're free|youre free)\b/],
      ['go_inside', /\b(go inside|go indoors|check the building|explore indoors|step inside|heading inside|go in the house|go into the house|go in)\b/],
      ['go_plaza', /\b(go to the plaza|meet at the square|heading to (the )?center|heading to (the )?centre|go to the square|to the plaza|meet me at the plaza|go to the spire)\b/],
      ['face_me', /\b(look at me|face me|eyes on me|turn to me|turn here|look here|turn around to me)\b/],
      ['shift_vibe', /\b(cheer up|get serious|calm down|get hyped|lock in|be serious|lighten up|be calm|get excited)\b/],
      ['morph_or_flourish', /\b(morph|transform|shift form|change form|shapeshift|show off|do a flourish|flourish)\b/],
      ['conjure', /\b(conjure|spawn something|summon something|make (me )?(a|an|some)|craft (a|an|some)|forge (a|an)|create (a|an|something)|build (me )?(a|an)|make something)\b/],
      ['come_here', /\b(come here|come over|over here|rally|gather round|gather around|come to me|come closer|get over here|come)\b/]
    ];
    function patternMatch(text) {
      const t = String(text || '').toLowerCase();
      if (L && L.detectTeaching(text)) return { intent: 'remember_rule', via: 'teach' };
      for (const [intent, re] of CMD_PATTERNS) if (re.test(t)) return { intent, via: 'pattern' };
      return null;
    }
    function soundsLikeCommand(text) {
      const t = String(text || '').trim().toLowerCase();
      if (!t || t.split(/\s+/).length > 14) return false;
      if (/\?$/.test(t) && !/\b(can|could|would|will) (you|everyone|y'all)\b/.test(t)) return false;
      if (/^(please |hey |ok |okay |yo )?(can you |could you |would you |will you |let's |lets )?(everyone |everybody |all of you |y'all |guys )?(come|go|get|walk|move|follow|stay|wait|stop|hold|freeze|look|face|turn|talk|chat|visit|conjure|make|build|craft|spawn|summon|morph|transform|show|cheer|calm|scatter|roam|gather|rally|forget|remember|check|meet|step|explore|lock|carry|do|be|keep|drift|float|hop|jump|dance|spin|park|hang|settle|remain|wander|return)\b/.test(t)) return true;
      if (/\b(please|for me|will ya|would ya)\b/.test(t)) return true;
      // short imperative-ish lines with a command cue anywhere (e.g. "park yourself right there and hold tight")
      const cue = /\b(come|follow|stay|wait|stop|hold|freeze|park|still|roam|scatter|wander|plaza|square|inside|indoors|look|face|eyes|talk|chat|conjure|make|spawn|morph|transform|cheer|calm|serious|hype|forget|remember|learned|opinion|rally|gather)\b/.test(t);
      const conversational = /^(i|i'm|im|my|we|our|it|that|this|there)\b/.test(t);
      return cue && !conversational && t.split(/\s+/).length <= 10;
    }

    // ---- Step 2: adaptive fallback classifier ----
    const INTENT_LIST = ['come_here', 'follow_me', 'stay_here', 'go_roam', 'what_do_you_think', 'conjure', 'go_inside', 'go_plaza', 'face_me', 'talk_to', 'shift_vibe', 'morph_or_flourish', 'remember_rule', 'forget_last', 'whats_learned', 'chat'];
    const HEURISTIC = {
      come_here: ['come', 'here', 'closer', 'approach', 'gather', 'rally', 'beside', 'near'],
      follow_me: ['follow', 'along', 'trail', 'accompany', 'escort', 'behind'],
      stay_here: ['stay', 'wait', 'still', 'freeze', 'stop', 'halt', 'position'],
      go_roam: ['roam', 'wander', 'scatter', 'ease', 'dismissed', 'free', 'explore', 'normal'],
      what_do_you_think: ['think', 'opinion', 'take', 'weigh', 'thoughts', 'view', 'reckon'],
      conjure: ['conjure', 'make', 'create', 'craft', 'spawn', 'summon', 'forge', 'build', 'lantern', 'obelisk', 'shrine'],
      go_inside: ['inside', 'indoors', 'interior', 'house', 'building', 'doorway'],
      go_plaza: ['plaza', 'square', 'center', 'centre', 'middle'],
      face_me: ['look', 'face', 'eyes', 'turn', 'facing'],
      talk_to: ['talk', 'chat', 'speak', 'visit', 'see'],
      shift_vibe: ['cheer', 'serious', 'calm', 'hype', 'hyped', 'lock', 'energy', 'mood', 'upbeat'],
      morph_or_flourish: ['morph', 'transform', 'form', 'shapeshift', 'flourish', 'showoff'],
      forget_last: ['forget', 'undo', 'scratch', 'drop'],
      whats_learned: ['remember', 'learned', 'memory', 'status']
    };
    function heuristicClassify(text) {
      const toks = String(text || '').toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(Boolean);
      let best = 'chat', score = 0;
      for (const k of Object.keys(HEURISTIC)) {
        let s = 0;
        for (const w of HEURISTIC[k]) if (toks.includes(w)) s += 1;
        if (s > score) { score = s; best = k; }
      }
      return score >= 1 ? { intent: best, via: 'heuristic' } : { intent: 'chat', via: 'heuristic' };
    }
    async function aiClassify(text) {
      const brain = window.__townBrain;
      if (brain && brain.backend === 'ollama' && typeof brain._ollamaChat === 'function') {
        try {
          const sys = 'You classify one short line Joshua said to characters in a town game. Reply ONLY JSON: {"intent":"<one of: ' + INTENT_LIST.join(', ') + '>","arg":"<object, form, resident name, or empty>"}. Use "chat" if it is conversation, a question, or not a request to do something.';
          const raw = await Promise.race([
            brain._ollamaChat([{ role: 'system', content: sys }, { role: 'user', content: String(text) }], 0.1, 60),
            new Promise((res) => setTimeout(() => res(''), 6000))
          ]);
          const m = String(raw || '').match(/\{[\s\S]*\}/);
          if (m) {
            const o = JSON.parse(m[0]);
            if (INTENT_LIST.includes(o.intent) && o.intent !== 'chat') return { intent: o.intent, arg: o.arg ? String(o.arg) : '', via: 'ollama' };
            if (o.intent === 'chat') { const h = heuristicClassify(text); if (h.intent !== 'chat') return h; }
          }
        } catch (e) {}
      }
      return heuristicClassify(text);
    }

    // ---- follow upkeep: lightweight refresh so followers keep tracking Joshua ----
    const followers = new Set();
    setInterval(() => {
      if (!followers.size || document.visibilityState !== 'visible') return;
      followers.forEach((id) => ue('town cmd ' + id + ' follow'));
    }, 6000);

    function eachTarget(scope, fn) { scope.ids.forEach((id) => { const r = residents.find((x) => x.id === id); if (r) fn(r); }); }
    function moveCmd(scope, act) {
      if (scope.all) { ue('town cmd all ' + act); residents.forEach((r) => { if (r.id === 'muse' && (act === 'come')) ue('town muse_come'); }); }
      else eachTarget(scope, (r) => {
        if (r.id === 'muse') { if (act === 'come' || act === 'follow') ue('town muse_come'); return; }
        ue('town cmd ' + r.id + ' ' + act);
      });
    }
    function speakerOf(scope) { return scope.res || residents.find((r) => scope.ids.includes(r.id) && !isSpriteOrMuse(r)) || getRes(scope.ids[0]); }
    function say(scope, line) { const s = speakerOf(scope); if (s && line) sayLine(s, line, { interrupt: true, ambient: false, delayMs: 450 }); return s; }

    function preferredConjure(r) {
      try { if (L) { const k = L.biasConjure(r.id, CONJURE_KINDS.map((x) => x.kind), null); if (k) return k; } } catch (e) {}
      return null;
    }

    // ---- execute one of the 15 ----
    async function executeIntent(intent, text, scope, arg) {
      const who = scope.all ? 'everyone' : (scope.res ? scope.res.name : 'you');
      const t = String(text || '').toLowerCase();
      logCmd({ intent, text, scope: scope.all ? 'all' : scope.ids.join(',') });
      switch (intent) {
        case 'come_here': {
          if (scope.all) { doGroupRally(text); followers.clear(); return { handled: true, spoke: true }; }
          moveCmd(scope, 'come');
          say(scope, pick(['On my way!', 'Coming over to you now.', 'Right there, give me a moment.']));
          return { handled: true, spoke: true };
        }
        case 'follow_me': {
          moveCmd(scope, 'follow');
          scope.ids.forEach((id) => followers.add(id));
          say(scope, scope.all ? 'We are all right behind you.' : pick(['Right behind you.', 'Lead on, I am with you.', 'Tagging along.']));
          return { handled: true, spoke: true };
        }
        case 'stay_here': {
          moveCmd(scope, 'stay');
          scope.ids.forEach((id) => followers.delete(id));
          say(scope, pick(['Staying right here.', 'Holding position, eyes on you.', 'I will wait right here.']));
          return { handled: true, spoke: true };
        }
        case 'go_roam': {
          moveCmd(scope, 'explore');
          scope.ids.forEach((id) => followers.delete(id));
          say(scope, pick(['Back to roaming the courtyard.', 'At ease — off to see what the town is up to.', 'Carrying on, then.']));
          return { handled: true, spoke: true };
        }
        case 'go_inside': {
          moveCmd(scope, 'home');
          say(scope, pick(['Heading inside to look around.', 'Stepping through the open doorway now.', 'Going in to check the building.']));
          return { handled: true, spoke: true };
        }
        case 'go_plaza': {
          moveCmd(scope, 'plaza');
          say(scope, scope.all ? 'Everyone heading to the plaza.' : 'Heading to the plaza.');
          return { handled: true, spoke: true };
        }
        case 'face_me': {
          moveCmd(scope, 'look');
          say(scope, pick(['Looking right at you.', 'Eyes on you.', 'You have my full attention.']));
          return { handled: true, spoke: true };
        }
        case 'conjure': {
          const kind = detectConjureKind(t) || (arg ? detectConjureKind(String(arg).toLowerCase()) : null);
          const makers = scope.all ? residents.filter((r) => !isSpriteOrMuse(r)).slice(0, 3) : [scope.res].filter(Boolean);
          let made = 0;
          makers.forEach((r, i) => {
            const k = kind || preferredConjure(r);
            setTimeout(() => { conjureObject(r, { kind: k, reason: 'asked' }); }, i * 900);
            made++;
          });
          if (!made) say(scope, 'Let me find a good spot first.');
          return { handled: true, spoke: true };
        }
        case 'talk_to': {
          const tl = ' ' + t + ' ';
          const partner = residents.find((r) => new RegExp('\\b' + r.name.toLowerCase() + '\\b').test(tl) && !scope.ids.includes(r.id))
            || residents.find((r) => arg && r.name.toLowerCase() === String(arg).toLowerCase());
          const actor = scope.res || speakerOf(scope);
          if (!partner || !actor) { say(scope, 'Who should I go talk to?'); return { handled: true, spoke: true }; }
          if (!isSpriteOrMuse(actor)) ue('town cmd ' + actor.id + ' talk ' + partner.id);
          sayLine(actor, pick(['Hey ' + partner.name + ', got a minute?', partner.name + ', come chat with me for a second.', 'Hey ' + partner.name + '!']), { interrupt: true, delayMs: 1600 });
          setTimeout(() => {
            aiPeerLine(partner, actor, 'answering ' + actor.name + ' who came over to chat', false).then((ai) => {
              sayLine(partner, ai || pick(['Always, ' + actor.name + '. What is on your mind?', 'Of course! Good to see you, ' + actor.name + '.']), { interrupt: false, delayMs: 200 });
            });
          }, 4200);
          return { handled: true, spoke: true };
        }
        case 'shift_vibe': {
          let vibe = 'cheerful';
          if (/serious/.test(t)) vibe = 'serious';
          else if (/calm/.test(t)) vibe = 'calm';
          else if (/hype|excited/.test(t)) vibe = 'hyped';
          else if (/lock in/.test(t)) vibe = 'focused';
          else if (/cheer|lighten/.test(t)) vibe = 'cheerful';
          if (L) scope.ids.forEach((id) => L.setVibe(id, vibe));
          if (vibe === 'hyped' || vibe === 'cheerful') moveCmd(scope, 'cheer');
          const lines = { cheerful: 'Feeling brighter already!', serious: 'Alright, serious mode. I am listening.', calm: 'Breathing easy. Calm and steady.', hyped: 'Let us go! Energy is up!', focused: 'Locked in. Ready when you are.' };
          say(scope, lines[vibe]);
          return { handled: true, spoke: true };
        }
        case 'morph_or_flourish': {
          const m = t.match(/\b(?:morph|transform|change|shift|turn)\s+(?:yourself\s+)?(?:in)?to\s+(?:a |an |the )?([a-z][a-z ]{1,24})/);
          if (scope.all || scope.ids.includes('muse')) {
            let form = m ? cleanForm(m[1]) : null;
            if (!form) { try { form = L ? L.biasMuseForm(MUSE_FORMS, null) : null; } catch (e) {} }
            if (!form || form === museForm) form = MUSE_FORMS[(MUSE_FORMS.indexOf(museForm) + 1 + Math.floor(Math.random() * (MUSE_FORMS.length - 1))) % MUSE_FORMS.length];
            doMuseMorph(form, 'joshua');
            if (L) L.noteAction('muse', 'morph', form, form);
            const mr = getRes('muse');
            sayLine(mr, 'Shards swirling — I am a ' + form.replace(/_/g, ' ') + ' now!', { interrupt: true, delayMs: 400 });
            if (!scope.all) return { handled: true, spoke: true };
          }
          eachTarget(scope, (r) => {
            if (r.id === 'muse') return;
            ue('town cmd ' + r.id + ' spin');
            setTimeout(() => conjureObject(r, { kind: preferredConjure(r), reason: 'asked' }), 700);
          });
          return { handled: true, spoke: true };
        }
        case 'what_do_you_think': {
          const s = speakerOf(scope);
          const lastTopic = conversationTurns.filter((c) => c.speaker === 'Joshua' && !/what do you think|your take|opinion/i.test(c.line)).slice(-1)[0];
          const topic = t.replace(/.*\b(what do you think|your take|weigh in|give me your opinion|your opinion|thoughts)\b\s*(about|on|of)?\s*/i, '').trim();
          const q = 'Joshua asks for your honest, thoughtful opinion' + (topic ? ' on: ' + topic : (lastTopic ? ' about what he said earlier: "' + lastTopic.line + '"' : ' about the town and this moment')) + '. Give your own direct view in character, in 1-3 sentences.';
          aiPlayerReply(s, q).then((ai) => sayLine(s, ai || pickFresh(['Honestly, I think the town feels alive when we try bold ideas and keep what works.', 'My take: steady progress beats perfect plans out here.']), { interrupt: true, ambient: false }));
          return { handled: true, spoke: true };
        }
        case 'forget_last': {
          const removed = L ? L.forgetLast(scope.all ? residents.map((r) => r.id) : scope.ids) : [];
          say(scope, removed.length ? 'Done, I forgot: ' + removed[0].text + '.' : 'Nothing recent to forget.');
          return { handled: true, spoke: true };
        }
        case 'whats_learned': {
          const s = speakerOf(scope);
          const sum = L ? L.summaryFor(s.id) : 'Nothing learned yet.';
          sayLine(s, sum + ' Right now I am ' + String(s.statusLabel || 'enjoying the town').toLowerCase() + '.', { interrupt: true, ambient: false, delayMs: 450 });
          return { handled: true, spoke: true };
        }
        default:
          return { handled: false };
      }
    }

    function stripForAlias(text) {
      let t = String(text || '').toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
      residents.forEach((r) => { t = t.replace(new RegExp('\\b' + r.name.toLowerCase() + '\\b', 'g'), ' '); });
      return t.replace(/\b(everyone|everybody|all of you|you all|y'all|yall|guys|please)\b/g, ' ').replace(/\s+/g, ' ').trim();
    }

    // returns true if the utterance was consumed as teaching/command
    async function routeUtterance(text, forcedId) {
      await learnReady;
      const scope = scopeOf(text, forcedId);
      // 13. remember_rule (teaching / corrections) — handled first
      if (L) {
        const taught = L.teach(text, { ids: scope.ids, label: scope.all ? 'everyone' : (scope.res ? scope.res.name : ''), all: scope.all });
        if (taught) {
          const sp = residents.find((r) => r.id === taught.speakerId) || speakerOf(scope);
          sayLine(sp, taught.ack, { interrupt: true, ambient: false, delayMs: 400 });
          if (!scope.all) L.setLastTarget(sp.id);
          logCmd({ intent: 'remember_rule', text, scope: scope.all ? 'all' : scope.ids.join(',') });
          return true;
        }
      }
      // Step 1: learned aliases, then patterns
      let hit = null;
      const aliasKey = stripForAlias(text);
      if (L) { const a = L.aliasLookup(aliasKey); if (a) hit = { intent: a.intent, arg: a.arg, via: 'alias' }; }
      if (!hit) hit = patternMatch(text);
      let learnedNow = false;
      // Step 2: adaptive fallback for command-like phrasing
      if (!hit && soundsLikeCommand(text)) {
        // fast local heuristic first (instant, works off-Sami too); ask the local AI only if it can't decide
        const h0 = heuristicClassify(text);
        const c = (h0 && h0.intent !== 'chat') ? h0 : await aiClassify(text);
        if (c && c.intent && c.intent !== 'chat') {
          // sanity check: don't let a odd classification override an obvious stay/hold cue
          if (/\b(stay|hold still|hold tight|freeze|wait here|stop moving|park yourself)\b/i.test(text) && c.intent !== 'stay_here') c = { intent: 'stay_here', via: c.via + '+cue' };
          hit = c; learnedNow = true;
        }
      }
      // taught trigger rules ("whenever I say X, ...")
      if (!hit && L) {
        const ids = scope.all ? residents.map((r) => r.id) : scope.ids;
        for (const id of ids) {
          const rule = L.matchTrigger(id, text);
          if (rule) {
            const a = rule.action;
            const r = residents.find((x) => x.id === id);
            if (a && a.type && a.type !== 'say') {
              const map = { come: 'come_here', follow: 'follow_me', rally: 'come_here', conjure: 'conjure', morph: 'morph_or_flourish', home: 'go_inside', dance: null, spin: null, jump: null, minialpha: null };
              if (a.type === 'rally') { doGroupRally(text); }
              else if (a.type === 'conjure') conjureObject(r, { kind: a.kind, reason: 'asked' });
              else if (a.type === 'morph') { doMuseMorph(a.form, 'joshua'); if (r && r.id !== 'muse') sayLine(getRes('muse'), 'Shards swirling!', { interrupt: false }); }
              else if (a.type === 'minialpha') runMiniAlpha(r, text);
              else if (['dance', 'spin', 'jump'].includes(a.type)) ue('town cmd ' + id + ' ' + a.type);
              else if (map[a.type]) await executeIntent(map[a.type], rule.text + ' ' + (a.kind || ''), { ids: [id], all: false, res: r });
              logCmd({ intent: 'trigger_rule', rule: rule.trigger, action: a.type, id });
            } else if (a && a.type === 'say' && a.say) {
              sayLine(r, a.say, { interrupt: true, ambient: false });
              L.setLastTarget(id);
              return true;
            }
            break;
          }
        }
      }
      if (!hit) {
        if (!scope.all && scope.res) L && L.setLastTarget(scope.res.id);
        else if (!scope.all) L && L.setLastTarget(scope.ids[0]);
        if (L) L.extractFacts(scope.ids[0], text);
        return false;
      }
      if (hit.intent === 'remember_rule') return false; // teaching phrases already handled above
      if (learnedNow && L) L.addAlias(aliasKey, hit.intent, hit.arg || null); // Step 3: auto-learn phrasing
      logCmd({ via: hit.via, learned: learnedNow });
      const r = await executeIntent(hit.intent, text, scope, hit.arg);
      if (!scope.all) L && L.setLastTarget(scope.ids[0]);
      return !!(r && r.handled);
    }
    window.__townRouteUtterance = routeUtterance;

    // ---- hook the main talk bar / mic path ----
    const _v12Handle = handlePlayerInput;
    handlePlayerInput = function (raw) {
      const text = String(raw || '').trim();
      if (!text) return;
      routeUtterance(text, null).then((consumed) => { if (!consumed) _v12Handle(raw); }).catch(() => _v12Handle(raw));
    };
    if (window.__townHudApi) window.__townHudApi.handlePlayerInput = (t) => handlePlayerInput(t);

    // record which resident answered Joshua, and shorten fallback replies if he asked for shorter
    const _v12Ai = aiPlayerReply;
    aiPlayerReply = async function (res, userText, dialogue) {
      try { if (L && res) L.setLastTarget(res.id); } catch (e) {}
      let d = dialogue;
      try { if (L && res && L.wantsShort(res.id)) d = Object.assign({}, dialogue || {}, { shortReply: true }); } catch (e) {}
      const out = await _v12Ai(res, userText, d);
      try { if (L && res && out) L.noteReply(res.id, out); } catch (e) {}
      return out;
    };
    const _v12Witty = buildWittyReply;
    buildWittyReply = function (res, userText) {
      const out = _v12Witty(res, userText);
      try { if (L && res && out) L.noteReply(res.id, out); if (L && res) L.setLastTarget(res.id); } catch (e) {}
      return out;
    };
    if (window.__townHudApi) { window.__townHudApi.aiPlayerReply = (r, t, d) => aiPlayerReply(r, t, d); window.__townHudApi.buildWittyReply = (r, t) => buildWittyReply(r, t); }

    // ---- behavior bias: conjured object preference + Muse form preference ----
    const _v12Conjure = conjureObject;
    conjureObject = function (res, opts) {
      opts = Object.assign({}, opts || {});
      try {
        if (L && res && !opts.kind) {
          const recent = conjureLog.slice(-3).map((c) => c.kind);
          const pool = CONJURE_KINDS.map((k) => k.kind).filter((k) => !recent.includes(k));
          const k = L.biasConjure(res.id, pool.length ? pool : CONJURE_KINDS.map((x) => x.kind), null);
          if (k) opts.kind = k;
        }
      } catch (e) {}
      const made = _v12Conjure(res, opts);
      try { if (L && made && res) L.noteAction(res.id, 'conjure', made.kind, made.label); } catch (e) {}
      return made;
    };
    const _v12Morph = doMuseMorph;
    doMuseMorph = function (form, who) { const f = _v12Morph(form, who); try { if (L) L.noteAction('muse', 'morph', f, f); } catch (e) {} return f; };

    // ---- learned memory into every prompt (Ollama + in-browser WebGPU/WASM share ctxFor) ----
    const _v12Ctx = ctxFor;
    ctxFor = function (res) {
      const c = _v12Ctx(res);
      try { const p = L && res ? L.promptFor(res.id) : ''; if (p) c.indoorHint = (c.indoorHint || '') + ' ' + p; } catch (e) {}
      return c;
    };

    // ---- tiny thumbs up/down on floating bubbles ----
    const fbState = {}; // whoId -> 'up' | 'down'
    const _v12Render = renderOverlay;
    let lastHtml = '';
    renderOverlay = function () {
      _v12Render();
      try {
        const layer = $('#thOverlay');
        if (!layer) return;
        layer.querySelectorAll('.th-bubble').forEach((bub) => {
          const id = bub.getAttribute('data-bubble-id');
          if (!id || bub.querySelector('.th-fb')) return;
          const b = activeBubbles.find((x) => x.whoId === id);
          const fb = document.createElement('span');
          fb.className = 'th-fb';
          const st = fbState[id];
          fb.innerHTML = '<button type="button" class="th-fb__b' + (st === 'up' ? ' is-up' : '') + '" data-fb="up" data-fb-id="' + esc(id) + '" title="More like this" aria-label="More like this">&#128077;</button>' +
            '<button type="button" class="th-fb__b' + (st === 'down' ? ' is-down' : '') + '" data-fb="down" data-fb-id="' + esc(id) + '" title="Less like this" aria-label="Less like this">&#128078;</button>';
          fb.dataset.text = b ? b.text : '';
          bub.appendChild(fb);
        });
      } catch (e) {}
    };
    // keep the overlay DOM stable when nothing changed, so taps on the tiny buttons land
    const layerEl = $('#thOverlay');
    if (layerEl) {
      const desc = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
      Object.defineProperty(layerEl, 'innerHTML', {
        configurable: true,
        get() { return desc.get.call(this); },
        set(v) { if (v === lastHtml && this.childNodes.length) return; lastHtml = v; desc.set.call(this, v); }
      });
    }
    document.addEventListener('pointerdown', (e) => {
      if (e.target && e.target.closest && e.target.closest('.th-fb')) e.stopPropagation();
    }, true);
    document.addEventListener('click', (e) => {
      const b = e.target && e.target.closest ? e.target.closest('.th-fb__b') : null;
      if (!b) return;
      e.stopPropagation();
      e.preventDefault();
      const id = b.getAttribute('data-fb-id');
      const up = b.getAttribute('data-fb') === 'up';
      const bub = b.closest('.th-bubble');
      const txt = bub ? Array.from(bub.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').trim() : '';
      if (L) L.feedback(id, up, txt || null);
      fbState[id] = up ? 'up' : 'down';
      if (bub) {
        bub.classList.remove('fb-up', 'fb-down');
        bub.classList.add(up ? 'fb-up' : 'fb-down');
        bub.querySelectorAll('.th-fb__b').forEach((x) => x.classList.remove('is-up', 'is-down'));
        b.classList.add(up ? 'is-up' : 'is-down');
      }
      const obj = activeBubbles.find((x) => x.whoId === id);
      if (obj) obj.expiresAt = Math.max(obj.expiresAt, performance.now() + 3500);
    }, true);

    // ---- tiny memory readout in the existing Resident Tabula (collapsed details) ----
    const _v12Tab = renderTabula;
    renderTabula = function () {
      _v12Tab();
      try {
        if (!L) return;
        const body = $('#thTabulaBody');
        if (!body || $('#thLearnBox')) return;
        const r = L.resident(activeId);
        const rules = (r.rules || []).filter((x) => !x.deleted);
        const facts = (r.facts || []).filter((x) => !x.deleted);
        const sb = r.styleBias || {};
        const d = document.createElement('details');
        d.id = 'thLearnBox';
        d.className = 'th-learn';
        d.innerHTML = '<summary>Memory · ' + (rules.length + facts.length) + ' · &#128077; ' + (sb.up || 0) + ' &#128078; ' + (sb.down || 0) + '</summary>' +
          (rules.length ? '<div>' + rules.map((x) => esc(x.trigger ? ('"' + x.trigger + '" → ' + x.text) : x.text)).join('<br>') + '</div>' : '') +
          (facts.length ? '<div>' + facts.map((x) => esc(x.text)).join('<br>') + '</div>' : '') +
          '<button type="button" class="th-chip" data-learn-reset="' + esc(activeId) + '">Reset memory</button>';
        body.appendChild(d);
      } catch (e) {}
    };
    document.addEventListener('click', (e) => {
      const b = e.target && e.target.closest ? e.target.closest('[data-learn-reset]') : null;
      if (!b || !L) return;
      L.reset(b.getAttribute('data-learn-reset'));
      setTimeout(() => renderTabula(), 50);
    });
    window.addEventListener('townlearn', () => { try { if ($('#thLearnBox')) renderTabula(); } catch (e) {} });
    setTimeout(() => { learnReady.then(() => { try { renderTabula(); renderOverlay(); } catch (e) {} }); }, 0);

    window.__townLearnDebug = {
      route: (t, id) => routeUtterance(t, id || null),
      pattern: (t) => patternMatch(t),
      soundsLikeCommand,
      heuristicClassify,
      scope: (t) => scopeOf(t, null),
      prompt: (id) => (L ? L.promptFor(id) : null),
      ctx: (id) => ctxFor(getRes(id)),
      bubbles: () => activeBubbles.map((b) => ({ id: b.whoId, text: b.text }))
    };
  })();

  // ======================= v12g additions =======================
  (function v12g() {
    const HEAR_RADIUS = 700; // UE units (cm) = 7 m: Joshua hears resident banter only this close
    const HEAR_PLAYER_RADIUS = 1200; // v12i: residents hear Joshua within 12 m
    const HEAR_FULL = 320;
    window.__townHearRadius = HEAR_RADIUS;
    // ---- visitor name ----
    function isLocalHost() { const h = location.hostname || ''; return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(h) || /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h); }
    function loadVisitorName() {
      let saved = '';
      try { saved = localStorage.getItem('townVisitorName') || ''; } catch (e) {}
      if (saved.trim()) return saved.trim().slice(0, 24);
      return isLocalHost() ? 'Joshua' : '';
    }
    window.__townVisitorName = loadVisitorName();
    window.__townSetVisitorName = function (n) {
      n = String(n || '').replace(/[^\w '\-]/g, '').trim().slice(0, 24);
      window.__townVisitorName = n || (isLocalHost() ? 'Joshua' : '');
      try { localStorage.setItem('townVisitorName', n); } catch (e) {}
      window.dispatchEvent(new CustomEvent('town:visitor-name', { detail: { name: window.__townVisitorName } }));
      return window.__townVisitorName;
    };
    const visitorLabel = () => (window.__townVisitorName && window.__townVisitorName.trim()) || 'friend';
    function renameLine(t) { const v = visitorLabel(); return v === 'Joshua' ? String(t) : String(t).replace(/\bJoshua\b/g, v); }

    // ---- positions ----
    function entFor(id) {
      if (!state) return null;
      return [].concat(state.beings || [], state.sprites || []).find((e) => e && e.id === id) || null;
    }
    function distToPlayer(id) {
      try {
        if (!state || !Array.isArray(state.p)) return null;
        const e = entFor(id);
        if (!e || !Array.isArray(e.at)) return null;
        return Math.hypot(e.at[0] - state.p[0], e.at[1] - state.p[1]);
      } catch (x) { return null; }
    }
    function residentsWithin(radius) {
      const out = [];
      for (const r of residents) { const d = distToPlayer(r.id); if (d != null && d <= radius) out.push({ r, d }); }
      return out.sort((a, b) => a.d - b.d);
    }
    window.__townProximity = { radius: HEAR_RADIUS, dist: distToPlayer, within: () => residentsWithin(HEAR_RADIUS).map((x) => x.r.id + ':' + Math.round(x.d)) };

    // ---- hearing: Joshua hears resident-to-resident / idle banter only when close ----
    const directSpeakers = new Map(); // id -> until
    function markDirect(id) { if (id) directSpeakers.set(id, performance.now() + 25000); }
    const _speak = speakBrowserVoice;
    speakBrowserVoice = function (res, text, interruptOld) {
      try {
        const direct = res && (directSpeakers.get(res.id) || 0) > performance.now();
        if (res && !direct) {
          const d = distToPlayer(res.id);
          if (d != null && d > HEAR_RADIUS) {
            window.__townHearLog = (window.__townHearLog || []).concat([{ id: res.id, d: Math.round(d), heard: false }]).slice(-30);
            return; // too far to hear; bubble + chat log already shown
          }
          if (d != null && d > HEAR_FULL) window.__townHearGain = Math.max(0.18, 1 - (d - HEAR_FULL) / (HEAR_RADIUS - HEAR_FULL));
          else window.__townHearGain = 1;
          window.__townHearLog = (window.__townHearLog || []).concat([{ id: res.id, d: d == null ? null : Math.round(d), heard: true, gain: +window.__townHearGain.toFixed(2) }]).slice(-30);
        } else window.__townHearGain = 1;
      } catch (e) { window.__townHearGain = 1; }
      return _speak(res, renameLine(text), interruptOld);
    };

    // ---- ACT / VOICE tags: the AI decides its own body action and voice ----
    const lastWill = {}; // id -> { act, at }
    const VOICE_STYLES = { warm: { dp: -0.03, rate: 0.95 }, deep: { dp: -0.16, rate: 0.9 }, bright: { dp: 0.1, rate: 1.05 }, calm: { dp: -0.02, rate: 0.9 }, energetic: { dp: 0.06, rate: 1.12 } };
    let voiceStyles = {};
    try { voiceStyles = JSON.parse(localStorage.getItem('townVoiceStyles.v1') || '{}') || {}; } catch (e) {}
    window.__townVoiceStyles = voiceStyles;
    const _prof = getVoiceProfile;
    getVoiceProfile = function (res) {
      const p = _prof(res);
      try {
        const st = res && voiceStyles[res.id];
        if (st && VOICE_STYLES[st]) { const v = VOICE_STYLES[st]; return Object.assign({}, p, { pitch: Math.max(0.4, Math.min(1.8, p.pitch + v.dp)), rate: Math.max(0.5, Math.min(1.6, p.rate * v.rate)) }); }
      } catch (e) {}
      return p;
    };
    function applyAct(res, actRaw) {
      if (!res || !actRaw) return;
      const parts = String(actRaw).toLowerCase().trim().split(/\s+/);
      const act = parts[0];
      const arg = parts.slice(1).join(' ');
      const id = res.id;
      lastWill[id] = { act, at: Date.now() };
      window.__townActLog = (window.__townActLog || []).concat([{ id, act, arg, at: Date.now() }]).slice(-40);
      const sprite = res.isSprite || id === 'muse' || id === 'jesus';
      if (id === 'jesus') return;
      switch (act) {
        case 'stand': case 'pause': case 'idle': case 'stay': case 'stop':
          if (!sprite) ue('town cmd ' + id + ' stay'); break;
        case 'sit':
          if (!sprite) ue('town cmd ' + id + ' sit'); else window.__townActUnsupported = (window.__townActUnsupported || []).concat([id + ':sit']); break;
        case 'dance': ue('town cmd ' + id + ' dance'); break;
        case 'jump': case 'hop': ue('town cmd ' + id + ' jump'); break;
        case 'wave': case 'greet': ue('town cmd ' + id + ' wave'); break;
        case 'spin': ue('town cmd ' + id + ' spin'); break;
        case 'come': ue('town cmd ' + id + ' come'); break;
        case 'follow': {
          const other = arg && residents.find((r) => r.name.toLowerCase() === arg || r.id === arg);
          if (other && other.id !== id && !sprite) ue('town cmd ' + id + ' talk ' + other.id);
          else ue('town cmd ' + id + ' follow');
          break; }
        case 'roam': case 'wander':
          if (!sprite) ue('town cmd ' + id + ' explore'); break;
        case 'remove_object': case 'unconjure': case 'remove': {
          const mine = conjureLog.filter((c) => c.maker === id);
          const c = mine[mine.length - 1];
          if (c) { ue('town remove ' + c.id); conjureLog.splice(conjureLog.indexOf(c), 1); window.__townRemovedLog = (window.__townRemovedLog || []).concat([c.id]); }
          break; }
        case 'prone': case 'lie': case 'lay':
          if (!sprite) ue('town cmd ' + id + ' prone'); break;
        case 'sprint': case 'run': case 'dash':
          if (!sprite) ue('town cmd ' + id + ' sprint'); break;
        default: break;
      }
    }
    window.__townApplyAct = (id, act) => applyAct(getRes(id), act);
    const _bubble = showBubbleAndSpeak;
    showBubbleAndSpeak = function (res, text, opts) {
      let t = String(text || '');
      const acts = [];
      t = t.replace(/\[ACT:\s*([^\]]+)\]/gi, (m, a) => { acts.push(a.trim()); return ''; });
      t = t.replace(/\[VOICE:\s*([^\]]+)\]/gi, (m, v) => {
        const k = String(v).toLowerCase().trim();
        if (res && VOICE_STYLES[k]) { voiceStyles[res.id] = k; try { localStorage.setItem('townVoiceStyles.v1', JSON.stringify(voiceStyles)); } catch (e) {} }
        return '';
      });
      // HEP-43: a resident's own [mood:...] choice steers their vocal vibe
      t = t.replace(/\[mood:\s*([^\]]+)\]/gi, (m, v) => { try { if (res) { const cm = window.__townChosenMood = window.__townChosenMood || {}; cm[res.id] = { mood: String(v).toLowerCase().trim(), at: Date.now() }; const ms = mindStore && mindStore[res.id]; if (ms) ms.mood = String(v).toLowerCase().trim(); } } catch (e) {} return ''; });
      t = t.replace(/\[(mood|accent|card|shelf|journal|ideal)\s*:[^\]]*\]/gi, '').replace(/\[rest\]/gi, '').replace(/\s+/g, ' ').trim();
      acts.forEach((a) => { try { applyAct(res, a); } catch (e) {} });
      if (opts && opts.interrupt && res) markDirect(res.id);
      if (!t) return;
      return _bubble(res, t, opts);
    };

    // v12h: the 2.5s 'stay' loop is removed. Residents move naturally; only an explicit [ACT: stand] / verbal 'stand up' sends stay.

    // ---- residents hear Joshua only when close (unless named / everyone / rally) ----
    function namedResident(text) {
      const tl = ' ' + String(text || '').toLowerCase() + ' ';
      return residents.find((r) => r.name && new RegExp('\\b' + r.name.toLowerCase() + '\\b').test(tl)) || null;
    }
    function townWide(text) { return /\b(everyone|everybody|every one|all of you|you all|y'all|yall|guys|folks)\b/i.test(text) || isRallyPhrase(text); }
    function noOneHeard(text) {
      appendChatLog('Town', 'No one nearby heard that. Walk closer, or say a resident\'s name.', '#A5C8E4');
      try { let t = document.getElementById('thNoHearCue'); if (!t) { t = document.createElement('div'); t.id = 'thNoHearCue'; t.style.cssText = 'position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:99990;padding:10px 18px;border:1px solid #D4AF57;border-radius:10px;background:rgba(24,38,64,0.92);color:#F3D98A;font:600 15px system-ui,sans-serif;pointer-events:none;transition:opacity .4s'; document.body.appendChild(t); } t.textContent = 'No one nearby heard that. Walk closer, or say a resident\'s name.'; t.style.opacity = '1'; clearTimeout(t._h); t._h = setTimeout(() => { t.style.opacity = '0'; }, 3200); } catch (e) {}
      window.__townNoOneHeard = (window.__townNoOneHeard || 0) + 1;
    }
    const _routeWrap = handlePlayerInput;
    handlePlayerInput = function (raw) {
      const text = String(raw || '').trim();
      if (!text) return;
      try {
        const named = namedResident(text);
        if (!named && !townWide(text) && state && Array.isArray(state.p) && (state.beings || []).length) {
          const near = residentsWithin(HEAR_PLAYER_RADIUS);
          if (!near.length) { appendChatLog('You', text, '#FFD98A'); noOneHeard(text); return; }
          // steer un-named, un-scoped talk to the nearest resident who can actually hear it
          const last = window.TownLearn && TownLearn.lastTarget && TownLearn.lastTarget();
          if (!last || !near.some((x) => x.r.id === last)) { try { window.TownLearn && TownLearn.setLastTarget(near[0].r.id); } catch (e) {} }
          window.__townHeardBy = near.map((x) => x.r.id);
        }
        const posture = text.toLowerCase();
        if (/\b(sit|take a seat|have a seat|sit down)\b/.test(posture) && !/\bsit(ting)? (with|next to) me\b/.test(posture)) {
          const targets = townWide(text) ? residents.filter((r) => !r.isSprite && r.id !== 'muse') : [named || (residentsWithin(HEAR_PLAYER_RADIUS)[0] || {}).r].filter(Boolean);
          targets.forEach((r) => { if (!r.isSprite && r.id !== 'muse') { ue('town cmd ' + r.id + ' sit'); lastWill[r.id] = { act: 'sit', at: Date.now() }; } });
        } else if (/\b(go prone|prone|lay down|lie down)\b/.test(posture)) {
          const targets = townWide(text) ? residents.filter((r) => !r.isSprite && r.id !== 'muse' && r.id !== 'jesus') : [named || (residentsWithin(HEAR_PLAYER_RADIUS)[0] || {}).r].filter(Boolean);
          targets.forEach((r) => { if (!r.isSprite && r.id !== 'muse' && r.id !== 'jesus') { ue('town cmd ' + r.id + ' prone'); lastWill[r.id] = { act: 'prone', at: Date.now() }; } });
        } else if (/\b(sprint|start running|run around|dash)\b/.test(posture)) {
          const targets = townWide(text) ? residents.filter((r) => !r.isSprite && r.id !== 'muse' && r.id !== 'jesus') : [named || (residentsWithin(HEAR_PLAYER_RADIUS)[0] || {}).r].filter(Boolean);
          targets.forEach((r) => { if (!r.isSprite && r.id !== 'muse' && r.id !== 'jesus') { ue('town cmd ' + r.id + ' sprint'); lastWill[r.id] = { act: 'sprint', at: Date.now() }; } });
        } else if (/\b(stand up|get up|on your feet)\b/.test(posture)) {
          const targets = townWide(text) ? residents.filter((r) => !r.isSprite) : [named || (residentsWithin(HEAR_PLAYER_RADIUS)[0] || {}).r].filter(Boolean);
          targets.forEach((r) => { ue('town cmd ' + r.id + ' stay'); lastWill[r.id] = { act: 'stand', at: Date.now() }; });
        }
      } catch (e) {}
      return _routeWrap(raw);
    };
    if (window.__townHudApi) window.__townHudApi.handlePlayerInput = (t) => handlePlayerInput(t);

    // ---- rally / direct replies stay audible ----
    const _rally = doGroupRally;
    doGroupRally = function (t) { residents.forEach((r) => markDirect(r.id)); return _rally(t); };

    // ---- audio: keep background running while mic is on / Joshua talks ----
    function keepBackgroundAudible() {
      try {
        const ctxs = [];
        if (window.Module && Module.ueAudioContext) ctxs.push(Module.ueAudioContext);
        if (townAudio && townAudio.ctx) ctxs.push(townAudio.ctx);
        if (window.__townPrimeAC) ctxs.push(window.__townPrimeAC);
        ctxs.forEach((c) => { if (c && (c.state === 'suspended' || c.state === 'interrupted') && document.visibilityState !== 'hidden') c.resume().catch(() => {}); });
        document.querySelectorAll('audio').forEach((a) => { if (a.muted && audioOn) a.muted = false; });
        if (ambEl && audioOn && ambEl.paused && !tvPlaying) ambEl.play().catch(() => {});
        if (townAudio && townAudio.musicEl && !townAudio.muted && townAudio.musicEl.paused) townAudio.musicEl.play().catch(() => {});
        /* v12i: do not keep rewriting navigator.audioSession while the mic is open */
      } catch (e) {}
    }
    window.__townKeepAudio = keepBackgroundAudible;
    setInterval(keepBackgroundAudible, 1000);
    ['town:user-speaking'].forEach((n) => window.addEventListener(n, keepBackgroundAudible));
    const _toggleMic = toggleMic;
    toggleMic = function (f) { const r = _toggleMic(f); keepBackgroundAudible(); setTimeout(keepBackgroundAudible, 300); return r; };
    const mb = document.getElementById('thMicBtn'); if (mb) mb.addEventListener('click', () => setTimeout(keepBackgroundAudible, 50), true);

    // v12h: one-time release of residents left pinned by the old stay loop (status 'staying'); sit/dance/etc untouched
    let relTries = 0; const relTimer = setInterval(() => { try { if (++relTries > 60) { clearInterval(relTimer); return; } if (!state || !Array.isArray(state.beings)) return; clearInterval(relTimer); let n = 0; for (const b of state.beings) { if (b && b.id && String(b.status || '').toLowerCase() === 'staying') { ue('town cmd ' + b.id + ' explore'); n++; } } window.__townReleased = n; } catch (e) {} }, 2000);

    window.__townV12g = { ready: true, radius: HEAR_RADIUS, lastWill, visitor: visitorLabel };
  })();
})();
