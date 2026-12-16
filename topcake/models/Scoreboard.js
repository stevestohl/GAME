import mongoose from "../db/mongoose.js";

/**
 * Records the final results of a Spades game.
 */
const ScoreboardSchema = new mongoose.Schema({
    gameId: { type: String, required: [true, 'Game ID required'] },
    playerId: { type: String, required: [true, 'Player ID required'] },
    score: { type: Number, required: [true, 'Score required'] },
    won: { type: Boolean, default: false },
    gameDate: { type: Date, default: Date.now }
}, {
    collection: 'spades_scores'
});

export default mongoose.model('Scoreboard', ScoreboardSchema, 'spades_scores');
