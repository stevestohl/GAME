// 🎲 Copycat's server side. Run: node --test sockets/copycatGame.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    newCopycat, copycatStart, copycatCopy, copycatSend, copycatStep, copycatView, queueOf,
    START_LENGTH, INBOX_MAX, ANSWER_MS, MIN_START_GAP_MS,
} from './copycatGame.js';

const player = (id, name, extra = {}) => ({ id, name, avatar: 'cat', isCaster: false, isConnected: true, ...extra });
const makeRoom = (ids = ['a', 'b', 'c']) => {
    const names = { a: 'Ann', b: 'Ben', c: 'Cat', d: 'Dot', e: 'Eve' };
    const players = { tv: player('tv', 'TV', { isCaster: true }) };
    ids.forEach((id) => { players[id] = player(id, names[id]); });
    return { gameState: 'lobby', copycat: newCopycat(), players };
};

test('a new chain is three taps, sent to a friend', () => {
    const room = makeRoom();
    const sent = copycatStart(room, 'a', 'b', [0, 3, 1], 1000);
    assert.equal(sent.ok, true);
    assert.deepEqual(queueOf(room.copycat, 'b').map((c) => c.steps), [[0, 3, 1]]);
    assert.equal(sent.chain.fromName, 'Ann');
    assert.equal(sent.chain.status, 'watch');
});

test('chains that can\'t be started', () => {
    const room = makeRoom();
    assert.equal(copycatStart(room, 'a', 'b', [0, 1], 1000).reason, 'bad');
    assert.equal(copycatStart(room, 'a', 'b', [0, 1, 4], 1000).reason, 'bad');
    assert.equal(copycatStart(room, 'a', 'b', [0, 1, 1.5], 1000).reason, 'bad');
    assert.equal(copycatStart(room, 'a', 'a', [0, 1, 2], 1000).reason, 'full');    // not to yourself
    assert.equal(copycatStart(room, 'a', 'tv', [0, 1, 2], 1000).reason, 'full');   // not to the TV
    assert.equal(copycatStart(room, 'tv', 'a', [0, 1, 2], 1000).reason, 'closed');
    copycatStart(room, 'a', 'b', [0, 1, 2], 1000);
    assert.equal(copycatStart(room, 'a', 'c', [0, 1, 2], 1000 + MIN_START_GAP_MS - 1).reason, 'busy');   // too soon
    assert.equal(copycatStart(room, 'b', 'c', [0, 1, 2], 2000).reason, 'busy');    // Ben has one to copy first
    room.gameState = 'playing';
    assert.equal(copycatStart(room, 'c', 'a', [0, 1, 2], 9000).reason, 'closed');
});

test('nobody can be sent more than a few at once', () => {
    const room = makeRoom(['a', 'b', 'c', 'd', 'e']);
    ['a', 'c', 'd'].forEach((id) => assert.equal(copycatStart(room, id, 'b', [1, 1, 1], 1000).ok, true));
    assert.equal(queueOf(room.copycat, 'b').length, INBOX_MAX);
    assert.equal(copycatStart(room, 'e', 'b', [1, 1, 1], 1000).reason, 'full');
});

test('copy it right: a point for every tap, then add one and send it on', () => {
    const room = makeRoom();
    const { chain } = copycatStart(room, 'a', 'b', [2, 0, 3], 1000);
    assert.deepEqual(copycatCopy(room, 'b', chain.id, [2, 0], 2000), { ok: false });   // not finished yet
    assert.deepEqual(copycatCopy(room, 'b', chain.id, [2, 0, 3], 2000), { ok: true, points: START_LENGTH });
    assert.deepEqual(room.copycat.scores.Ben, { name: 'Ben', avatar: 'cat', points: 3, copies: 1, longest: 3, breaks: 0 });
    assert.deepEqual(copycatCopy(room, 'b', chain.id, [2, 0, 3], 2100), { ok: false });   // only once

    assert.equal(copycatSend(room, 'b', chain.id, 1, 'c', 3000).ok, true);
    assert.deepEqual(queueOf(room.copycat, 'c')[0].steps, [2, 0, 3, 1]);
    assert.equal(queueOf(room.copycat, 'c')[0].fromName, 'Ben');
    assert.equal(copycatCopy(room, 'c', chain.id, [2, 0, 3, 1], 4000).points, 4);
    assert.equal(copycatSend(room, 'c', chain.id, 0, 'a', 5000).ok, true);   // back to where it started is fine
});

