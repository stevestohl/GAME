import { determineWinner } from '../utils/spades_logic.js';

function testDetermineWinner() {
    console.log('Testing determineWinner...');
    
    const trumpSuit = 'Spades';
    const trick = [
        { userId: 'user_0', card: { suit: 'Hearts', rank: 10 } },
        { userId: 'user_1', card: { suit: 'Hearts', rank: 12 } }, // Higher heart
        { userId: 'user_2', card: { suit: 'Spades', rank: 2 } },    // Trump
        { userId: 'user_3', card: { suit: 'Spades', rank: 5 } }     // Higher Trump
    ];
    
    const game = {
        trick,
        trumpSuit,
        players: [
            { userId: 'user_0' },
            { userId: 'user_1' },
            { userId: 'user_2' },
            { userId: 'user_3' }
        ]
    };

    const winner = determineWinner(game);
    console.log(`Winner expected: user_3, Got: ${winner}`);
    if (winner === 'user_3') {
        console.log('Test Passed');
    } else {
        console.log('Test Failed');
    }
}

testDetermineWinner();
