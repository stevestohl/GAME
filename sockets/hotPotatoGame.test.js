// 🎤 Hot Potato Mic's server side. Run: node --test sockets/hotPotatoGame.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    newPotato, potatoStep, potatoPass, potatoView, FUSE_MIN_MS, FUSE_MAX_MS, REST_MS, FIRST_ROUND_MS, MIN_HOLD_MS,
} from './hotPotatoGame.js';

const player = (id, name, extra = {}) => ({ id, name, avatar: 'cat', isCaster: false, isConnected: true, ...extra });
const makeRoom = (ids = ['a', 'b', 'c']) => {
    const names = { a: 'Ann', b: 'Ben', c: 'Cat', d: 'Dot' };
    const players = { tv: player('tv', 'TV', { isCaster: true }) };
    ids.forEach((id) => { players[id] = player(id, names[id]); });
    return { gameState: 'lobby', potato: newPotato(), players };
};
const first = () => 0;   // "random" that always picks the first player and the shortest fuse

// The first round, started: returns the time it started
const startRound = (room, t0 = 1000) => {
    const wait = potatoStep(room, t0, first);
    assert.equal(wait.wakeAt, t0 + FIRST_ROUND_MS);
    const start = potatoStep(room, wait.wakeAt, first);
    assert.equal(start.changed, true);
    return wait.wakeAt;
};

test('nothing happens with fewer than two players', () => {
    const room = makeRoom(['a']);
    assert.deepEqual(potatoStep(room, 1000, first), { changed: false });
    assert.equal(room.potato.holderId, null);
});

test('with two players, the first mic comes after a moment, with a fuse in range', () => {
    const room = makeRoom();
    const t = startRound(room);
    assert.equal(room.potato.holderId, 'a');
    assert.equal(room.potato.fuseAt, t + FUSE_MIN_MS);
    const late = makeRoom();
    potatoStep(late, 0, () => 0.999);
    potatoStep(late, FIRST_ROUND_MS, () => 0.999);
    assert.ok(late.potato.fuseAt <= FIRST_ROUND_MS + FUSE_MAX_MS);
});

test('the holder can toss it on, and the old mic number stops working', () => {
    const room = makeRoom();
    const t = startRound(room);
    const id = room.potato.potatoId;
    assert.equal(potatoPass(room, 'a', 'b', id, t + MIN_HOLD_MS).to.name, 'Ben');
    assert.equal(room.potato.holderId, 'b');
    assert.equal(room.potato.scores.Ann.passes, 1);
    // Ann can't toss the mic she no longer has, and Ben can't use the old number
    assert.equal(potatoPass(room, 'a', 'c', room.potato.potatoId, t + 1000), null);
    assert.equal(potatoPass(room, 'b', 'c', id, t + 1000), null);
    assert.ok(potatoPass(room, 'b', 'c', room.potato.potatoId, t + 1000));
});

test("tosses that don't count", () => {
    const room = makeRoom();
    const t = startRound(room);
    const id = room.potato.potatoId;
    assert.equal(potatoPass(room, 'a', 'b', id, t + MIN_HOLD_MS - 1), null, 'only just arrived');
    assert.equal(potatoPass(room, 'a', 'a', id, t + 1000), null, 'to yourself');
    assert.equal(potatoPass(room, 'a', 'tv', id, t + 1000), null, 'to the TV');
    assert.equal(potatoPass(room, 'a', 'zz', id, t + 1000), null, 'to a stranger');
    assert.equal(potatoPass(room, 'b', 'c', id, t + 1000), null, "from someone who doesn't have it");
    room.players.b.isConnected = false;
    assert.equal(potatoPass(room, 'a', 'b', id, t + 1000), null, 'to someone who left');
    room.players.b.isConnected = true;
    assert.equal(potatoPass(room, 'a', 'b', id, room.potato.fuseAt), null, 'once it squeals');
    assert.equal(room.potato.holderId, 'a');
});

test('the squeal catches the holder and everyone else scores, then the caught one starts the next round', () => {
    const room = makeRoom();
    const t = startRound(room);
    potatoPass(room, 'a', 'c', room.potato.potatoId, t + 500);
    const squeal = potatoStep(room, room.potato.fuseAt, first);
    assert.deepEqual(squeal.popped, { id: 'c', name: 'Cat', avatar: 'cat' });
    assert.equal(room.potato.holderId, null);
    assert.equal(room.potato.scores.Cat.squeals, 1);
    assert.equal(room.potato.scores.Ann.safe, 1);
    assert.equal(room.potato.scores.Ben.safe, 1);
    assert.equal(room.potato.scores.Cat.safe, 0);
    assert.equal(squeal.wakeAt, room.potato.restUntil);
    assert.equal(potatoView(room.potato, squeal.wakeAt - 1).resting, true);
    // A break, then Cat starts
    assert.equal(potatoStep(room, squeal.wakeAt - 1, first).wakeAt, squeal.wakeAt);
    potatoStep(room, squeal.wakeAt, first);
    assert.equal(room.potato.holderId, 'c');
    assert.equal(room.potato.rounds, 2);
});

test('a holder who leaves hands the mic on, still ticking', () => {
    const room = makeRoom();
    startRound(room);
    const fuse = room.potato.fuseAt;
    delete room.players.a;
    const step = potatoStep(room, fuse - 100, first);
    assert.equal(step.changed, true);
    assert.equal(room.potato.holderId, 'b');
    assert.equal(room.potato.fuseAt, fuse);
});

test('the mic is put away when the real game starts or players drop below two', () => {
    const room = makeRoom();
    startRound(room);
    room.gameState = 'rules';
    assert.deepEqual(potatoStep(room, 9000, first), { changed: true });
    assert.equal(room.potato.holderId, null);
    assert.equal(potatoPass(room, 'a', 'b', room.potato.potatoId, 9500), null);

    const small = makeRoom(['a', 'b']);
    startRound(small);
    small.players.b.isConnected = false;
    potatoStep(small, 9000, first);
    assert.equal(small.potato.holderId, null);
});

test('the screens never see when it will squeal', () => {
    const room = makeRoom();
    startRound(room);
    const view = potatoView(room.potato);
    assert.deepEqual(Object.keys(view).sort(), ['holderId', 'potatoId', 'resting', 'scores']);
    assert.equal(potatoView(null), null);
    assert.equal(REST_MS > 0, true);
});
