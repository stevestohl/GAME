/**
 * Determines the winner of a trick in Spades.
 * 
 * @param {Object} game - The current game state.
 * @returns {string} The userId of the winning player.
 */
export function determineWinner(game) {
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
    // Fallback
    winner = trick[trick.length - 1].userId;
  }

  return winner;
}
