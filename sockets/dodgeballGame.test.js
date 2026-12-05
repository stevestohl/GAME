// 🏐 Dodgeball's server side. Run: node --test sockets/dodgeballGame.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { newDodge, dodgeThrow, dodgeResult, dodgePlayerGone, MIN_THROW_GAP_MS, MAX_INCOMING, FLIGHT_TIMEOUT_MS } from './dodgeballGame.js';

const player = (id, name, extra = {}) => ({ id, name, avatar: 'cat', isCaster: false, isConnected: true, ...extra });
const makeRoom = () => ({
    gameState: 'lobby',
    dodge: newDodge(),
    players: {
        tv: player('tv', 'TV', { isCaster: true }),
        a: player('a', 'Ann'),
        b: player('b', 'Ben'),
        c: player('c', 'Cat'),
    },
});
let clock = Date.now();
const later = (ms = MIN_THROW_GAP_MS) => (clock += ms);

test('a throw goes to the target, and a hit scores for the thrower', () => {
    const room = makeRoom();
    const thrown = dodgeThrow(room, 'a', 'b', later());
    assert.equal(thrown.target.id, 'b');
    assert.equal(thrown.power, 0);
    const result = dodgeResult(room, 'b', thrown.throwId, true);
    assert.equal(result.thrower.id, 'a');
    assert.equal(result.hit, true);
    assert.deepEqual(
        { hits: room.dodge.scores.Ann.hits, throws: room.dodge.scores.Ann.throws, timesHit: room.dodge.scores.Ben.timesHit },
        { hits: 1, throws: 1, timesHit: 1 },
    );
    // The next throw is a little faster
    assert.equal(dodgeThrow(room, 'a', 'b', later()).power, 1);
});

test('a dodge scores for the target, and each throw is reported once, by its target only', () => {
    const room = makeRoom();
    const thrown = dodgeThrow(room, 'a', 'b', later());
    assert.equal(dodgeResult(room, 'c', thrown.throwId, true), null, 'someone else cannot report it');
    assert.equal(dodgeResult(room, 'b', thrown.throwId, false).hit, false);
    assert.equal(dodgeResult(room, 'b', thrown.throwId, true), null, 'already reported');
    assert.equal(room.dodge.scores.Ben.dodges, 1);
    assert.equal(room.dodge.scores.Ann.hits, 0);
    assert.equal(dodgeResult(room, 'b', 'made-up', true), null);
    assert.equal(dodgeResult(room, 'b', 42, true), null);
});

test('a phone that slept through a ball and reports it late does not score', () => {
    const room = makeRoom();
    const thrown = dodgeThrow(room, 'a', 'b', later());
    assert.equal(dodgeResult(room, 'b', thrown.throwId, true, clock + FLIGHT_TIMEOUT_MS + 1), null);
    assert.equal(room.dodge.scores.Ann.hits, 0);
    assert.equal(room.dodge.scores.Ben, undefined);
});

test('no throwing at yourself, the TV, a missing player, too fast, or outside the lobby', () => {
    const room = makeRoom();
    assert.equal(dodgeThrow(room, 'a', 'a', later()), null);
    assert.equal(dodgeThrow(room, 'a', 'tv', later()), null);
    assert.equal(dodgeThrow(room, 'tv', 'a', later()), null);
    assert.equal(dodgeThrow(room, 'a', 'zz', later()), null);
    room.players.c.isConnected = false;
    assert.equal(dodgeThrow(room, 'a', 'c', later()), null, 'not at someone who dropped out');
    assert.ok(dodgeThrow(room, 'a', 'b', later()));
    assert.equal(dodgeThrow(room, 'a', 'b', later(MIN_THROW_GAP_MS - 1)), null, 'too soon after the last');
    room.gameState = 'rules';
    assert.equal(dodgeThrow(room, 'b', 'a', later()), null);
});

test('a player with MAX_INCOMING balls coming is busy until one lands or is forgotten', () => {
    const room = makeRoom();
    room.players.d = player('d', 'Dot');
    room.players.e = player('e', 'Eve');
    const throws = ['a', 'c', 'd'].map((id) => dodgeThrow(room, id, 'b', later(1)));
    assert.equal(throws.length, MAX_INCOMING);
    assert.ok(throws.every((t) => t.throwId));
    const busy = dodgeThrow(room, 'e', 'b', later(1));
    assert.equal(busy.busy, true);
    assert.equal(room.dodge.scores.Eve, undefined, 'a busy throw is not counted');
    dodgeResult(room, 'b', throws[0].throwId, false);
    assert.ok(dodgeThrow(room, 'e', 'b', later(MIN_THROW_GAP_MS)).throwId, 'room for one more');
    // A phone that never says how its balls went: they're forgotten after a while
    assert.equal(dodgeThrow(room, 'a', 'b', later(MIN_THROW_GAP_MS)).busy, true);
    assert.ok(dodgeThrow(room, 'a', 'b', later(FLIGHT_TIMEOUT_MS + 1)).throwId);
});

test('a hit still counts for a thrower who refreshed, and nothing counts once the game has started', () => {
    const room = makeRoom();
    const thrown = dodgeThrow(room, 'a', 'b', later());
    // Ann's phone reconnects with a new socket
    room.players.a2 = { ...room.players.a, id: 'a2' };
    delete room.players.a;
    dodgePlayerGone('a');
    assert.equal(dodgeResult(room, 'b', thrown.throwId, true).thrower.id, 'a2');
    assert.equal(room.dodge.scores.Ann.hits, 1);

    const late = dodgeThrow(room, 'a2', 'c', later());
    room.gameState = 'rules';
    assert.equal(dodgeResult(room, 'c', late.throwId, true), null);
    assert.equal(room.dodge.scores.Cat, undefined);
});
