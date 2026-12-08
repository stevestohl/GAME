import SpadesGame from '../models/SpadesGame.js';

/**
 * Registers the Spades namespace on the socket.io server.
 * Handles room creation, joining, bidding, and card playing.
 * 
 * @param {import('socket.io').Socket.NegotiatedServer.Namespace} namespace
 */
export default function registerSpadesNamespace(namespace) {
  namespace.on('connection', (socket) => {
    console.log("SERVER: A client reached the Spades engine!");

    // 1. Room Creation
    socket.on('createRoom', async (payload) => {
      const { hostName } = payload;
      
      // For now, let's just create a game with 4 placeholder names
      const playerNames = [hostName, 'Player 2', 'Player 3', 'Player 4'];
      
      try {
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

        for (let i = deck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [deck[i], deck[j]] = [deck[j], deck[i]];
        }

        const players = playerNames.map((name, index) => ({
          userId: `user_${index}`,
          name,
          score: 0,
          bid: 0,
          wonTricks: 0,
          hand: deck.slice(index * 13, (index + 1) * 13),
        }));

        const newGame = await SpadesGame.create({
          gameId: `game_${Date.now()}`,
          status: "joining",
          players,
          currentTurn: players[0].userId,
          trumpSuit: "Spades",
          lastUpdated: new Date(),
        });

        socket.join(newGame.gameId);
        socket.emit('roomCreated', { gameId: newGame.gameId });
        namespace.to(newGame.gameId).emit('roomUpdate', newGame);
        console.log(`SERVER: Room ${newGame.gameId} created by ${hostName}`);
      } catch (err) {
        console.error("Error in createRoom:", err);
        socket.emit('errorMsg', 'Error creating room.');
      }
    });

    // 2. Room Joining
    socket.on('joinRoom', async (payload) => {
      const { gameId, playerName, playerRole } = payload;
      if (!gameId) return socket.emit('errorMsg', 'Game ID is missing.');

      try {
        const game = await SpadesGame.findOne({ gameId });
        if (!game) return socket.emit('errorMsg', 'Game not found.');

        if (playerRole === 'host') {
          socket.join(gameId);
        } else if (playerRole === 'guest') {
          socket.join(gameId);
        }

        namespace.to(gameId).emit('roomUpdate', game);
      } catch (err) {
        console.error("Error joining room:", err);
        socket.emit('errorMsg', 'Error joining room.');
      }
    });

    // 3. Submit Bid
    socket.on('submitBid', async (payload) => {
      const { gameId, bid, userId } = payload;
      try {
        const game = await SpadesGame.findOne({ gameId });
        if (!game) return socket.emit('errorMsg', 'Game not found.');
        
        if (game.status !== "joining" && game.status !== "bidding") {
          return socket.emit('errorMsg', 'Not in bidding phase.');
        }
        
        const player = game.players.find(p => p.userId === userId);
        if (!player || player.bid !== 0) {
          return socket.emit('errorMsg', 'You have already submitted a bid.');
        }

        const updatedPlayers = game.players.map((p) => {
          if (p.userId === userId) {
            return { ...p, bid: bid };
          }
          return p;
        });
        
        game.players = updatedPlayers;
        
        const allBidsSubmitted = game.players.every(p => p.bid > 0);
        if (allBidsSubmitted) {
          game.status = "playing";
        }
        
        await game.save();
        
        namespace.to(gameId).emit('roomUpdate', game);
      } catch (err) {
        console.error("Error in submitBid:", err);
        socket.emit('errorMsg', 'Error submitting bid.');
      }
    });

    // 4. Play Card
    socket.on('playCard', async (payload) => {
      const { gameId, userId, card } = payload;
      try {
        const game = await SpadesGame.findOne({ gameId });
        if (!game) return socket.emit('errorMsg', 'Game not found.');

        if (game.currentTurn !== userId) {
          return socket.emit('errorMsg', "It's not your turn.");
        }

        const player = game.players.find(p => p.userId === userId);
        if (!player) return socket.emit('errorMsg', "Player not found.");

        const cardIndex = player.hand.findIndex(c => c.rank === card.rank && c.suit === card.suit);
        if (cardIndex === -1) {
          return socket.emit('errorMsg', "Card not in hand.");
        }

        if (game.trick.length > 0) {
          const leadCard = game.trick[0].card;
          const leadSuit = leadCard.suit;
          const cardsOfLeadSuit = player.hand.filter(c => c.suit === leadSuit);
          if (cardsOfLeadSuit.length > 0 && card.suit !== leadSuit) {
            return socket.emit('errorMsg', "You must follow suit.");
          }
        }

        player.hand.splice(cardIndex, 1);
        game.trick.push({
          userId,
          card: { suit: card.suit, rank: card.rank }
        });

        if (game.trick.length === 4) {
          // Determine winner logic
          const { trick } = game;
          const { trumpSuit } = game;
          let bestTrump = null;
          let bestLead = null;
          let currentHighestTrumpRank = -1;
          let currentHighestLeadRank = -1;
          const leadSuit = trick[0].card.suit;

          for (const played of trick) {
            const card = played.card;
            if (card.suit === trumpSuit) {
              if (card.rank > currentHighestTrumpRank) {
                currentHighestTrumpRank = card.rank;
                bestTrump = played;
              }
            } else if (card.suit === leadSuit) {
              if (card.rank > currentHighestLeadRank) {
                currentHighestLeadRank = card.rank;
                bestLead = played;
              }
            }
          }

          let winner = null;
          if (bestTrump) {
            winner = bestTrump.userId;
          } else if (bestLead) {
            winner = bestLead.userId;
          } else {
            winner = trick[trick.length - 1].userId;
          }

          game.finishedTricks.push({
            winnerId: winner,
            cards: trick.map(t => t.card)
          });

          game.trick = [];
          const winnerPlayer = game.players.find(p => p.userId === winner);
          if (winnerPlayer) {
            winnerPlayer.wonTricks += 1;
          }
          game.currentTurn = winner;
        }

        await game.save();
        namespace.to(gameId).emit('roomUpdate', game);
      } catch (err) {
        console.error("Error in playCard:", err);
        socket.emit('errorMsg', 'Error playing card.');
      }
    });
  });
}
```