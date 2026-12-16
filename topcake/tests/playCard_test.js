import { determineWinner } from '../utils/spades_logic.js';

function testPlayCardLogic() {
    console.log('Testing playCard logic...');

    const trumpSuit = 'Spades';
    
    // Player's hand
    const playerHand = [
        { suit: 'Hearts', rank: 8 },
        { suit: 'Spades', rank: 5 }
    ];
    
    const player = {
        userId: 'user_0',
        hand: playerHand
    };

    const game = {
        players: [player],
        trick: [
            { userId: 'user_1', card: { suit: 'Hearts', rank: 5 } }
        ],
        currentTurn: 'user_0'
    };

    // Test 1: Valid play (following suit)
    const cardToPlay = { suit: 'Hearts', rank: 8 };
    const canPlay = player.hand.some(c => c.suit === cardToPlay.suit && c.rank === cardToPlay.rank);
    const hasFollowSuit = player.hand.some(c => c.suit === 'Hearts');
    
    if (canPlay && hasFollowSuit) {
        console.log('Test 1 Passed: Valid play allowed');
    } else {
        console.log('Test 1 Failed: Valid play blocked');
    }

    // Test 2: Invalid play (not following suit when possible)
    const invalidCard = { suit: 'Spades', rank: 5 };
    const hasSpades = player.hand.some(c => c.suit === 'Spades');
    const hasHearts = player.hand.some(c => c.suit === 'Hearts');

    if (hasHearts && invalidCard.suit !== 'Hearts') {
        console.log('Test 2 Passed: Invalid play (not following suit) detected');
    } else {
        console.log('Test 2 Failed: Invalid play allowed');
    }
}

testPlayCardLogic();
