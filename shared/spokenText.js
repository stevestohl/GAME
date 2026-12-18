// 🗣️ A line as the narrator says it. Used by the screens (src/voice.js) and by the server when it records lines ahead of
// a game (controllers/newsVoice.js): both have to come out with exactly the same words, or the recording isn't found.
//   Written blanks ("_______") are read out as the word "blank"
//   A word the filter starred out ("f***") is read as "bleep"
export const toSpokenText = (text) => String(text || '').replace(/_{2,}/g, 'blank').replace(/[\p{L}\p{N}@$]?\*{2,}/gu, 'bleep').replace(/\s+/g, ' ').trim();
