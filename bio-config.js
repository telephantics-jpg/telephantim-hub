/**
 * Bio page — pick your own background media.
 *
 * Relics stage also uses media/bg.mp4 as the 3D scene background
 * (interactive hammer + staff stay on top).
 *
 * HOW TO CHANGE THE BACKGROUND
 * 1. Replace media/bg.mp4 (or media/bg.jpg)
 * 2. Set mode: "video" | "image" | "auto"
 * 3. Redeploy / hard-refresh
 */

export const BIO = {
  /** "video" | "image" | "auto" (try video, fall back to image) */
  mode: "video",

  /** Bio background — wide caduceus loop */
  video: "media/cad_bg_portrait_720x1280.mp4?v=cadbg3",
  videoWebm: "media/cad_bg_portrait_720x1280.webm?v=cadbg3",
  image: "media/cad_bg_portrait_poster_v3_720x1280.jpg?v=cadbg3",
  poster: "media/cad_bg_portrait_poster_v3_720x1280.jpg?v=cadbg3",

  quote:
    "I'm Telephantix, The Arcane Verse. Long miles of open road taught me patience, and the quiet hours became a forge: songs, worlds and living machines, hammered out one idea at a time.\n\nMost days start with music. I lay down my own original beds first, the bass, the power chords and the pulse, then build them out into full Telephantix songs with Suno. Then the songs get eyes. I make music videos for them, like Nobility's Plight, where Goku and Thor settle it the hard way. After that I build games and living worlds, like Arcane Runes.\n\nI love working with AI, or SI as I like to call it. I run a crew of bots: Agent Alpha on music, The Verse on lyrics, Atlas on art and Hephaestus on code and this site. I set the direction and they help me build it.\n\nI believe in correspondence, as above, so below, and in humility before divine order. I believe in free speech, the free market and good intentions. Government has a real role in keeping people safe and maintaining order. I believe in a strong defense, both to stop anyone from building an unfair system or oppressive policy and to guard against threats foreign and domestic. Oil production is being strained beyond repair, and I think the government should back new energy technology wherever it's in development.\n\nThe forge is still hot and I'm still building, hoping to make a better future for myself. If something here reached you, tap Pay below and help me build what's next.",
  quoteBy: "Telephantix",

  /** Mute looping video (required for autoplay on phones) */
  muted: true,
};

/** Merge CMS bio fields (from /admin or site-content.json). */
export function applyBioContent(bio) {
  if (!bio || typeof bio !== "object") return;
  const keys = ["mode", "video", "videoWebm", "image", "poster", "quote", "quoteBy", "muted"];
  for (const k of keys) {
    if (bio[k] !== undefined) BIO[k] = bio[k];
  }
}