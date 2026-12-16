import mongoose from "../db/mongoose.js";

/**
 * Represents a Spades game session.
 * Tracks player hands, bidding status, current tricks, and scores.
 */
const SpadesGameSchema = new mongoose.Schema({
    gameId: { 
        type: String, 
        required: [true, 'Game ID required'], 
        unique: true 
    },
    status: {
        type: String,
        enum: ["joining", "bidding", "playing", "completed"],
        default: "joining",
        required: [true, 'Status required']
    },
    players: [{
        userId: { type: String, required: [true, 'User ID required'] },
        name: { type: String, required: [true, 'Name required'] },
        score: { type: Number, default: 0 },
        bid: { type: Number, default: null },
        wonTricks: { type: Number, default: 0 },
        hand: [{
            suit: { 
                type: String, 
                enum: ["Hearts", "Diamonds", "Clubs", "Spades"],
                required: true 
            },
            rank: { type: Number, required: true }
        }]
    }],
    currentTurn: { type: String, required: false },
    trumpSuit: { 
        type: String, 
        enum: ["Hearts", "Diamonds", "Clubs", "Spades"],
        required: false 
    },
    declarations: [{
        userId: { type: String, required: true },
        bid: { type: Number, required: true }
    }],
    trick: [{
        userId: { type: String, required: true },
        card: {
            suit: { 
                type: String, 
                enum: ["Hearts", "Diamonds", "Clubs", "Spades"],
                required: true 
            },
            rank: { type: Number, required: true }
        }
    }],
    finishedTricks: [{
        winnerId: { type: String, required: true },
        cards: [{
            suit: { 
                type: String, 
                enum: ["Hearts", "Diamonds", "Clubs", "Spades"],
                required: true 
            },
            rank: { type: Number, required: true }
        }]
    }],
    lastUpdated: { type: Date, default: Date.now }
}, {
    collection: 'spades_games'
});

export default mongoose.model('SpadesGame', SpadesGameSchema, 'spades_games');
