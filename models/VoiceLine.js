import mongoose from "mongoose";

// 🎙️ A narrator line kept for good (collection `voicelines`), so the same words are never paid for twice:
// rules, round calls, trivia questions, prompts. controllers/voiceStore.js saves a line only when no player's nickname
// or typed words are in it, so nothing here is about a player.
//   key:        the voice, model and text, hashed (one recording each)
//   text:       what's said, for finding a line in Compass / Atlas
//   audio:      the MP3
//   lastUsedAt: moved on (at most twice a day) when a game plays it
// Nothing is deleted on its own: the admin site's Library tab shows how full the store is, and its Clean up button
// deletes the lines no game has played for 90 days. A bad take can be deleted here too (find it by its text): the next
// game that needs it records it again.
const VoiceLineSchema = new mongoose.Schema({
    key: { type: String, required: true, unique: true },
    voiceId: { type: String },
    modelId: { type: String },
    text: { type: String },
    audio: { type: Buffer, required: true },
    bytes: { type: Number },
    lastUsedAt: { type: Date, default: Date.now, index: true },
}, {
    collection: process.env.VOICE_LINES_COLLECTION || 'voicelines',
    timestamps: { createdAt: true, updatedAt: false },
});

export default mongoose.model('VoiceLine', VoiceLineSchema);
