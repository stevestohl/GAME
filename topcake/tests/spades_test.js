import { createGame, submitBid, playCard } from '../controllers/spades_controller.js';
import { setSpadesGameModel } from '../controllers/spades_controller.js';

// Mock SpadesGame model
const mockGame = {
  id: 'game_123',
  status: 'joining',
  players: [
    { userId: 'user_0', name: 'Player 1', score: 0, bid: 0, wonTricks: 0, hand: [] },
    { userId: 'user_1', name: 'Player 2', score: 0, bid: 0, wonTricks: 0, hand: [] },
    { userId: 'user_2', name: 'Player 3', score: 0, bid: 0, wonTricks: 0, hand: [] },
    { userId: 'user_3', name: 'Player 4', score: 0, bid: 0, wonTricks: 0, hand: [] },
  ],
  currentTurn: 'user_0',
  trumpSuit: 'Spades',
  trick: [],
  finishedTricks: [],
  lastUpdated: new Date(),
  save: async function() { return this; },
};

const mockSpadesGame = {
  create: async (data) => {
    return {
      ...mockGame,
      ...data,
      players: data.players || mockGame.players,
      gameId: data.gameId || 'game_123'
    };
  },
  findOne: async (query) => {
    return mockGame;
  },
  findById: async (id) => {
    return mockGame;
  },
};

// Inject mock into the controller
setSpadesGameModel(mockSpadesGame);

async function testFullGameFlow() {
  console.log('Running Full Game Flow test...');
  
  let mockReq, mockRes;
  mockRes = {
    status: (code) => {
      mockRes.statusCode = code;
      return mockRes;
    },
    json: (data) => {
      mockRes.body = data;
      return mockRes;
    },
  };

  try {
    // 1. Create Game
    mockReq = {
      body: {
        playerNames: ['Player 1', 'Player 2', 'Player 3', 'Player 4']
      }
    };

    await createGame(mockReq, mockRes);
    if (mockRes.statusCode !== 201 || mockRes.body.success !== true || mockRes.body.data.status !== 'joining') {
      console.log('Create Game test failed:', mockRes.body);
      return;
    }
    console.log('Create Game test passed');

    // 2. Submit Bids
    const bids = [1, 1, 3, 3];
    mockReq.body.gameId = 'game_123';
    
    for (let i = 0; i < 4; i++) {
      console.log(`--- Iteration ${i} ---`);
      console.log('Current game status:', mockGame.status);
      console.log('Current players:', JSON.stringify(mockGame.players, null, 2));
      mockReq.body.userId = `user_${i}`;
      mockReq.body.bid = bids[i];
      await submitBid(mockReq, mockRes);
      if (mockRes.statusCode !== 200 || mockRes.body.success !== true) {
        console.log(`Submit Bid test failed for index ${i}`, mockRes.body);
        return;
      }
    }
    console.log('Final state:', mockGame.status);
    console.log('Final players:', JSON.stringify(mockGame.players, null, 2));
    if (mockGame.status !== 'playing') {
      console.log('Submit Bids test failed: expected status playing, got', mockGame.status);
      return;
    }
    console.log('Submit Bids test passed');


    // 3. Play a card
    mockReq.body.userId = 'user_0';
    mockReq.body.card = { suit: 'Hearts', rank: 10 };
    
    await playCard(mockReq, mockRes);
    if (mockRes.statusCode !== 400 || mockRes.body.message !== 'Card not in hand') {
      console.log('Play Card test failed:', mockRes.body);
      return;
    }
    console.log('Play Card (invalid card) test passed');

    console.log('All tests passed!');
  } catch (err) {
    console.error('Test failed with error:', err);
    process.exit(1);
  }
}

testFullGameFlow();
