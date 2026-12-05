// 🔤 Letter Drop's server side. Run: node --test sockets/letterDropGame.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { newDrop, dropWord, dropView, dropPlayerGone, GIFT_BONUS, MAX_GIFTS_HELD, MIN_WORD_GAP_MS } from './letterDropGame.js';

const player = (id, name, extra = {}) => ({ id, name, avatar: `${name.toLowerCase()}-face`, isCaster: false, isConnected: true, ...extra });
const makeRoom = (ids = ['a', 'b']) => {
    const names = { a: 'Ann', b: 'Ben', c: 'Cat' };
    const players = { tv: player('tv', 'TV', { isCaster: true }) };
    ids.forEach((id) => { players[id] = player(id, names[id]); });
    return { gameState: 'lobby', drop: newDrop(), players };
};
const first = () => 0;
let clock = 1e6;
const later = () => (clock += 1000);   // far enough apart that the speed limit never gets in the way

test('a real word scores by its length, as in Word Weave', () => {
    const room = makeRoom(['a']);
    const result = dropWord(room, 'a', 'Stone', [], later(), first);
    assert.equal(result.ok, true);
    assert.equal(result.word, 'stone');
    assert.equal(result.points, 3);
    assert.equal(result.gift, null);   // nobody to send a gold letter to
    assert.deepEqual(room.drop.scores.Ann, { name: 'Ann', avatar: 'ann-face', points: 3, words: 1, best: 'stone', giftsUsed: 0 });
});

test('words that don\'t count, and why', () => {
    const room = makeRoom(['a']);
    assert.deepEqual(dropWord(room, 'a', 'at', [], later()), { ok: false, reason: 'short' });
    assert.deepEqual(dropWord(room, 'a', 'zzxqv', [], later()), { ok: false, reason: 'word' });
    assert.deepEqual(dropWord(room, 'a', 'abcdefghijklm', [], later()), { ok: false, reason: 'long' });
    const rude = 'fuvgf'.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 84) % 26) + 97));   // rot13, as in wordweaveRules.js
    assert.equal(dropWord(room, 'a', rude, [], later()).reason, 'blocked');
    assert.equal(room.drop.scores.Ann, undefined);
});

test('the TV, a stranger, a started game, or two words at once don\'t count', () => {
    const room = makeRoom(['a']);
    assert.equal(dropWord(room, 'tv', 'stone', [], later()), null);
    assert.equal(dropWord(room, 'zz', 'stone', [], later()), null);
    const t = later();
    assert.equal(dropWord(room, 'a', 'stone', [], t).ok, true);
    assert.equal(dropWord(room, 'a', 'tones', [], t + MIN_WORD_GAP_MS - 1), null);
    assert.equal(dropWord(room, 'a', 'tones', [], t + MIN_WORD_GAP_MS).ok, true);
    room.gameState = 'playing';
    assert.equal(dropWord(room, 'a', 'notes', [], later()), null);
    dropPlayerGone('a');
});

test('each word drops a gold letter on the friend holding the fewest', () => {
    const room = makeRoom(['a', 'b', 'c']);
    const one = dropWord(room, 'a', 'stone', [], later(), first);
    assert.equal(one.gift.toId, 'b');
    assert.equal(one.gift.fromName, 'Ann');
    assert.equal(one.gift.fromAvatar, 'ann-face');
    assert.match(one.gift.letter, /^[A-Z]$/);
    const two = dropWord(room, 'a', 'tones', [], later(), first);
    assert.equal(two.gift.toId, 'c');   // Ben already has one
});

test('using a friend\'s gold letter gives you both a bonus, once', () => {
    const room = makeRoom();
    const { gift } = dropWord(room, 'a', 'stone', [], later(), first);   // Ben gets a gold E (the first gift letter)
    assert.equal(gift.letter, 'E');
    const used = dropWord(room, 'b', 'tree', [gift.id], later(), first);
    assert.equal(used.bonus, GIFT_BONUS);
    assert.deepEqual(used.thanks, [{ toId: 'a', name: 'Ben', letter: 'E' }]);
    assert.equal(room.drop.scores.Ben.points, 2 + GIFT_BONUS);
    assert.equal(room.drop.scores.Ann.points, 3 + GIFT_BONUS);
    assert.equal(room.drop.scores.Ann.giftsUsed, 1);
    assert.equal(dropWord(room, 'b', 'teen', [gift.id], later(), first).bonus, 0);   // already used
});

test('a gold letter only counts for the friend it was given to, and only if it\'s in the word', () => {
    const room = makeRoom(['a', 'b', 'c']);
    const { gift } = dropWord(room, 'a', 'stone', [], later(), first);   // to Ben
    assert.equal(dropWord(room, 'c', 'tree', [gift.id], later(), first).bonus, 0);   // Cat can't use Ben's
    assert.equal(dropWord(room, 'b', 'raft', [gift.id], later(), first).bonus, 0);   // no E in "raft"
    assert.equal(dropWord(room, 'b', 'tree', [gift.id, gift.id, 'x'], later(), first).bonus, GIFT_BONUS);
});

test('a phone holds a few gold letters at most; the oldest lapse', () => {
    const room = makeRoom();
    const gifts = [];
    for (let i = 0; i < MAX_GIFTS_HELD + 2; i++) gifts.push(dropWord(room, 'a', 'stone', [], later(), first).gift);
    const held = [...room.drop.gifts.values()].filter((gift) => gift.toId === 'b');
    assert.equal(held.length, MAX_GIFTS_HELD);
    assert.equal(room.drop.gifts.has(gifts[0].id), false);
    assert.equal(room.drop.gifts.has(gifts.at(-1).id), true);
});

test('gold letters held by someone who left are dropped, and the view never shows them', () => {
    const room = makeRoom(['a', 'b', 'c']);
    dropWord(room, 'a', 'stone', [], later(), first);   // to Ben
    room.players.b.isConnected = false;
    const next = dropWord(room, 'a', 'tones', [], later(), first);
    assert.equal(next.gift.toId, 'c');
    assert.equal([...room.drop.gifts.values()].some((gift) => gift.toId === 'b'), false);
    assert.deepEqual(Object.keys(dropView(room.drop)), ['scores']);
    assert.equal(dropView(null), null);
});
