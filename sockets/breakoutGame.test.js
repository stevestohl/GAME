// 🧱 Avatar Breakout's server side. Run: node --test sockets/breakoutGame.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { newBreakout, breakoutBreak, breakoutPlayerGone, MIN_BREAK_GAP_MS } from './breakoutGame.js';

const player = (id, name, extra = {}) => ({ id, name, avatar: 'cat', isCaster: false, isConnected: true, ...extra });
const makeRoom = () => ({
    gameState: 'lobby',
    breakout: newBreakout(),
    players: {
        tv: player('tv', 'TV', { isCaster: true }),
        a: player('a', 'Ann'),
        b: player('b', 'Ben'),
    },
});
let clock = Date.now();
const later = (ms = MIN_BREAK_GAP_MS) => (clock += ms);

test('breaking a block scores for the breaker and counts against the face on it', () => {
    const room = makeRoom();
    assert.equal(breakoutBreak(room, 'a', 'b', later()).name, 'Ben');
    breakoutBreak(room, 'a', 'b', later());
    assert.equal(room.breakout.scores.Ann.broken, 2);
    assert.equal(room.breakout.scores.Ben.timesBroken, 2);
    assert.equal(room.breakout.scores.Ben.broken, 0);
});

test('blocks faster than the ball could break them are ignored', () => {
    const room = makeRoom();
    breakoutBreak(room, 'a', 'b', later());
    assert.equal(breakoutBreak(room, 'a', 'b', later(MIN_BREAK_GAP_MS - 10)), null);
    assert.equal(room.breakout.scores.Ann.broken, 1);
    // Someone else's breaks have their own clock
    assert.ok(breakoutBreak(room, 'b', 'a', clock));
});

test("your own face, the TV, strangers and the real game don't count", () => {
    const room = makeRoom();
    assert.equal(breakoutBreak(room, 'a', 'a', later()), null);
    assert.equal(breakoutBreak(room, 'a', 'tv', later()), null);
    assert.equal(breakoutBreak(room, 'tv', 'a', later()), null);
    assert.equal(breakoutBreak(room, 'zz', 'a', later()), null);
    assert.equal(breakoutBreak(room, 'a', 'zz', later()), null);
    room.players.b.isConnected = false;
    assert.equal(breakoutBreak(room, 'b', 'a', later()), null);
    room.players.b.isConnected = true;
    room.gameState = 'write';
    assert.equal(breakoutBreak(room, 'a', 'b', later()), null);
    assert.equal(Object.keys(room.breakout.scores).length, 0);
});

test('a player who leaves starts fresh if they come back', () => {
    const room = makeRoom();
    breakoutBreak(room, 'a', 'b', later());
    breakoutPlayerGone('a');
    assert.ok(breakoutBreak(room, 'a', 'b', clock + 1));
});
