import SpadesGame from "../models/SpadesGame.js";

let SpadesGameModel = SpadesGame;

export const setSpadesGameModel = (model) => {
  SpadesGameModel = model;
};

// ==========================================
// Spades Game Controller
// ==========================================
import Scoreboard from "../models/Scoreboard.js";
import { determineWinner } from "../utils/spades_logic.js";

// ==========================================
// Spades Game Controller
// ==========================================


/**
 * Initializes a new Spades game and assigns cards to players.
 * A standard 52-card deck is used.
 */
export const createGame = async (req, res) => {
  try {
    const { playerNames } = req.body; // Expects an array of names
    if (!playerNames || playerNames.length !== 4) {
      return res.status(400).json({
        success: false,
        message: "A Spades game requires exactly 4 players.",
      });
    }

    // Create a deck of 52 cards
    const suits = ["Hearts", "Diamonds", "Clubs", "Spades"];
    const ranks = [
      { rank: 2, label: "2" }, { rank: 3, label: "3" }, { rank: 4, label: "4" },
      { rank: 5, label: "5" }, { rank: 6, label: "6" }, { rank: 7, label: "7" },
      { rank: 8, label: "8" }, { rank: 9, label: "9" }, { rank: 10, label: "10" },
      { rank: 11, label: "J" }, { rank: 12, label: "Q" }, { rank: 13, label: "K" },
      { rank: 14, label: "A" },
    ];

    let deck = [];
    suits.forEach((suit) => {
      ranks.forEach((rank) => {
        deck.push({ suit, rank: rank.rank, label: rank.label });
      });
    });

    // Shuffle the deck
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }

    const players = playerNames.map((name, index) => ({
      userId: `user_${index}`, // Simplified for now
      name,
      score: 0,
      bid: 0,
      wonTricks: 0,
      hand: deck.slice(index * 13, (index + 1) * 13),
    }));

    const newGame = await SpadesGameModel.create({
      gameId: `game_${Date.now()}`,
      status: "joining",
      players: players,
      currentTurn: players[0].userId,
      trumpSuit: "Spades",
      lastUpdated: new Date(),
    });

    res.status(201).json({
      success: true,
      data: newGame,
    });
  } catch (err) {
    console.error("Error in createGame:", err.message);
    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
};

/**
 * Submit a bid for the current game.
 */
export const submitBid = async (req, res) => {
  try {
    const { gameId, bid, userId } = req.body;
    const game = await SpadesGameModel.findById(gameId);

    if (!game) {
      return res.status(404).json({ success: false, message: "Game not found" });
    }

    if (game.status !== "joining" && game.status !== "bidding") {
      return res.status(400).json({ success: false, message: "Not in bidding phase" });
    }

    // Update the player who submitted the bid
    const player = game.players.find(p => p.userId === userId);
    if (!player) {
      return res.status(400).json({ success: false, message: "Player not found" });
    }
    player.bid = bid;

    // Transition to playing only when all players have bid
    const allBid = game.players.every(p => p.bid > 0);
    if (allBid) {
      game.status = "playing";
    }

    await game.save();

    res.status(200).json({
      success: true,
      data: game,
    });
  } catch (err) {
    console.error("Error in submitBid:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * Play a card in the current trick.
 */
export const playCard = async (req, res) => {
  const { gameId, userId, card } = req.body;
  // card: { suit, rank }

  try {
    const game = await SpadesGameModel.findById(gameId);
    if (!game) return res.status(404).json({ success: false, message: "Game not found" });

    // 1. Validation: Is it the player's turn?
    if (game.currentTurn !== userId) {
      return res.status(400).json({ success: false, message: "It's not your turn" });
    }

    // 2. Validation: Is the card in the player's hand?
    const player = game.players.find(p => p.userId === userId);
    if (!player) return res.status(400).json({ success: false, message: "Player not found" });

    const cardIndex = player.hand.findIndex(c => c.rank === card.rank && c.suit === card.suit);
    if (cardIndex === -1) {
      return res.status(400).json({ success: false, message: "Card not in hand" });
    }

    // 3. Validation: Is the card legal to play?
    if (game.trick.length > 0) {
      const leadCard = game.trick[0].card;
      const leadSuit = leadCard.suit;

      const cardsOfLeadSuit = player.hand.filter(c => c.suit === leadSuit);
      if (cardsOfLeadSuit.length > 0 && card.suit !== leadSuit) {
        return res.status(400).json({ success: false, message: "You must follow suit" });
      }
    }

    // Remove card from hand
    player.hand.splice(cardIndex, 1);

    // Add to current trick
    game.trick.push({
      userId,
      card: { suit: card.suit, rank: card.rank }
    });

    // Check if trick is finished (all 4 players have played)
    if (game.trick.length === 4) {
      determineWinner(game);
      
      // Check if game is over (all cards played)
      const allPlayed = game.players.every(p => p.hand.length === 0);
      if (allPlayed) {
        game.status = "completed";
      }
    }

    await game.save();
    res.status(200).json({ success: true, data: game });
  } catch (err) {
    console.error("Error in playCard:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * Internal helper to determine the winner of a trick.
 */

