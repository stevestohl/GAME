import mongoose from "../db/mongoose.js";

// ✏️ Something to draw in Throuple Trouble's Pictionary rounds (collection `throupleprompts`).
// Add more with `npm run throuple:prompts <file.json>`, or straight in MongoDB Compass / Atlas.
// Prompts cycle like the memes: the least-used ones come up first.
//   - hide a prompt:  set `active` to false
//   - `alsoAccept`:   other answers that count as right, e.g. "pizza" for "slice of pizza"
const ThrouplePromptSchema = new mongoose.Schema({
    text: { type: String, required: [true, 'Prompt text required'], trim: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'easy' },
    alsoAccept: { type: [String], default: [] },
    active: { type: Boolean, default: true },
    timesUsed: { type: Number, default: 0 },
    lastUsedAt: { type: Date },
}, {
    collection: 'throupleprompts',
    timestamps: true,
});

export default mongoose.model('ThrouplePrompt', ThrouplePromptSchema);