test('one wrong tap breaks the chain', () => {
    const room = makeRoom();
    const { chain } = copycatStart(room, 'a', 'b', [2, 0, 3], 1000);
    const broke = copycatCopy(room, 'b', chain.id, [2, 1], 2000);
    assert.deepEqual(broke, { ok: false, broken: true, length: 3 });
    assert.equal(room.copycat.chains.length, 0);
    assert.equal(room.copycat.scores.Ben.breaks, 1);
    assert.deepEqual(room.copycat.news, { id: 1, kind: 'broke', name: 'Ben', length: 3 });
});

test('only the chain at the front of your queue, and only one you hold', () => {
    const room = makeRoom();
    const first = copycatStart(room, 'a', 'b', [0, 0, 0], 1000).chain;
    const second = copycatStart(room, 'c', 'b', [1, 1, 1], 1001).chain;
    assert.deepEqual(copycatCopy(room, 'b', second.id, [1, 1, 1], 2000), { ok: false });
    assert.deepEqual(copycatCopy(room, 'c', first.id, [0, 0, 0], 2000), { ok: false });
    assert.equal(copycatCopy(room, 'b', first.id, [0, 0, 0], 2000).ok, true);
    assert.equal(copycatSend(room, 'b', second.id, 1, 'a', 2100).reason, 'bad');   // not the one you copied
    assert.equal(copycatSend(room, 'b', first.id, 7, 'a', 2100).reason, 'bad');    // not a die
    assert.equal(copycatSend(room, 'b', first.id, 1, 'b', 2100).reason, 'full');   // not to yourself
    assert.equal(copycatSend(room, 'b', first.id, 1, 'a', 2100).ok, true);
    assert.equal(copycatCopy(room, 'b', second.id, [1, 1, 1], 2200).ok, true);     // now the next one's up
});

test('a chain left too long fizzles out, and the next in line gets its full time', () => {
    const room = makeRoom();
    copycatStart(room, 'a', 'b', [0, 1, 2], 1000);
    copycatStart(room, 'c', 'b', [3, 2, 1], 1000);
    const start = copycatStep(room, 1000);
    assert.equal(start.wakeAt, 1000 + ANSWER_MS);
    assert.equal(copycatStep(room, 1000 + ANSWER_MS - 1).changed, false);
    const later = copycatStep(room, 1000 + ANSWER_MS);
    assert.equal(later.changed, true);
    assert.equal(room.copycat.news.kind, 'fizzled');
    assert.deepEqual(queueOf(room.copycat, 'b').map((c) => c.steps), [[3, 2, 1]]);
    assert.equal(later.wakeAt, 1000 + 2 * ANSWER_MS);
});

test('chains held by someone who left are dropped, and all of them when the game starts', () => {
    const room = makeRoom();
    assert.equal(copycatStart(room, 'b', 'c', [0, 1, 2], 1000).ok, true);
    assert.equal(copycatStart(room, 'a', 'b', [0, 1, 2], 1000).ok, true);
    room.players.b.isConnected = false;
    assert.equal(copycatStep(room, 2000).changed, true);
    assert.deepEqual(room.copycat.chains.map((c) => c.holderId), ['c']);
    room.gameState = 'rolling';
    assert.equal(copycatStep(room, 3000).changed, true);
    assert.equal(room.copycat.chains.length, 0);
});

test('the view carries the chains without the clocks', () => {
    const room = makeRoom();
    copycatStart(room, 'a', 'b', [0, 1, 2], 1000);
    copycatStep(room, 1000);
    const view = copycatView(room.copycat);
    assert.deepEqual(Object.keys(view).sort(), ['chains', 'news', 'scores']);
    assert.deepEqual(Object.keys(view.chains[0]).sort(), ['fromName', 'holderId', 'id', 'queuedAt', 'status', 'steps']);
    assert.equal(copycatView(null), null);
});
